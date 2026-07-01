import { test } from "node:test";
import assert from "node:assert/strict";
import {
  macroRatios, balanceScore, levelFromXp, stageFromLevel,
  dominantMacro, analyzeHealth, computeStats, xpForOrder,
  foodAllergenHits, isUnsafe,
} from "./petEngine.js";
import { MOCK_ORDERS } from "../data/foods.js";

test("macroRatios 는 합이 1 (영양이 있을 때)", () => {
  const r = macroRatios({ carbs: 50, protein: 25, fat: 25 });
  assert.ok(Math.abs(r.carbs + r.protein + r.fat - 1) < 1e-9);
});

test("macroRatios 는 빈 영양에서 0 을 반환", () => {
  assert.deepEqual(macroRatios({ carbs: 0, protein: 0, fat: 0 }), { carbs: 0, protein: 0, fat: 0 });
});

test("balanceScore 는 균형 잡힌 끼니에서 더 높다", () => {
  const balanced = balanceScore({ carbs: 62, protein: 31, fat: 14 }); // ~50/25/25 kcal 비율
  const skewed = balanceScore({ carbs: 120, protein: 5, fat: 2 });
  assert.ok(balanced > skewed);
});

test("levelFromXp 는 XP 가 늘수록 레벨이 단조 증가", () => {
  let prev = 0;
  for (const xp of [0, 50000, 120000, 300000, 700000, 1200000]) {
    const { level } = levelFromXp(xp);
    assert.ok(level >= prev);
    prev = level;
  }
});

test("levelFromXp 는 10만원마다 레벨업하고 초과분을 다음 레벨로 이월", () => {
  assert.deepEqual(levelFromXp(0), { level: 1, xpIntoLevel: 0, xpForNext: 100000 });
  assert.equal(levelFromXp(99999).level, 1);
  const at2 = levelFromXp(100000);
  assert.equal(at2.level, 2);
  assert.equal(at2.xpIntoLevel, 0);
  const carried = levelFromXp(130000); // 10만 달성 + 3만 이월
  assert.equal(carried.level, 2);
  assert.equal(carried.xpIntoLevel, 30000);
  assert.equal(carried.xpForNext, 100000);
  assert.equal(levelFromXp(250000).level, 3); // 누적 25만 → 레벨3, 5만 이월
});

test("xpForOrder 는 주문 금액(price)을 그대로 XP 로 쓴다", () => {
  assert.equal(xpForOrder({ price: 12000 }), 12000);
  assert.equal(xpForOrder({ price: 0 }), 0);
  assert.equal(xpForOrder({}), 0); // price 없는 레거시 주문 → 0
});

test("stageFromLevel 매핑", () => {
  assert.equal(stageFromLevel(1).key, "egg");
  assert.equal(stageFromLevel(2).key, "smallCloud");
  assert.equal(stageFromLevel(4).key, "mediumCloud");
  assert.equal(stageFromLevel(6).key, "largeCloud");
  assert.equal(stageFromLevel(8).key, "bagCloud");
  assert.equal(stageFromLevel(10).key, "helmetCloud");
  assert.equal(stageFromLevel(11).key, "riderCloud");
});

test("dominantMacro 는 과한 영양소를 집어낸다", () => {
  assert.equal(dominantMacro({ carbs: 200, protein: 10, fat: 5 }), "carbs");
  // kcal 비율(탄4·단4·지9) 기준으로 대략 50/25/25 → balanced
  assert.equal(dominantMacro({ carbs: 62, protein: 31, fat: 14 }), "balanced");
});

test("analyzeHealth 는 나트륨 과다를 플래그한다", () => {
  const { flags } = analyzeHealth([{ sodium: 2000, sugar: 5, fiber: 10 }]);
  assert.ok(flags.some((f) => f.key === "sodium" && f.level === "high"));
});

test("analyzeHealth 는 식이섬유 부족을 플래그한다", () => {
  const { flags } = analyzeHealth([{ sodium: 200, sugar: 5, fiber: 2 }]);
  assert.ok(flags.some((f) => f.key === "fiber" && f.level === "low"));
});

test("computeStats 는 MOCK_ORDERS 에서 일관된 형태를 반환", () => {
  const s = computeStats(MOCK_ORDERS);
  assert.equal(s.orderCount, MOCK_ORDERS.length);
  assert.ok(s.totalXp > 0);
  assert.ok(s.level >= 1);
  assert.ok(s.stage && s.stage.key);
  assert.ok(s.health && Array.isArray(s.health.flags));
  assert.equal(s.totalXp, MOCK_ORDERS.reduce((a, o) => a + xpForOrder(o), 0));
});

test("foodAllergenHits / isUnsafe 는 알레르기 교집합을 잡는다", () => {
  const food = { name: "치즈 떡볶이", allergens: ["dairy", "gluten", "soy"] };
  assert.deepEqual(foodAllergenHits(food, ["gluten"]), ["gluten"]);
  assert.equal(isUnsafe(food, ["gluten"]), true);
  assert.equal(isUnsafe(food, ["nuts"]), false);
  assert.equal(isUnsafe(food, []), false);
  assert.equal(isUnsafe({ name: "샐러드", allergens: [] }, ["gluten"]), false);
});

test("computeStats 는 빈 주문에서도 안전", () => {
  const s = computeStats([]);
  assert.equal(s.orderCount, 0);
  assert.equal(s.level, 1);
  assert.equal(s.avgBalance, 0);
});
