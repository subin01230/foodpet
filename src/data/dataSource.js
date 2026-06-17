/* ============================================================================
   dataSource — 데이터 접근 어댑터 (#3 실데이터 연동 준비)
   ----------------------------------------------------------------------------
   앱은 이 모듈의 인터페이스(getFoods / getOrders / appendOrder)만 사용합니다.
   기본값은 mock 이며, 환경변수(VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)가
   설정되면 Supabase 어댑터로 자동 전환되도록 자리를 만들어 뒀습니다.

   ⚠️ 키/시크릿은 코드에 하드코딩하지 않습니다. .env(=.gitignore) 로만 주입.
============================================================================ */
import { MOCK_FOODS, MOCK_ORDERS } from "./foods.js";

const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY;
export const USING_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);

/* ---- mock 어댑터 (기본) ---- */
const mockSource = {
  async getFoods() {
    return MOCK_FOODS.slice();
  },
  async getOrders() {
    return MOCK_ORDERS.slice();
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
};

export const dataSource = USING_SUPABASE ? supabaseSource : mockSource;
