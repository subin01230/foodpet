import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRecommendedPool, classifyIntent, scoreCandidate, filterByNegation } from "./rouletteEngine.js";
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

test("filterByNegation: 부정조건 없으면 원본·빈 태그", () => {
  const r = filterByNegation(MOCK_FOODS, "메뉴 추천해줘");
  assert.equal(r.foods.length, MOCK_FOODS.length);
  assert.deepEqual(r.tags, []);
});

test("filterByNegation: '매운 건 싫어'는 매운 음식을 실제로 제외", () => {
  const r = filterByNegation(MOCK_FOODS, "매운 건 싫어");
  assert.ok(r.tags.includes("매운맛 제외"));
  assert.ok(r.foods.length < MOCK_FOODS.length, "매운 후보가 줄어야 함");
  // 대표 매운 메뉴가 후보에서 빠졌는지
  for (const name of ["마라탕", "짬뽕", "치즈 떡볶이"]) {
    if (MOCK_FOODS.some((f) => f.name === name)) {
      assert.ok(!r.foods.some((f) => f.name === name), `${name} 제외돼야 함`);
    }
  }
});

test("filterByNegation: 과도 제외로 0이 되면 원본 유지(추천 소멸 방지)", () => {
  const only = [MOCK_FOODS.find((f) => f.name === "마라탕")].filter(Boolean);
  const r = filterByNegation(only, "매운 건 싫어");
  assert.equal(r.foods.length, only.length); // 전멸 대신 원본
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

test("classifyIntent 는 추천 의도에서도 텍스트 감정을 함께 반환(B6)", () => {
  const r = classifyIntent("스트레스 받는데 메뉴 추천해줘");
  assert.equal(r.type, "recommend");
  assert.equal(r.emotion, "스트레스");
  // 감정만 있고 의도 키워드 없으면 공감
  assert.equal(classifyIntent("오늘 너무 우울해").type, "empathy");
});

test("변수 충돌(P1-1): 더운+비 오는 날엔 단기기상(비)이 우선 — 따뜻한 메뉴 가중↑", () => {
  const ctx = { weather: { hot: true, rainy: true, loading: false } };
  const warm = { name: "칼국수", warm: true, weather: ["rain"], kcal: 500, sodium: 900, sugar: 2 };
  const cold = { name: "물냉면", warm: false, weather: ["hot"], kcal: 450, sodium: 800, sugar: 4 };
  const wWarm = scoreCandidate(warm, { context: ctx, stats }).contributions.weather;
  const wCold = scoreCandidate(cold, { context: ctx, stats }).contributions.weather;
  assert.ok(wWarm > wCold, `비 오는 날엔 따뜻한 메뉴 우선이어야 함 (warm=${wWarm}, cold=${wCold})`);
});

test("무더위(불쾌지수↑)엔 시원·산뜻한 메뉴가 무겁고 따뜻한 메뉴보다 가중↑", () => {
  const ctx = { weather: { muggy: true, hot: true, rainy: false, loading: false } };
  const cool = { name: "물냉면", warm: false, weather: ["hot"], kcal: 450, sodium: 800, sugar: 4 };
  const heavyWarm = { name: "부대찌개", warm: true, weather: ["any"], kcal: 760, sodium: 1600, sugar: 6 };
  const wCool = scoreCandidate(cool, { context: ctx, stats }).contributions.weather;
  const wWarm = scoreCandidate(heavyWarm, { context: ctx, stats }).contributions.weather;
  assert.ok(wCool > wWarm, `무더위엔 시원한 메뉴가 우선이어야 함 (cool=${wCool}, warm=${wWarm})`);
});

test("기분(스트레스)에 어울리는 메뉴가 강하게 가중", () => {
  let stressHits = 0;
  for (let s = 1; s <= 30; s++) {
    const pool = buildRecommendedPool(MOCK_FOODS, stats, { emotion: "스트레스", rng: seeded(s) });
    if (pool.some((f) => f.mood?.includes("스트레스"))) stressHits++;
  }
  assert.ok(stressHits >= 25, `스트레스 추천 풀에 스트레스 태그가 거의 매번 등장해야 함 (${stressHits}/30)`);
});

test("P0-1: '매운 거 싫어'는 라볶이·닭볶음탕·마파두부를 실제로 제외(정규식 보강)", () => {
  const foods = [
    { name: "라볶이", cat: "분식", kcal: 620, sodium: 1300, sugar: 12 },
    { name: "닭볶음탕", cat: "한식", kcal: 680, sodium: 1500, sugar: 8 },
    { name: "마파두부 덮밥", cat: "중식", kcal: 640, sodium: 1400, sugar: 6 },
    { name: "김밥", cat: "분식", kcal: 420, sodium: 700, sugar: 4 },
  ];
  const r = filterByNegation(foods, "매운 거 싫어");
  assert.ok(r.tags.includes("매운맛 제외"));
  for (const name of ["라볶이", "닭볶음탕", "마파두부 덮밥"]) {
    assert.ok(!r.foods.some((f) => f.name === name), `${name} 제외돼야 함`);
  }
  assert.ok(r.foods.some((f) => f.name === "김밥"), "순한 메뉴는 남아야 함");
});

test("P0-1 정직 표시: 실제로 제거된 후보가 없으면 태그도 없다", () => {
  const mild = [
    { name: "김밥", cat: "분식", kcal: 420, sodium: 700, sugar: 4 },
    { name: "우동", cat: "일식", kcal: 480, sodium: 900, sugar: 5 },
  ];
  const r = filterByNegation(mild, "매운 거 싫어");
  assert.equal(r.foods.length, mild.length, "제거할 매운 후보가 없으니 원본 유지");
  assert.deepEqual(r.tags, [], "발화 감지만으로 '제외 반영' 태그를 붙이면 안 됨");
});

test("P0-1 정직 표시: 0건 폴백(전멸→원본 유지) 시에도 태그 없음", () => {
  const only = [{ name: "라볶이", cat: "분식", kcal: 620, sodium: 1300, sugar: 12 }];
  const r = filterByNegation(only, "매운 거 싫어");
  assert.equal(r.foods.length, only.length, "전멸 대신 원본 유지");
  assert.deepEqual(r.tags, [], "실제 제외가 유지되지 않았으니 태그도 없어야 함");
});
