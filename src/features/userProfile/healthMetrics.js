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

// 입력 '조합'의 타당성 검증(#12). 개별 clamp(나이 1~120·키 100~220·체중 20~300)만으론
// age 1·키 100·체중 300 같은 비현실 조합이 통과되므로, 성인 기준 나이대와 체질량(BMI)으로
// 조합을 한 번 더 거른다. 비정상이면 수치 대신 "입력값 확인" 안내를 띄우기 위함.
export function validateProfile({ age, height, weight } = {}) {
  const issues = [];
  if (age != null && (age < 10 || age > 100)) issues.push("나이");
  const m = (height || 0) / 100;
  const bmi = m > 0 && weight ? weight / (m * m) : null;
  if (bmi != null && (bmi < 13 || bmi > 40)) issues.push("키·체중(체질량)");
  return { valid: issues.length === 0, issues, bmi: bmi != null ? Math.round(bmi * 10) / 10 : null };
}

// 건강 게이팅(P1-2) — 건강 수치의 계산·표시·추천 반영을 켤지 말지의 단일 판정 지점.
// validateProfile(13~40)보다 엄격한 임계(BMI<15·>35)를 쓴다: 검증은 통과했더라도
// 극단 값이면 경고에서 멈추지 않고 건강 기반 수치·가중을 전부 끈다(가중치 0).
// 건강 수치를 추천에 연결하는 모든 소비자는 이 게이트를 거쳐야 한다.
export function healthGate({ age, height, weight } = {}) {
  const v = validateProfile({ age, height, weight });
  const extreme = v.bmi != null && (v.bmi < 15 || v.bmi > 35);
  const issues = v.valid && extreme ? ["키·체중(체질량)"] : v.issues;
  return { active: v.valid && !extreme, issues, bmi: v.bmi };
}
