import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRecommendedPool, classifyIntent } from "./rouletteEngine.js";
import { computeStats } from "./petEngine.js";
import { MOCK_FOODS, MOCK_ORDERS } from "../data/foods.js";

const stats = computeStats(MOCK_ORDERS);

// 결정적 테스트를 위한 시드 RNG (Mulberry32)
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("classifyIntent 는 룰렛/추천/감정을 구분", () => {
  assert.equal(classifyIntent("룰렛 돌려줘").type, "roulette");
  assert.equal(classifyIntent("메뉴 추천해줘").type, "recommend");
  assert.equal(classifyIntent("오늘 너무 우울해").emotion, "우울");
});

test("buildRecommendedPool 은 호출마다 다른 결과를 낸다(가중 랜덤)", () => {
  const A = buildRecommendedPool(MOCK_FOODS, stats, { rng: seeded(1) });
  const B = buildRecommendedPool(MOCK_FOODS, stats, { rng: seeded(2) });
  const idsA = A.map((f) => f.id).join(",");
  const idsB = B.map((f) => f.id).join(",");
  assert.notEqual(idsA, idsB, `같은 결과면 안 됨: ${idsA}`);
});

test("더운 날씨엔 시원한 메뉴가 더 자주 등장", () => {
  const hotCtx = { weather: { hot: true, cold: false, rainy: false }, time: { meal: "lunch" } };
  let coldMenuHits = 0;
  for (let s = 1; s <= 30; s++) {
    const pool = buildRecommendedPool(MOCK_FOODS, stats, { context: hotCtx, rng: seeded(s) });
    if (pool.some((f) => f.weather?.includes("hot") && !f.warm)) coldMenuHits++;
  }
  assert.ok(coldMenuHits >= 25, `더운날 추천에 시원한 메뉴가 거의 매번 등장해야 함 (${coldMenuHits}/30)`);
});

test("비/추운 날엔 따뜻한 메뉴가 더 자주 등장", () => {
  const coldCtx = { weather: { cold: true, hot: false, rainy: true }, time: { meal: "dinner" } };
  let warmHits = 0;
  for (let s = 1; s <= 30; s++) {
    const pool = buildRecommendedPool(MOCK_FOODS, stats, { context: coldCtx, rng: seeded(s) });
    if (pool.filter((f) => f.warm).length >= 4) warmHits++;
  }
  assert.ok(warmHits >= 22, `비/추운날 추천에 따뜻한 메뉴 비중이 높아야 함 (${warmHits}/30)`);
});

test("야식대엔 무거운(>700kcal) 음식이 줄어든다", () => {
  const late = { time: { meal: "late" } };
  const day = { time: { meal: "lunch" } };
  let heavyLate = 0, heavyDay = 0;
  for (let s = 1; s <= 40; s++) {
    heavyLate += buildRecommendedPool(MOCK_FOODS, stats, { context: late, rng: seeded(s) })
      .filter((f) => f.kcal > 700).length;
    heavyDay += buildRecommendedPool(MOCK_FOODS, stats, { context: day, rng: seeded(s) })
      .filter((f) => f.kcal > 700).length;
  }
  assert.ok(heavyLate < heavyDay, `야식엔 무거운 음식 비중이 점심보다 적어야 함 (late=${heavyLate}, day=${heavyDay})`);
});

test("알레르기 가드레일은 위험 음식을 전면 제외", () => {
  const ctx = { time: { meal: "dinner" } };
  for (let s = 1; s <= 20; s++) {
    const pool = buildRecommendedPool(MOCK_FOODS, stats, { context: ctx, allergies: ["dairy", "gluten"], rng: seeded(s) });
    for (const f of pool) {
      const hits = (f.allergens || []).filter((a) => ["dairy", "gluten"].includes(a));
      assert.equal(hits.length, 0, `${f.name}이 알레르기 가드레일을 뚫음`);
    }
  }
});

test("기분(스트레스)에 어울리는 메뉴가 강하게 가중", () => {
  let stressHits = 0;
  for (let s = 1; s <= 30; s++) {
    const pool = buildRecommendedPool(MOCK_FOODS, stats, { emotion: "스트레스", rng: seeded(s) });
    if (pool.some((f) => f.mood?.includes("스트레스"))) stressHits++;
  }
  assert.ok(stressHits >= 25, `스트레스 추천 풀에 스트레스 태그가 거의 매번 등장해야 함 (${stressHits}/30)`);
});
