/* ============================================================================
   mealWindows (Track P / 식사 인사) — 설정 시간대 + 인사 문구 (순수, 테스트 가능)
   ----------------------------------------------------------------------------
   앱 진입 시 현재 시각이 설정 끼니 시간대면 펫이 인사한다.
   시간대 설정은 여기 MEAL_WINDOWS 한 곳에서 관리(추가/수정 자유).
   값은 분 단위(시*60+분). end 는 미포함(예: 09:00 은 아침 종료).
============================================================================ */
export const MEAL_WINDOWS = [
  { key: "breakfast", label: "아침", start: 6 * 60 + 30, end: 9 * 60 }, // 06:30~09:00
  { key: "lunch", label: "점심", start: 11 * 60, end: 13 * 60 }, //        11:00~13:00
  { key: "dinner", label: "저녁", start: 17 * 60 + 30, end: 19 * 60 }, //  17:30~19:00
];

// 현재 시각이 속한 끼니 창(없으면 null)
export function currentMeal(date = new Date()) {
  const mins = date.getHours() * 60 + date.getMinutes();
  return MEAL_WINDOWS.find((w) => mins >= w.start && mins < w.end) || null;
}

// 끼니 시간대면 인사 문구, 아니면 null. 예) "지금은 11시 40분! 점심먹을 시간이에요~"
export function mealGreeting(date = new Date()) {
  const meal = currentMeal(date);
  if (!meal) return null;
  const h = date.getHours();
  const m = date.getMinutes();
  const time = m === 0 ? `${h}시` : `${h}시 ${m}분`;
  return `지금은 ${time}! ${meal.label}먹을 시간이에요~`;
}
