/* ============================================================================
   proactiveLines (Track P / 능동 발화) — "먼저 말 걸기" 라인 풀 (하드코딩, 순수)
   ----------------------------------------------------------------------------
   모델 학습 전이라 규칙 기반 하드코딩 라인. 컨텍스트(끼니·날씨)로 후보를 넓혀 선택.
   rng 주입 가능 → 단위 테스트로 잠금(proactiveLines.test.js).
============================================================================ */
export const MIN_MS = 300_000; // 최소 5분
export const MAX_MS = 480_000; // 최대 8분

export const PROACTIVE_LINES = {
  base: ["배달 상태를 같이 확인해 볼까요?", "도착 전까지 가벼운 음식 퀴즈 어때요?"],
  breakfast: ["좋은 아침! 아침은 챙겨 먹었어? ☀️", "잘 잤어? 오늘도 잘 부탁해~"],
  lunch: ["점심시간이다! 배 안 고파? 🍚", "점심 뭐 먹지~? 같이 골라줄게!"],
  dinner: ["저녁이네~ 오늘 하루 어땠어?", "저녁 맛있는 거 먹자! 🍽️"],
  late: ["야식 땡기지 않아…? 🌙", "안 자고 뭐 해~ 출출하면 말해!"],
  rain: ["밖에 비 온다 ☔ 따뜻한 거 먹을까?", "비 오는 날엔 국물이지~"],
  cold: ["쌀쌀하다~ 뜨끈한 거 어때? 🧣", "감기 조심! 따뜻하게 챙겨 먹자."],
  hot: ["더워 죽겠어~ 시원한 거 먹자! 🍧"],
};

// context → 후보 라인 1개. (context.time.meal, context.weather 사용)
export function pickProactiveLine(context = {}, rng = Math.random) {
  const pool = [...PROACTIVE_LINES.base];
  const meal = context && context.time && context.time.meal;
  if (meal && PROACTIVE_LINES[meal]) pool.push(...PROACTIVE_LINES[meal]);
  const w = context && context.weather;
  if (w && !w.loading) {
    if (w.rainy) pool.push(...PROACTIVE_LINES.rain);
    else if (w.cold) pool.push(...PROACTIVE_LINES.cold);
    else if (w.hot) pool.push(...PROACTIVE_LINES.hot);
  }
  return pool[Math.floor(rng() * pool.length)];
}

// 다음 발화까지 5~8분 사이 지연(ms)
export function nextDelay(rng = Math.random) {
  return Math.floor(MIN_MS + rng() * (MAX_MS - MIN_MS));
}
