/* ============================================================================
   ociDbSource — OCI ADB "의미화 보강" 어댑터 (재정리 개정판, 개정안 §8-4/§10-3)
   ----------------------------------------------------------------------------
   역할 변경(중요): 이 어댑터는 더 이상 커머스 데이터(가게·메뉴 목록)를 "대체"
   하지 않는다. 커머스는 요기요/mock 소유(dataSource 의 commerce 경로)이고,
   ADB 는 요기요가 못 가진 **의미화 레이어**(검수 승인된 감성 태그·영양 보강)를
   menu_id 로 얹는 **보강(enrichment) 오버레이**만 공급한다.

     브라우저 → GET {PROXY}?resource=enrichment → 프록시 → v_menu_enrichment 뷰
     뷰 계약: 행 단위 = (menu × approved tag), 영양은 각 행에 반복.
              approved-only 는 뷰 정의가 강제(클라이언트 재필터 불필요).

   폴백 규약(무정지 — Gemini 독립의견 P0 채택):
   · 보강 실패(env 부재·501·타임아웃·스키마 위반)는 전부 throw → 상위 dataSource
     가 잡아서 **보강 없이 커머스 원본만으로** 계속 동작(추천은 기준선으로 열화).
     커머스 목록 자체는 절대 죽지 않는다.

   어휘 하이브리드(§10-3): ADB 태그는 canonical 코드(EMO_*, SIT_*)로 오고,
   엔진은 한국어 mood 어휘("위로","추움")로 매칭한다. CODE_TO_MOOD 역매핑으로
   승인 태그를 엔진 어휘로 되돌려 mood[] 에 합류시킨다 — APEX 에서 태그를
   승인/수정하면 앱 추천이 실제로 바뀌는 경로가 이것이다.
   ⚠️ CODE_TO_MOOD 는 ddl.sql 사전·seed-adb-enrichment.mjs 의 MOOD_TO_CODE 와
      동기 유지할 것.

   ⚠️ 키/시크릿 없음 — 이 파일은 프록시 경로(VITE_FOODPET_DATA_PROXY)만 안다.
============================================================================ */

// 데이터 프록시 엔드포인트(예: /api/foodpet-data). 미설정 → 보강 경로 비활성.
// import.meta.env 는 Node(테스트) 환경에서 undefined 이므로 ?. 가드 필수.
const PROXY = import.meta.env?.VITE_FOODPET_DATA_PROXY || "";
export const ociDbAvailable = () => Boolean(PROXY);

const FETCH_TIMEOUT_MS = 8000; // ociProvider 와 동일 상한 — 데모 무중단 우선

// canonical 코드 → 엔진 mood 어휘(대표 alias). MOOD_TO_CODE 의 역방향.
export const CODE_TO_MOOD = {
  EMO_COMFORT_NEEDED: "위로",
  EMO_GLOOMY: "우울",
  EMO_STRESSED: "스트레스",
  EMO_LOW_ENERGY: "피곤",
  EMO_HAPPY: "기쁨",
  EMO_BORED: "심심",
  EMO_BALANCED: "균형",
  EMO_POST_WORKOUT: "운동후",
  EMO_REWARDING: "보상",
  SIT_MORNING: "아침",
  SIT_COLD: "추움",
  SIT_HOT: "더움",
};

/* ---- 순수 변환 함수 (테스트 대상) ---- */

// 숫자화: number/숫자 문자열 → number, 판별 불가(누락) → null
function toNum(v) {
  if (v === null || v === undefined || v === "") return null;
  const num = Number(v);
  return Number.isFinite(num) ? num : null;
}

/* v_menu_enrichment 행 목록 → Map(menu_id → { tags, nutrition }).
   · tags: [{ code, kind, label, valence, arousal, confidence }] (tag 없는 메뉴는 [])
   · nutrition: { kcal…fiber, allergens[]|null } — 뷰가 각 행에 반복하므로 아무
     행에서나 취하되, 전부 null 이면(승인 영양 없음) null.
   · allergens: JSON 문자열 → 배열. 파싱 실패·null → null (미검수 — 덮어쓰기 금지) */
export function groupEnrichment(rows) {
  const map = new Map();
  for (const r of rows || []) {
    const id = r.menu_id === null || r.menu_id === undefined ? null : String(r.menu_id);
    if (!id) continue;
    let e = map.get(id);
    if (!e) {
      let allergens = null;
      if (typeof r.allergens === "string" && r.allergens.trim()) {
        try { const p = JSON.parse(r.allergens); allergens = Array.isArray(p) ? p : null; }
        catch { allergens = null; }
      } else if (Array.isArray(r.allergens)) allergens = r.allergens;
      const nut = {
        kcal: toNum(r.kcal), carbs: toNum(r.carbs), protein: toNum(r.protein), fat: toNum(r.fat),
        sodium: toNum(r.sodium), sugar: toNum(r.sugar), fiber: toNum(r.fiber), allergens,
      };
      const hasNut = Object.entries(nut).some(([k, v]) => k !== "allergens" && v !== null) || allergens !== null;
      e = { tags: [], nutrition: hasNut ? nut : null };
      map.set(id, e);
    }
    if (r.tag_code) {
      e.tags.push({
        code: String(r.tag_code), kind: r.tag_kind ?? null, label: r.tag_label ?? null,
        valence: toNum(r.valence), arousal: toNum(r.arousal), confidence: toNum(r.confidence),
      });
    }
  }
  return map;
}

/* 커머스 foods 배열에 보강 오버레이 적용(비파괴 — 새 배열 반환).
   · mood: 승인 태그(canonical)를 엔진 어휘로 역매핑해 union(기존 신호 보존).
   · 영양: 승인 값이 있는 필드만 덮어씀(null 필드는 원본 유지 — 날조 금지).
   · allergens(안전 가드레일): 승인 배열(빈 배열=확인된 없음 포함)일 때만 교체.
     null(미검수)은 절대 원본을 지우지 않는다 — 가드레일 무력화 방지.
   · adbTags: 원본 canonical 태그를 그대로 부착(배지·디버그·확장용. 엔진 미사용) */
export function applyEnrichment(foods, enrichmentMap) {
  if (!enrichmentMap || enrichmentMap.size === 0) return foods;
  return (foods || []).map((f) => {
    const e = enrichmentMap.get(String(f.id));
    if (!e) return f;
    const out = { ...f, adbTags: e.tags };
    // mood union (canonical → 엔진 어휘 역매핑)
    const enrichedMoods = e.tags.map((t) => CODE_TO_MOOD[t.code]).filter(Boolean);
    if (enrichedMoods.length) out.mood = [...new Set([...(f.mood || []), ...enrichedMoods])];
    if (e.nutrition) {
      for (const k of ["kcal", "carbs", "protein", "fat", "sodium", "sugar", "fiber"]) {
        if (e.nutrition[k] !== null) out[k] = e.nutrition[k];
      }
      if (Array.isArray(e.nutrition.allergens)) out.allergens = e.nutrition.allergens;
    }
    return out;
  });
}

/* ---- 프록시 호출 ---- */

// v_menu_enrichment 행 목록. PROXY 부재·비 2xx·타임아웃·계약 위반 전부 throw
// — 상위 dataSource 가 잡아서 "보강 없이" 진행(커머스는 유지).
async function fetchEnrichmentRows() {
  if (!PROXY) {
    throw new Error("[ociDbSource] VITE_FOODPET_DATA_PROXY 미설정 — 보강 생략 대상");
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${PROXY}?resource=enrichment`, {
      signal: ctrl.signal,
      headers: { accept: "application/json" },
    });
    if (!res.ok) {
      // 501 = 프록시 env 미구성(정상 폴백 신호), 그 외 = 장애 — 모두 throw
      throw new Error(`[ociDbSource] 프록시 응답 ${res.status} (enrichment)`);
    }
    const json = await res.json();
    if (!Array.isArray(json?.items)) {
      throw new Error("[ociDbSource] 응답에 items 배열 없음 (enrichment)");
    }
    return json.items;
  } finally {
    clearTimeout(timer);
  }
}

/* ---- 어댑터 본체 ---- */
// Map(menu_id → enrichment) 반환. 실패는 throw(상위가 보강 생략).
export async function getMenuEnrichment() {
  return groupEnrichment(await fetchEnrichmentRows());
}
