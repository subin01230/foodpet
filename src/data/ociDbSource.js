/* ============================================================================
   ociDbSource — OCI Autonomous Database 원격 어댑터 (구현계획서 P1-3)
   ----------------------------------------------------------------------------
   이 어댑터는 검수 콘솔(APEX)이 승인한 데이터를 읽는 **읽기 전용** 경로다.
   dataSource.js 와 동일 인터페이스(getFoods / getOrders / getShops)를 구현하며,
   DB 접근은 브라우저가 직접 하지 않고 서버리스 프록시(api/foodpet-data.js)를 경유:

     브라우저 → GET {PROXY}?resource=foods|shops|orders → 프록시 → ADB(ORDS)
     프록시 응답 계약: 200 { items: [row…] } / env 미설정 501 { error, missing }

   폴백 규약(핵심):
   · VITE_FOODPET_DATA_PROXY 미설정 → ociDbAvailable()=false, 각 메서드는 throw.
   · fetch 실패·비 2xx(501 포함)·8초 타임아웃(abort)도 전부 throw.
   · **실패는 여기서 삼키지 않는다** — 상위 dataSource 가 잡아서 mock 으로
     폴백한다(oci-genai 프록시의 "env 미설정 → 501 → 클라 폴백" 패턴과 동일 구조).

   스키마 매핑(mapMenuRow / mapShopRow / mapOrderRow — 순수함수, 테스트 대상):
   · ADB DDL(docs/oci/ddl.sql, 소문자 컬럼) row → mock(foods.js/gwangjuShops.js)
     스키마 키로 변환. 숫자는 Number 화, 누락 스칼라는 null(날조 금지 원칙 —
     평점·배달정보 등을 지어내지 않고 null 그대로 통과, shopCatalog 와 동일).
   · 배열 필드(meals/weather/mood/allergens/badges/menu)만은 null 대신 빈 배열 —
     추천 엔진이 .includes() 로 바로 순회하므로 null 이면 크래시(안전측 기본값).
   · id 는 DDL 이 varchar2 라 문자열로 통일한다. rerank 게이트(applyRerank)는
     id 를 String 정규화해 비교하므로, 모델이 '정수 id'로 답해도 문자열 id 와
     매칭된다(mock 숫자 id·ADB 문자열 id 양쪽 안전 — geminiProvider.applyRerank).
   · review_status='approved' 필터는 프록시/SQL 측 계약 — 여기서 재필터하지
     않는다(ADB/APEX 는 "버릴 수 있는 검수 콘솔", 비즈니스 로직 반입 금지 원칙).

   ⚠️ 키/시크릿은 코드에 하드코딩하지 않는다. env 이름만 참조한다.
      (ORDS 접속정보 OCI_ADB_* 는 전부 서버 전용 — 이 파일은 프록시 경로만 안다.)
============================================================================ */

// 데이터 프록시 엔드포인트(예: /api/foodpet-data). 미설정 → 상위에서 mock 사용.
// import.meta.env 는 Node(테스트) 환경에서 undefined 이므로 ?. 가드 필수.
const PROXY = import.meta.env?.VITE_FOODPET_DATA_PROXY || "";
export const ociDbAvailable = () => Boolean(PROXY);

const FETCH_TIMEOUT_MS = 8000; // ociProvider 와 동일한 8초 상한 — 데모 무중단 우선

/* ---- 매핑 유틸 (순수함수) ---- */

// 숫자화: number/숫자 문자열 → number, 판별 불가(누락 포함) → null
function toNum(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// 문자열화: 누락 → null
function toStr(v) {
  return v === null || v === undefined ? null : String(v);
}

// 불리언화: DB 는 'Y'/'N'/1/0/true 로 올 수 있다. 판별 불가(누락) → null
function toBool(v) {
  if (v === true || v === 1 || v === "1" || v === "Y" || v === "y" || v === "true") return true;
  if (v === false || v === 0 || v === "0" || v === "N" || v === "n" || v === "false") return false;
  return null;
}

// 배열화: 배열 그대로 / JSON 문자열("[…]") / CSV 문자열 수용. 누락 → [] (엔진 안전)
function toArr(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v.trim()) {
    const s = v.trim();
    if (s.startsWith("[")) {
      try { const parsed = JSON.parse(s); return Array.isArray(parsed) ? parsed : []; }
      catch { /* JSON 아니면 CSV 로 재해석 */ }
    }
    return s.split(",").map((x) => x.trim()).filter(Boolean);
  }
  return [];
}

// 날짜: DB timestamp(ISO 문자열) → "YYYY-MM-DD" (mock 주문 date 표기와 동일)
function toDateStr(v) {
  const s = toStr(v);
  return s ? s.slice(0, 10) : null;
}

/* ---- row 매핑 (DDL 소문자 컬럼 → 앱 스키마) ---- */

// FOODPET_MENU row → foods.js 스키마. 태그류(meals/mood 등)는 FOODPET_MENU_TAG
// 조인 여부에 따라 배열/CSV/누락일 수 있어 toArr 로 전부 수용한다.
export function mapMenuRow(row = {}) {
  return {
    id: toStr(row.menu_id ?? row.id),
    shopId: toStr(row.shop_id),
    name: toStr(row.name),
    cat: toStr(row.category ?? row.cat),
    kcal: toNum(row.kcal),
    carbs: toNum(row.carbs),
    protein: toNum(row.protein),
    fat: toNum(row.fat),
    sodium: toNum(row.sodium),
    sugar: toNum(row.sugar),
    fiber: toNum(row.fiber),
    price: toNum(row.price),
    warm: toBool(row.warm),
    meals: toArr(row.meals),
    weather: toArr(row.weather),
    mood: toArr(row.mood),
    allergens: toArr(row.allergens),
    // 검수 메타 통과(배지·디버그용) — 추천 엔진은 사용하지 않는다
    source: toStr(row.source),
    reviewStatus: toStr(row.review_status),
  };
}

// FOODPET_SHOP row → gwangjuShops.js 가게 스키마. 평점·배달정보 누락은 null 통과
// (날조 금지). menu 는 ORDS 평면 응답에선 보통 없음 → [].
// ⚠️ 스캐폴드 한계(검증 지적): 스토어프론트(YogiyoScreen)는 아직 정적 ALL_SHOPS
//    를 쓰므로 이 getShops 경로의 소비자가 없다. ADB 경로는 현재 추천 엔진이
//    쓰는 foods/orders 만 실제 공급하며, 가게 화면의 ADB 전환은 후속 작업이다
//    (메뉴↔가게 shopId 정합 필요). PetSpace 데모 노트는 이를 "경로 설정됨 +
//    폴백 가능"으로만 표기해 과대 표기하지 않는다.
export function mapShopRow(row = {}) {
  return {
    id: toStr(row.shop_id ?? row.id),
    name: toStr(row.name),
    area: toStr(row.area),
    cat: toStr(row.category ?? row.cat),
    rating: toNum(row.rating),
    reviews: toNum(row.reviews),
    eta: toStr(row.eta),
    fee: toNum(row.fee),
    minOrder: toNum(row.min_order),
    badges: toArr(row.badges),
    thumb: toStr(row.thumb),
    tint: toStr(row.tint),
    menu: Array.isArray(row.menu) ? row.menu.map(mapMenuRow) : [],
  };
}

// FOODPET_ORDER_ENRICHED 뷰 row → 주문 스키마(주문+메뉴 조인, ddl.sql §6).
// 사용자 식별은 익명 UUID 원칙 — 실명/연락처류 컬럼은 매핑 자체를 두지 않는다.
// ⚠️ 스캐폴드 한계(검증 지적): 프록시 orders 조회에 user_uuid 스코프가 없어
//    데모(단일 시드 사용자)를 넘어 다중 사용자 적재 시 승인된 전체 주문이 섞인다.
//    실서비스 전환 시 프록시에 user_uuid 필터를 추가한다(현재는 데모 한정 계약).
export function mapOrderRow(row = {}) {
  return {
    id: toStr(row.order_id ?? row.id),
    date: toDateStr(row.ordered_at ?? row.order_date ?? row.created_at ?? row.date),
    name: toStr(row.menu_name ?? row.name),
    price: toNum(row.price),
    carbs: toNum(row.carbs),
    protein: toNum(row.protein),
    fat: toNum(row.fat),
    kcal: toNum(row.kcal),
    sodium: toNum(row.sodium),
    sugar: toNum(row.sugar),
    fiber: toNum(row.fiber),
  };
}

/* ---- 프록시 호출 ---- */

// resource("foods"|"shops"|"orders") → { items } 의 items 배열.
// PROXY 부재·비 2xx·타임아웃·계약 위반 전부 throw — 상위 dataSource 가 mock 폴백.
async function fetchRows(resource) {
  if (!PROXY) {
    throw new Error("[ociDbSource] VITE_FOODPET_DATA_PROXY 미설정 — mock 폴백 대상");
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${PROXY}?resource=${encodeURIComponent(resource)}`, {
      signal: ctrl.signal,
      headers: { accept: "application/json" },
    });
    if (!res.ok) {
      // 501 = 프록시 env 미구성(정상 폴백 신호), 그 외 4xx/5xx = 장애 — 모두 throw
      throw new Error(`[ociDbSource] 프록시 응답 ${res.status} (resource=${resource})`);
    }
    const json = await res.json();
    if (!Array.isArray(json?.items)) {
      throw new Error(`[ociDbSource] 응답에 items 배열 없음 (resource=${resource})`);
    }
    return json.items;
  } finally {
    clearTimeout(timer);
  }
}

/* ---- 어댑터 본체 (dataSource 와 동일 인터페이스) ---- */
export const ociDbSource = {
  async getFoods() {
    return (await fetchRows("foods")).map(mapMenuRow);
  },
  async getOrders() {
    return (await fetchRows("orders")).map(mapOrderRow);
  },
  async getShops() {
    return (await fetchRows("shops")).map(mapShopRow);
  },
};
