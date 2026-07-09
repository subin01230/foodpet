/* ============================================================================
   shopCatalog — 가상 가맹점 + 공공데이터 실가게 병합 카탈로그 (테스트 브랜치)
   ----------------------------------------------------------------------------
   FEATURES.publicShops 플래그로 북구 공공데이터 실가게(bukguShops.js)를 켜고 끈다.

   실존 상호에 대한 정직성 원칙:
   · 평점·리뷰·배달정보는 날조 금지 — null 그대로 통과 (UI 가 별도 표기)
   · 메뉴는 같은 카테고리의 가상 템플릿 메뉴를 복제해 sample:true 로 부착
     — "시연용 예시 메뉴"임을 UI 에 반드시 표기한다
   · 카테고리는 상호명 키워드 초벌 태깅(콜드스타트) — 검수 전 단계라는 한계를
     BUKGU_STATS(태깅 성공률 31.7%)로 그대로 노출한다
============================================================================ */
import { GWANGJU_SHOPS, GWANGJU_FOODS } from "./gwangjuShops.js";
import { BUKGU_SHOPS, BUKGU_STATS } from "./bukguShops.js";
import { FEATURES } from "../config.js";

// "피자/양식" 같은 복합 카테고리와 탭 카테고리를 서로 매칭
const catMatch = (a, b) =>
  a === b || String(a).split("/").includes(String(b)) || String(b).split("/").includes(String(a));

/* 같은 카테고리의 가상 템플릿 메뉴 n개 복제(이름 중복 제거, 가게 메타 제거).
   영양값은 식약처 DB 기준 템플릿 그대로 — 실가게의 실제 메뉴가 아니다(sample). */
export function templateMenusFor(cat, n = 3) {
  const seen = new Set();
  const out = [];
  for (const f of GWANGJU_FOODS) {
    if (out.length >= n) break;
    if (!catMatch(f.cat, cat) || seen.has(f.name)) continue;
    seen.add(f.name);
    const { id, shopId, shop, area, rating, eta, ...menu } = f; // 순수 메뉴만
    out.push({ ...menu, sample: true });
  }
  return out;
}

// 실가게는 카테고리 기반 가상 예시 메뉴 10개(sample 라벨)를 받는다 — 실가게에
// 구체 메뉴를 날조하지 않는다(정직성 원칙). 예시가 하나도 없는 카테고리의 가게는
// 합류시키지 않는다(빈 카드 방지).
const bukguWithMenus = BUKGU_SHOPS
  .map((s) => ({ ...s, menu: templateMenusFor(s.cat, 10) }))
  .filter((s) => s.menu.length > 0);

export const ALL_SHOPS = FEATURES.publicShops ? [...GWANGJU_SHOPS, ...bukguWithMenus] : GWANGJU_SHOPS;

/* 공공데이터 가게 메뉴 평탄화 — 추천 엔진 카탈로그 합류.
   id 는 10001+ 로 가상 카탈로그(1~)와 절대 충돌하지 않게 오프셋. */
function derivePublicFoods(shops) {
  const out = [];
  let id = 10001;
  for (const shop of shops) {
    for (const item of shop.menu) {
      out.push({ ...item, id: id++, shopId: shop.id, shop: shop.name, area: shop.area, rating: null, eta: null, public: true });
    }
  }
  return out;
}

export const ALL_FOODS = FEATURES.publicShops
  ? [...GWANGJU_FOODS, ...derivePublicFoods(bukguWithMenus)]
  : GWANGJU_FOODS;

export const PUBLIC_SHOP_COUNT = FEATURES.publicShops ? bukguWithMenus.length : 0;
export { BUKGU_STATS };
