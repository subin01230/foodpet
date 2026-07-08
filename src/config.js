/* ============================================================================
   config — 중앙 기능 스위치
   ----------------------------------------------------------------------------
   각 기능을 "콘센트처럼" 꽂았다 뺐다 하는 곳입니다.
   값을 true/false 로 바꾸면 해당 기능이 앱에서 깔끔히 켜지거나 사라집니다.
   (컴포넌트들이 이 플래그를 보고 자기 자신을 렌더링/동작시킵니다.)
============================================================================ */
export const FEATURES = {
  voice: true,        // 음성 인식(말하기 버튼) — 핸즈프리 연속 대화
  voiceReply: true,   // 펫이 답을 음성으로 읽어줌(TTS, speechSynthesis)
  roaming: true,      // 캐릭터 자유 로밍
  roulette: true,     // 추천 룰렛
  dashboard: true,    // 영양 대시보드(XP/매크로/통계)
  healthFlags: true,  // 확장 영양 플래그(나트륨/당류/식이섬유)
  growthFx: true,     // 레벨업/진화 연출(플래시 + 말풍선)

  // ── Track P (제품 기능) — 각 기능은 src/features/<name>/ 의 독립 모듈.
  //    모듈이 이 플래그를 "스스로" 보고 렌더/스킵한다(코어엔 마운트 1줄뿐).
  //    완전 제거 = 마운트 1줄 되돌리기 + 폴더 삭제 + 이 줄 삭제. (features/README.md)
  roomScene: true,    // P-5: 배경 룸 + 창밖 날씨(6종)·시간대(4) 라이브 (시각 전용)
  badges: true,       // P-3: 칭호/뱃지 (엔진 상태 파생)
  roomDecor: true,    // 주문 포인트로 배경 룸 꾸미기 (구매=localStorage 영속)
  proactiveTalk: true, // 1~5분 랜덤으로 펫이 먼저 말 걸기 (두 화면 공통)
  mealGreeting: true,  // 앱 진입 시 설정 끼니 시간대면 "지금은 N시! 점심먹을 시간이에요~"
  userProfile: true,  // 내 건강 기준(나이·성별·키 → 표준체중/BMR/권장칼로리), 런타임 on/off
  moodInput: true,    // 감정 1탭 입력(6감정 이모지) → 추천 감정 축 (DE-2)
  capture: true,      // P-1: 펫 전용 공간(S.space) 스크린샷 → 공유 팝업 (html2canvas 지연 로드)
  rewards: true,      // P-2: 레벨업마다 랜덤 쿠폰 발행(정액 1~5천원·정률 5~10%, 금액 대비 차등)
  costumes: false,    // P-4: 주문 기반 코스튬 언락 (스캐폴드 예정)
  publicShops: true,  // [테스트 브랜치] 북구 공공데이터 실가게 36곳 합류(bukguShops.js) — 평점 날조 금지·예시 메뉴 표기
};

// AI "두뇌" 선택: 'rule'(규칙 기반, 기본) | 'gemini'(Gemini 재정렬+대사)
//  - 'gemini' 라도 API 키가 없거나 호출이 실패하면 자동으로 규칙 기반으로 폴백합니다.
//    (안전·점수·prior 는 항상 결정론 엔진. Gemini 는 안전 후보 위에서 재정렬·표현만.)
export const AI_PROVIDER = "gemini";

// [테스트 브랜치 test/oci-swap-demo] 두뇌 런타임 오버라이드 — OCI 스왑 시연(C안)용.
// 우선순위: URL ?ai= > localStorage > 위 AI_PROVIDER 상수. 잘못된 값은 무시.
// (usePetBrain 이 provider 를 마운트 시 1회 고정하므로 변경 적용은 새로고침.)
// 'oci'=OCI·Gemini(하위호환: 기존 ?ai=oci 링크 유지), 'oci-cohere'=OCI·Cohere — 이원 상시(계획서 §11).
export const AI_PROVIDER_IDS = ["rule", "gemini", "oci", "oci-cohere"];
const AI_OVERRIDE_KEY = "foodpet.ai.provider";
export function resolveAIProvider() {
  try {
    if (typeof location !== "undefined") {
      const q = new URLSearchParams(location.search).get("ai");
      if (AI_PROVIDER_IDS.includes(q)) return q;
    }
    if (typeof localStorage !== "undefined") {
      const s = localStorage.getItem(AI_OVERRIDE_KEY);
      if (AI_PROVIDER_IDS.includes(s)) return s;
    }
  } catch { /* 비브라우저(테스트)·저장소 접근 불가 → 상수 사용 */ }
  return AI_PROVIDER;
}
export function setAIProviderOverride(id) {
  try {
    if (typeof localStorage === "undefined") return;
    if (AI_PROVIDER_IDS.includes(id)) localStorage.setItem(AI_OVERRIDE_KEY, id);
    else localStorage.removeItem(AI_OVERRIDE_KEY);
  } catch { /* 저장 불가 환경 무시 */ }
}

/* ----------------------------------------------------------------------------
   Gemini 설정 — "고빈도 3.1 Flash-Lite + 저빈도·고가치 3.1 Flash" 이원 티어링.
   (Primary User 결정 2026-06-24: 고빈도=3.1 Flash-Lite, 특별=3.5 Flash. 협의문서 §13 참조)

   ▸ 모델 ID 는 반드시 "상수"로만 둔다 → 구글 단종 시 이 한 줄만 교체(앱 무변경).
   ▸ fallback: 앞 모델이 404(단종)/오류면 다음 모델로. 모두 실패하면 provider 가
     규칙 기반으로 최종 폴백(데모·서비스 무중단).
   ▸ 키: 데모 = VITE_GEMINI_API_KEY(클라 직접). 실서비스 = 서버 프록시 권장
     (VITE_GEMINI_PROXY 가 있으면 키를 클라에 노출하지 않고 프록시로 호출).
---------------------------------------------------------------------------- */
const env = import.meta.env ?? {};
export const GEMINI = {
  // 역할별 기본 모델 (버전 핀: 키 발급 후 dated suffix 예: -001 적용 권장)
  models: {
    dialogue: "gemini-3.1-flash-lite", // 고빈도: 펫 일상 대사(공감 한 줄)
    rerank: "gemini-3.1-flash-lite",   // 고빈도: 추천 재정렬(JSON 순서+1줄 근거)
    special: "gemini-3.5-flash",       // 저빈도·고가치: 진화/기념일/배달지연 위로
  },
  // 폴백 체인 (앞→뒤 순서로 시도). 2.5 계열은 2026-10-16 이후 종료 예정(Google 공식)이라
  // 제거 — 살아있는 3.x 두 티어로 상호 폴백한다(모두 실패 시 provider 가 규칙 엔진 최종 폴백).
  fallback: {
    dialogue: ["gemini-3.1-flash-lite", "gemini-3.5-flash"],
    rerank: ["gemini-3.1-flash-lite", "gemini-3.5-flash"],
    special: ["gemini-3.5-flash", "gemini-3.1-flash-lite"],
  },
  endpoint: "https://generativelanguage.googleapis.com/v1beta",
  apiKey: env.VITE_GEMINI_API_KEY || "",   // 데모용(클라 직접 호출)
  // 서버 프록시(키 은닉). 기본=동일출처 /api/gemini — nutrition 과 동일 패턴이라
  // VITE_GEMINI_PROXY 인라인 여부와 무관하게 배포에서 두뇌가 항상 연결된다.
  // (로컬 dev 처럼 프록시가 없으면 호출 실패 → geminiProvider 가 룰 엔진으로 폴백)
  proxyUrl: env.VITE_GEMINI_PROXY || "/api/gemini",
  cache: true,                              // 동일 요청 인메모리 캐싱(호출·비용 절감)
};

// Gemini 두뇌를 실제로 쓸 수 있는 상태인지(키 또는 프록시 중 하나라도 있으면 true)
export const geminiAvailable = () => Boolean(GEMINI.apiKey || GEMINI.proxyUrl);

/* ----------------------------------------------------------------------------
   [테스트 브랜치] OCI Generative AI 설정 — 이원 모델 스왑 시연(계획서 §11).
   ▸ OCI 는 요청 서명 인증이라 브라우저 직접 호출 불가 → 서명 프록시 필수.
   ▸ 클라이언트는 variant 별칭(gemini|cohere)만 보낸다 — 실 모델 ID·apiFormat 은
     서버 프록시의 env(OCI_GENAI_MODEL_ID_GEMINI/_COHERE)가 단독 결정(시크릿·정책 서버 고정).
   ▸ 아래 referenceModels 는 표기/문서용 참고값(오사카 온디맨드, 2026-07 재검증):
     - gemini: 본체 두뇌와 동일 계열(프롬프트 재검증 최소). ※ 2.5-flash-lite 는
       2026-07-22 OCI 은퇴라 사용 금지, OCI 에 gemini-3.x 등재 시 env 교체로 승계.
     - cohere: OCI 네이티브 호스팅(심사 정합성) + 한국어 공식 지원, 임박 은퇴 없음.
   ▸ mock: 프록시 없이 "스왑 성공 장면"을 재현 — 응답에 모의 라벨 명시(정직 표시).
---------------------------------------------------------------------------- */
export const OCI = {
  referenceModels: {
    gemini: "google.gemini-2.5-flash",
    cohere: "cohere.command-a-03-2025",
  },
  proxyUrl: env.VITE_OCI_GENAI_PROXY || "", // 서명 프록시 URL(미구축=빈값 → 규칙 폴백)
  mock: env.VITE_OCI_MOCK === "1",          // 시연용 모의 응답 모드
};
export const ociAvailable = () => Boolean(OCI.proxyUrl);

/* ----------------------------------------------------------------------------
   AI 두뇌 "현재 상태" — 선택한 provider 가 실제로 연결됐는지 vs 규칙으로 폴백 중인지.
   각 provider 내부 폴백 규칙(키·프록시 없으면 규칙 엔진)을 그대로 반영해, UI 가
   "OCI 활성"처럼 보이지만 실제로는 규칙으로 도는 상태를 동적으로 드러낸다.
   ▸ config 레벨(결정적): OCI 는 프록시(또는 mock) 없으면 확정적으로 폴백.
     Gemini 는 proxyUrl 기본값(/api/gemini)이 있어 available=true → 런타임 호출
     실패(404 등)로 인한 폴백은 usePetBrain 의 lastAiFallback 으로 보강 판정한다.
   반환: { connected, mode: "live"|"mock"|"fallback"|"rule", note }
---------------------------------------------------------------------------- */
export function aiConfigStatus(id) {
  if (id === "oci" || id === "oci-cohere") { // 이원 OCI 경로 공통(계획서 §11)
    if (OCI.mock) return { connected: true, mode: "mock", note: "모의 응답 모드" };
    return OCI.proxyUrl
      ? { connected: true, mode: "live", note: "프록시 연결됨" }
      : { connected: false, mode: "fallback", note: "프록시 미연결" };
  }
  if (id === "gemini") {
    return geminiAvailable()
      ? { connected: true, mode: "live", note: "프록시/키 연결됨" }
      : { connected: false, mode: "fallback", note: "키·프록시 없음" };
  }
  return { connected: true, mode: "rule", note: "규칙 엔진" };
}

/* ----------------------------------------------------------------------------
   영양정보 — 식약처 식품영양성분 OpenAPI(전국통합식품영양성분정보-음식).
   ▸ data.go.kr 키는 절대 클라에 두지 않는다 → 항상 동일출처 프록시(/api/nutrition)로만.
     (브라우저 직접호출은 CORS 차단 + 키 노출 → 프록시 필수. 키는 서버 NUTRITION_API_KEY.)
   ▸ 데모 카탈로그는 빌드타임 리졸버로 이미 영양값이 채워져 있어 런타임 조회는
     "영양값 없는 신규/동적 메뉴"의 폴백 보강용이다(있으면 그대로 사용).
---------------------------------------------------------------------------- */
export const NUTRITION = {
  proxyUrl: env.VITE_NUTRITION_PROXY || "/api/nutrition", // 동일출처 서버리스 프록시
  cache: true,
};
// 프록시 경로가 있으면 시도(로컬 dev 등 프록시 미가동 시엔 호출 실패→null 폴백)
export const nutritionAvailable = () => Boolean(NUTRITION.proxyUrl);
