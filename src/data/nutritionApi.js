/* ============================================================================
   nutritionApi — 식약처 영양 OpenAPI 런타임 어댑터 (프록시 경유)
   ----------------------------------------------------------------------------
   lookupNutrition(menuName) → { kcal, carbs, protein, fat, sodium, sugar, fiber,
                                 _src:"mfds", _matched, _portionG } | null
   매칭(빌드 리졸버와 동일 철학): 동의어맵 → 핵심명사 정규화 → 원본, 첫 히트 채택.
   값: API 100g 기준 → 이름 기반 카테고리 1인분(g) 추정으로 환산(추정).
   호출은 항상 /api/nutrition 프록시(키 서버측·CORS 회피). 실패/미가동 시 null → 호출부 폴백.
   ※ 데모 카탈로그는 이미 영양값이 있어 호출 안 함. 영양값 없는 신규 메뉴 보강용.
============================================================================ */
import { NUTRITION, nutritionAvailable } from "../config.js";

// 의미가 어긋나는 케이스: 메뉴 키워드 → 더 정확한 DB 표제어(앞에서부터 시도)
const SYN = [
  [/후라이드|프라이드|치킨/, ["닭튀김"]],
  [/라멘/, ["라면"]],
  [/순대국|순댓국/, ["순댓국", "국밥"]],
  [/초밥|스시/, ["초밥"]],
  [/짬뽕/, ["짬뽕"]],
  [/피자/, ["피자"]],
  [/우동/, ["우동"]],
  [/수제비/, ["수제비"]],
  [/칼국수/, ["칼국수"]],
  [/요거트/, ["요거트"]],
  [/포케/, ["포케", "회덮밥"]],
  [/샐러드/, ["샐러드"]],
  [/토스트/, ["토스트", "식빵"]],
  [/샌드위치/, ["샌드위치"]],
  [/버거/, ["햄버거"]],
  [/제육/, ["제육볶음"]],
  [/파스타|스파게티/, ["크림스파게티", "스파게티"]],
  [/짜장/, ["짜장면"]],
  [/냉면/, [null]], // 냉면은 물/비빔 구분 위해 정규화에 맡김
  [/족발/, ["족발"]],
];

const GENERIC = new Set(["세트", "정식", "특", "스페셜", "한그릇"]);
const MODIF = new Set(["옛날", "여름", "야식", "얼큰", "바삭", "찹쌀", "트러플", "가케", "돈코츠",
  "삼선", "평양", "앞다리", "충무", "그릭", "페퍼로니", "화덕", "손", "크림", "치즈", "연어",
  "닭가슴살", "아보카도", "에그", "마늘", "칼칼", "시원", "모듬"]);
function normalize(name) {
  const toks = String(name).trim().split(/\s+/).filter((t) => t && !GENERIC.has(t) && !MODIF.has(t));
  return toks.length ? toks[toks.length - 1] : String(name).replace(/\s+/g, "");
}

// 이름 키워드 → 1인분 추정 중량(g)
function portionFor(name) {
  const n = String(name);
  if (/죽/.test(n)) return 700;
  if (/국밥|찌개|탕|짬뽕|국|전골/.test(n)) return 650;
  if (/면|국수|파스타|스파게티|우동|라멘|냉면/.test(n)) return 550;
  if (/덮밥|비빔밥|볶음밥|초밥|김밥|밥/.test(n)) return 450;
  if (/떡볶이|분식/.test(n)) return 350;
  if (/버거|샌드위치|토스트/.test(n)) return 240;
  if (/피자/.test(n)) return 400;
  if (/샐러드|포케/.test(n)) return 350;
  if (/치킨|튀김|탕수|족발/.test(n)) return 400;
  return 400;
}

function candidatesFor(name) {
  const out = [];
  for (const [re, terms] of SYN) if (re.test(name)) for (const t of terms) if (t) out.push(t);
  out.push(normalize(name), name);
  return [...new Set(out)];
}

const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };
const _cache = new Map();

async function fetchFood(foodNm) {
  const url = `${NUTRITION.proxyUrl.replace(/\/$/, "")}?foodNm=${encodeURIComponent(foodNm)}&numOfRows=5`;
  const r = await fetch(url, { headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error(`nutrition proxy ${r.status}`);
  const d = await r.json();
  const body = d?.body ?? d?.response?.body ?? {}; // 식약처 API 는 body 직접
  let items = body.items;
  if (items && !Array.isArray(items)) items = items.item;
  items = Array.isArray(items) ? items : (items ? [items] : []);
  return { total: Number(body.totalCount || 0), items };
}

// 음식(가정식/외식) 우선, 없으면 첫 결과
const pick = (items) => items.find((it) => String(it.DB_GRP_NM || "").includes("음식")) || items[0];

// 식품중량(Z10500, 예 "550.000g") → 1인분 g. 없으면 이름 기반 추정.
function portionG(it, name) {
  const w = parseFloat(String(it.Z10500 || "").replace(/[^\d.]/g, ""));
  return w > 30 && w < 3000 ? Math.round(w) : portionFor(name);
}

export async function lookupNutrition(menuName) {
  if (!menuName || !nutritionAvailable()) return null;
  if (NUTRITION.cache && _cache.has(menuName)) return _cache.get(menuName);
  try {
    for (const q of candidatesFor(menuName)) {
      const { total, items } = await fetchFood(q);
      if (total > 0 && items.length) {
        const it = pick(items);
        const por = portionG(it, menuName);
        const f = por / 100; // API 값은 100g 기준 → 식품중량으로 1인분 환산
        const sv = (key) => { const v = num(it[key]); return v == null ? null : Math.round(v * f); };
        const result = {
          // 식약처 AMT_NUM 매핑: 1=kcal 3=단백 4=지방 6=탄수 7=당류 8=식이섬유 13=나트륨
          kcal: sv("AMT_NUM1"), carbs: sv("AMT_NUM6"), protein: sv("AMT_NUM3"), fat: sv("AMT_NUM4"),
          sodium: sv("AMT_NUM13"), sugar: sv("AMT_NUM7"), fiber: sv("AMT_NUM8"),
          _src: "mfds", _matched: it.FOOD_NM_KR, _portionG: por,
        };
        if (NUTRITION.cache) _cache.set(menuName, result);
        return result;
      }
    }
  } catch (e) {
    if (typeof console !== "undefined") console.warn("[nutrition] 조회 실패 → 폴백:", e.message);
  }
  if (NUTRITION.cache) _cache.set(menuName, null);
  return null;
}

// 영양값(kcal)이 없는 음식을 API 로 보강. 있으면 그대로. (dataSource 등에서 사용)
export async function enrichFood(food) {
  if (!food || food.kcal != null) return food;
  const n = await lookupNutrition(food.name);
  return n ? { ...food, ...n } : food;
}
