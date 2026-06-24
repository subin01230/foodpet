/* ============================================================================
   healthMetrics (Track P / 내 건강 기준) — 나이·성별·키 기반 평균 수치 (순수, 테스트)
   ----------------------------------------------------------------------------
   표준체중(BMI 22)·건강 체중 범위(BMI 18.5~24.9)·기초대사량(Mifflin-St Jeor)·권장칼로리.
   체중 미입력 시 표준체중으로 BMR 추정. 의학적 진단이 아닌 일반 참고치.
============================================================================ */
export const ACTIVITY = { low: 1.2, light: 1.375, moderate: 1.55 };

// 표준 체중(kg) — BMI 22 기준
export function standardWeight(heightCm) {
  const m = (heightCm || 0) / 100;
  return Math.round(22 * m * m * 10) / 10;
}

// 건강 체중 범위(kg) — BMI 18.5 ~ 24.9
export function healthyWeightRange(heightCm) {
  const m = (heightCm || 0) / 100;
  return { min: Math.round(18.5 * m * m * 10) / 10, max: Math.round(24.9 * m * m * 10) / 10 };
}

// 기초대사량(kcal) — Mifflin-St Jeor. weightKg 없으면 표준체중 사용
export function bmr({ gender, age, heightCm, weightKg } = {}) {
  const w = weightKg || standardWeight(heightCm);
  const base = 10 * w + 6.25 * (heightCm || 0) - 5 * (age || 0);
  return Math.round(gender === "female" ? base - 161 : base + 5);
}

// 하루 권장 섭취 칼로리(kcal) — BMR × 활동계수(기본: 가벼운 활동)
export function dailyCalories(bmrVal, activity = ACTIVITY.light) {
  return Math.round((bmrVal || 0) * activity);
}
