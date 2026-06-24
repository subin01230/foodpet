import test from "node:test";
import assert from "node:assert/strict";
import { pickProactiveLine, nextDelay, MIN_MS, MAX_MS, PROACTIVE_LINES } from "./proactiveLines.js";

test("컨텍스트 없으면 base 풀에서 선택", () => {
  assert.equal(pickProactiveLine({}, () => 0), PROACTIVE_LINES.base[0]);
});

test("끼니(lunch) 컨텍스트면 lunch 라인이 후보에 포함", () => {
  const ctx = { time: { meal: "lunch" } };
  // rng=1-ε → 풀의 마지막(=추가된 lunch 라인 중 하나)
  const line = pickProactiveLine(ctx, () => 0.999999);
  assert.ok(PROACTIVE_LINES.lunch.includes(line));
});

test("비 오는 날씨면 rain 라인이 후보에 포함", () => {
  const ctx = { weather: { loading: false, rainy: true } };
  const line = pickProactiveLine(ctx, () => 0.999999);
  assert.ok(PROACTIVE_LINES.rain.includes(line));
});

test("weather.loading 이면 날씨 라인 미포함(base 만)", () => {
  const ctx = { weather: { loading: true, rainy: true } };
  assert.equal(pickProactiveLine(ctx, () => 0), PROACTIVE_LINES.base[0]);
});

test("nextDelay 는 1~5분 범위", () => {
  assert.equal(nextDelay(() => 0), MIN_MS);
  assert.ok(nextDelay(() => 0.5) >= MIN_MS && nextDelay(() => 0.5) < MAX_MS);
  assert.ok(nextDelay(() => 0.999999) < MAX_MS);
});
