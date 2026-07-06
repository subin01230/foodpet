/* ============================================================================
   dataSource — 데이터 접근 어댑터 (#3 실데이터 연동 준비)
   ----------------------------------------------------------------------------
   앱은 이 모듈의 인터페이스(getFoods / getOrders / appendOrder)만 사용합니다.
   기본값은 mock 이며, 환경변수(VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)가
   설정되면 Supabase 어댑터로 자동 전환되도록 자리를 만들어 뒀습니다.

   ⚠️ 키/시크릿은 코드에 하드코딩하지 않습니다. .env(=.gitignore) 로만 주입.
============================================================================ */
import { GWANGJU_ORDERS } from "./gwangjuShops.js";
import { ALL_FOODS, ALL_SHOPS } from "./shopCatalog.js"; // 가상 + 공공데이터 실가게 병합(FEATURES.publicShops)
import { enrichFood } from "./nutritionApi.js";

const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY;
export const USING_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);

/* ---- mock 어댑터 (기본) ----
   시연 데이터: 광주광역시 "가상" 가맹점(gwangjuShops.js).
   getShops()는 스토어프론트 UI용, getFoods()는 펫 추천 엔진용.
   (이전 일반 카탈로그는 foods.js 에 그대로 보존되어 있습니다.) */
const mockSource = {
  async getFoods() {
    return ALL_FOODS.slice();
  },
  async getOrders() {
    return GWANGJU_ORDERS.slice();
  },
  async getShops() {
    return ALL_SHOPS.slice();
  },
};

/* ---- Supabase 어댑터 (스텁) ----
   실제 연동 시 @supabase/supabase-js 를 설치하고 아래를 채우세요.
   스키마는 foods.js 의 필드명과 동일하게 맞추면 변경점이 최소화됩니다.

   import { createClient } from "@supabase/supabase-js";
   const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
   getFoods:  const { data } = await sb.from("foods").select("*"); return data;
   getOrders: const { data } = await sb.from("orders").select("*").order("date"); return data;
*/
const supabaseSource = {
  async getFoods() {
    console.warn("[dataSource] Supabase 어댑터 미구현 — mock 으로 폴백합니다.");
    return mockSource.getFoods();
  },
  async getOrders() {
    console.warn("[dataSource] Supabase 어댑터 미구현 — mock 으로 폴백합니다.");
    return mockSource.getOrders();
  },
  async getShops() {
    console.warn("[dataSource] Supabase 어댑터 미구현 — mock 으로 폴백합니다.");
    return mockSource.getShops();
  },
};

const baseSource = USING_SUPABASE ? supabaseSource : mockSource;

// 영양값(kcal) 없는 음식만 식약처 API(프록시)로 보강. 데모 카탈로그는 전부 채워져 있어 호출 0.
async function enrichFoods(foods) {
  if (!foods?.some((f) => f.kcal == null)) return foods; // 보강 불필요 → 그대로
  return Promise.all(foods.map(enrichFood));
}

export const dataSource = {
  getFoods: async () => enrichFoods(await baseSource.getFoods()),
  getOrders: () => baseSource.getOrders(),
  getShops: () => baseSource.getShops(),
};
