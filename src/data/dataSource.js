/* ============================================================================
   dataSource — 데이터 접근 어댑터
   ----------------------------------------------------------------------------
   앱(usePetBrain 등)은 이 모듈의 인터페이스(getFoods / getOrders / getShops)만
   호출한다. "데이터가 어디서 오는지"는 이 파일이 감춘다.

   ── 데이터는 두 종류다 (실서비스 기준) ─────────────────────────────────────
   ① 커머스 데이터 = 가게·메뉴·**주문 내역**
        → 소유자는 **요기요**. 요기요 앱에 얹히는 리텐션 레이어이므로 실서비스에서는
          요기요 내부 서비스 API(읽기 전용)로 받는다. 푸드펫이 자체 DB에 복제할 대상이
          아니다(중복·최신성 문제). 주문 내역이 곧 펫 성장 연료이므로 이 채널이 핵심.
   ② 펫 상태 = 레벨·XP·감정 입력·뱃지·방꾸미기·알레르기 설정
        → 소유자는 **푸드펫**. 요기요가 추적하지 않으므로 우리 저장소가 필요하다.
          지금은 localStorage(기기 로컬). 크로스기기 동기화가 필요해지면 요기요
          유저 프로필 저장소, 또는 OCI 서비스 매핑대로 **OCI Autonomous Database**
          (감정×주문 데이터 자산)로 승격한다.

   ※ 과거 이 자리에 "Supabase 어댑터" 스텁이 있었으나, Supabase는 *푸드펫이 자기
     식당 카탈로그 DB를 소유한 독립 앱*이라는 그림을 전제한다. 이는 "요기요 위의
     리텐션 레이어"라는 제품 정체성과 어긋나므로 폐기했다. 실서비스 데이터 소스는
     Supabase가 아니라 ①요기요 API + ②소유 펫-상태 저장소다.

   ── 지금(데모/해커톤) ────────────────────────────────────────────────────
   요기요 API도 소유 DB도 없으므로 mock(광주 가상 가맹점 + 북구 공공데이터 실가게)을
   쓴다. 아래 remoteSource 는 실서비스 통합 시 ①커머스 어댑터를 꽂을 자리이며,
   미구현 동안 mock 으로 폴백한다.

   ⚠️ 키/시크릿은 코드에 하드코딩하지 않는다. .env(=.gitignore) 로만 주입.
============================================================================ */
import { GWANGJU_ORDERS } from "./gwangjuShops.js";
import { ALL_FOODS, ALL_SHOPS } from "./shopCatalog.js"; // 가상 + 공공데이터 실가게 병합(FEATURES.publicShops)
import { enrichFood } from "./nutritionApi.js";
import { ociDbSource, ociDbAvailable } from "./ociDbSource.js";

// 실서비스 커머스 API 엔드포인트(가게·메뉴·주문). 데모에선 미설정 → mock 사용.
const COMMERCE_API = import.meta.env?.VITE_COMMERCE_API_URL;
export const USING_REMOTE = Boolean(COMMERCE_API);
// OCI ADB 검수 데이터 경로(구현계획서 P1) — APEX 가 승인한 데이터를 읽기 전용으로.
export const USING_OCI_DB = ociDbAvailable();

/* ---- mock 어댑터 (기본, 데모) ----
   시연 데이터: 광주 가상 가맹점(gwangjuShops.js) + 북구 공공데이터 실가게(bukguShops.js).
   getShops()는 스토어프론트 UI용, getFoods()는 펫 추천 엔진용, getOrders()는 초기 주문 이력.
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

/* ---- 원격 커머스 어댑터 (스텁 — 실서비스 통합 자리) ----
   실서비스에서 이 세 메서드는 **요기요 내부 서비스 API**를 호출한다(읽기 전용):
     getShops()  → 요기요 가게·메뉴 카탈로그
     getOrders() → 로그인 유저의 실제 요기요 주문 내역(= 펫 성장 연료)
     getFoods()  → 추천 후보 풀(가게 메뉴 평탄화). 반환 스키마만 mock 과 맞추면 됨.
   ※ 펫 상태(①과 별개인 ②)는 이 어댑터가 아니라 소유 저장소가 담당한다.
   미구현 동안은 mock 으로 폴백한다. */
const remoteSource = {
  async getFoods() {
    console.warn("[dataSource] 원격 커머스 어댑터 미구현 — mock 으로 폴백합니다.");
    return mockSource.getFoods();
  },
  async getOrders() {
    console.warn("[dataSource] 원격 커머스 어댑터 미구현 — mock 으로 폴백합니다.");
    return mockSource.getOrders();
  },
  async getShops() {
    console.warn("[dataSource] 원격 커머스 어댑터 미구현 — mock 으로 폴백합니다.");
    return mockSource.getShops();
  },
};

/* ---- OCI ADB 어댑터 (검수 콘솔 경로, 구현계획서 P1-4) ----
   호출 단위로 mock 폴백 — 프록시 501/타임아웃/스키마 오류 어느 경우에도 데모 무중단.
   우선순위: OCI ADB(검수 데이터) > 요기요 원격(실서비스) > mock. 데모에선 env 를
   설정한 경로만 켜지므로 충돌 없음. */
const ociDbWithFallback = {
  async getFoods() {
    try { return await ociDbSource.getFoods(); }
    catch (e) { console.warn("[dataSource] OCI ADB 실패 → mock 폴백:", e?.message); return mockSource.getFoods(); }
  },
  async getOrders() {
    try { return await ociDbSource.getOrders(); }
    catch (e) { console.warn("[dataSource] OCI ADB 실패 → mock 폴백:", e?.message); return mockSource.getOrders(); }
  },
  async getShops() {
    try { return await ociDbSource.getShops(); }
    catch (e) { console.warn("[dataSource] OCI ADB 실패 → mock 폴백:", e?.message); return mockSource.getShops(); }
  },
};

const baseSource = USING_OCI_DB ? ociDbWithFallback : USING_REMOTE ? remoteSource : mockSource;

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
