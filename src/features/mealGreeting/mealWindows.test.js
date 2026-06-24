import test from "node:test";
import assert from "node:assert/strict";
import { currentMeal, mealGreeting, MEAL_WINDOWS } from "./mealWindows.js";

const at = (h, m) => new Date(2026, 5, 23, h, m); // 시·분만 의미

test("끼니 시간대 판정 (경계 포함)", () => {
  assert.equal(currentMeal(at(6, 30)).key, "breakfast"); // start 포함
  assert.equal(currentMeal(at(8, 59)).key, "breakfast");
  assert.equal(currentMeal(at(9, 0)), null); // end 미포함
  assert.equal(currentMeal(at(11, 40)).key, "lunch");
  assert.equal(currentMeal(at(17, 30)).key, "dinner");
  assert.equal(currentMeal(at(19, 0)), null);
});

test("끼니 시간대가 아니면 null", () => {
  assert.equal(currentMeal(at(10, 0)), null);
  assert.equal(currentMeal(at(14, 0)), null);
  assert.equal(currentMeal(at(22, 0)), null);
});

test("인사 문구 — 예시와 동일", () => {
  assert.equal(mealGreeting(at(11, 40)), "지금은 11시 40분! 점심먹을 시간이에요~");
  assert.equal(mealGreeting(at(7, 5)), "지금은 7시 5분! 아침먹을 시간이에요~");
  assert.equal(mealGreeting(at(18, 0)), "지금은 18시! 저녁먹을 시간이에요~"); // 정각은 분 생략
});

test("끼니 시간대 아니면 인사 없음", () => {
  assert.equal(mealGreeting(at(15, 30)), null);
});

test("MEAL_WINDOWS 는 key/label/start/end 형태", () => {
  for (const w of MEAL_WINDOWS) {
    assert.equal(typeof w.label, "string");
    assert.ok(w.start < w.end);
  }
});
