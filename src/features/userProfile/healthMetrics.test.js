import test from "node:test";
import assert from "node:assert/strict";
import { standardWeight, healthyWeightRange, bmr, dailyCalories, ACTIVITY, validateProfile, healthGate } from "./healthMetrics.js";

test("validateProfile: 정상 성인 조합은 valid", () => {
  assert.equal(validateProfile({ age: 25, height: 170, weight: 65 }).valid, true);
});

test("validateProfile: 비현실 조합(나이1·키100·체중300)은 invalid", () => {
  const r = validateProfile({ age: 1, height: 100, weight: 300 });
  assert.equal(r.valid, false);
  assert.ok(r.issues.includes("나이"));
  assert.ok(r.issues.some((i) => i.includes("체질량")));
  assert.ok(r.bmi > 40);
});

test("표준 체중 = BMI 22 × 키²", () => {
  assert.equal(standardWeight(170), 63.6); // 22*1.7^2 = 63.58 → 63.6
  assert.equal(standardWeight(160), 56.3); // 22*1.6^2 = 56.32 → 56.3
});

test("건강 체중 범위 = BMI 18.5~24.9", () => {
  const r = healthyWeightRange(170);
  assert.equal(r.min, 53.5); // 18.5*2.89
  assert.equal(r.max, 72.0); // 24.9*2.89 = 71.96 → 72.0
});

test("기초대사량 — Mifflin-St Jeor (성별 분기)", () => {
  // 남: 10*65 + 6.25*170 - 5*25 + 5 = 1592.5 → 1593
  assert.equal(bmr({ gender: "male", age: 25, heightCm: 170, weightKg: 65 }), 1593);
  // 여: 동일 입력 -161 분기 → 1426.5 → 1427
  assert.equal(bmr({ gender: "female", age: 25, heightCm: 170, weightKg: 65 }), 1427);
});

test("체중 미입력 시 표준체중으로 BMR 추정", () => {
  assert.equal(bmr({ gender: "male", age: 30, heightCm: 175 }), bmr({ gender: "male", age: 30, heightCm: 175, weightKg: standardWeight(175) }));
});

test("권장 칼로리 = BMR × 활동계수", () => {
  assert.equal(dailyCalories(1600, ACTIVITY.light), 2200); // 1600*1.375
  assert.equal(dailyCalories(1600, ACTIVITY.low), 1920);
});

test("healthGate(P1-2): 정상 프로필은 active", () => {
  const g = healthGate({ age: 25, height: 170, weight: 65 });
  assert.equal(g.active, true);
  assert.deepEqual(g.issues, []);
});

test("healthGate(P1-2): 검증(13~40)은 통과해도 극단 BMI(>35)면 게이트가 끈다", () => {
  const g = healthGate({ age: 25, height: 170, weight: 110 }); // BMI ≈ 38.1
  assert.equal(g.active, false);
  assert.ok(g.issues.includes("키·체중(체질량)"));
  assert.ok(g.bmi > 35);
});

test("healthGate(P1-2): BMI<15 도 게이트가 끈다", () => {
  const g = healthGate({ age: 25, height: 170, weight: 40 }); // BMI ≈ 13.8
  assert.equal(g.active, false);
});

test("healthGate(P1-2): 비현실 조합(나이 1)은 검증 사유 그대로 게이트", () => {
  const g = healthGate({ age: 1, height: 100, weight: 300 });
  assert.equal(g.active, false);
  assert.ok(g.issues.includes("나이"));
});
