/* ============================================================================
   config — 중앙 기능 스위치
   ----------------------------------------------------------------------------
   각 기능을 "콘센트처럼" 꽂았다 뺐다 하는 곳입니다.
   값을 true/false 로 바꾸면 해당 기능이 앱에서 깔끔히 켜지거나 사라집니다.
   (컴포넌트들이 이 플래그를 보고 자기 자신을 렌더링/동작시킵니다.)
============================================================================ */
export const FEATURES = {
  voice: true,        // 음성 인식(말하기 버튼)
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
  decoInteract: true, // 로밍 중 데코 곁에 멈추면 하드코딩 상호작용 (대시보드)
  userProfile: true,  // 내 건강 기준(나이·성별·키 → 표준체중/BMR/권장칼로리), 런타임 on/off
  moodInput: true,    // 감정 1탭 입력(6감정 이모지) → 추천 감정 축 (DE-2)
  capture: true,      // P-1: 펫 전용 공간(S.space) 스크린샷 → 공유 팝업 (html2canvas 지연 로드)
  rewards: false,     // P-2: 레벨업 mock 쿠폰/포인트 (스캐폴드 예정)
  costumes: false,    // P-4: 주문 기반 코스튬 언락 (스캐폴드 예정)
};

// AI "두뇌" 선택: 'rule'(규칙 기반, 기본) | 'local'(로컬 모델, 추후)
// 로컬 모델이 준비되면 이 한 줄만 'local' 로 바꾸면 됩니다.
export const AI_PROVIDER = "rule";
