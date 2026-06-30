import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRerankPayload, applyRerank, geminiProvider } from "./geminiProvider.js";
import { computeStats } from "../engine/petEngine.js";
import { MOCK_FOODS, MOCK_ORDERS } from "../data/foods.js";

const stats = computeStats(MOCK_ORDERS);

// 가짜 안전 후보 풀 (엔진이 만든 형태: id/name + _contrib/_emotionWhy)
const pool = [
  { id: 11, name: "김치찌개", _contrib: { base: 1, emotion: 8.2, weather: 7 }, _emotionWhy: "따뜻·매콤" },
  { id: 12, name: "된장찌개", _contrib: { base: 1, emotion: 3.1, weather: 0 }, _emotionWhy: "구수·위로" },
  { id: 17, name: "우동", _contrib: { base: 1, emotion: 1.0, weather: 7 }, _emotionWhy: null },
];

test("buildRerankPayload 는 §8 형태(축 기여도+감정 근거)로 후보를 직렬화", () => {
  const p = buildRerankPayload(pool, { emotion: "우울", context: { time: { meal: "dinner" } } });
  assert.equal(p.emotion, "우울");
  assert.equal(p.meal, "dinner");
  assert.equal(p.candidates.length, 3);
  assert.deepEqual(
    p.candidates[0],
    { id: 11, name: "김치찌개", contrib: { base: 1, emotion: 8.2, weather: 7 }, emotionWhy: "따뜻·매콤" }
  );
});

test("applyRerank 는 주어진 순서로 재배열한다", () => {
  const out = applyRerank(pool, [17, 11, 12]);
  assert.deepEqual(out.map((f) => f.id), [17, 11, 12]);
});

test("applyRerank 는 후보 외(환각) id 를 무시한다(창작 차단)", () => {
  const out = applyRerank(pool, [999, 12, 11]); // 999 는 풀에 없음
  assert.deepEqual(out.map((f) => f.id), [12, 11, 17]); // 999 무시, 누락된 17 은 뒤에 보존
});

test("applyRerank 는 누락 후보를 드롭하지 않고 원순서로 보존(안전셋 유지)", () => {
  const out = applyRerank(pool, [11]); // 11 만 언급
  assert.deepEqual(out.map((f) => f.id), [11, 12, 17]);
  assert.equal(out.length, pool.length); // 개수 불변 = 순열
});

test("applyRerank 는 중복 id 를 1회만 반영", () => {
  const out = applyRerank(pool, [12, 12, 12]);
  assert.deepEqual(out.map((f) => f.id), [12, 11, 17]);
});

test("geminiProvider 는 키가 없으면 규칙 기반으로 폴백(throw 없음)", async () => {
  // 테스트 환경엔 VITE_GEMINI_API_KEY/PROXY 가 없음 → 재정렬 시도 없이 base 반환
  const res = await geminiProvider.respond({
    text: "룰렛 돌려줘", stats, foods: MOCK_FOODS, context: null, allergies: [],
  });
  assert.equal(res.intent, "roulette");
  assert.ok(res.pool.length > 0);
  assert.equal(res.rerankReason, undefined); // 폴백이므로 재정렬 근거 없음
});
