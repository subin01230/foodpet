import test from "node:test";
import assert from "node:assert/strict";
import { earnedBadges, BADGE_DEFS } from "./badgeRules.js";

const keys = (stats) => earnedBadges(stats).map((b) => b.key);

test("빈/이상 입력에도 throw 하지 않고 빈 배열", () => {
  assert.deepEqual(keys({}), []);
  assert.deepEqual(keys(undefined), []);
  assert.deepEqual(keys({ orderCount: null, level: undefined }), []);
});

test("첫 주문 → first_order 획득, 단골/미식가 미획득", () => {
  const k = keys({ orderCount: 1, level: 1, personality: "neutral", health: { flags: [] } });
  assert.ok(k.includes("first_order"));
  assert.ok(!k.includes("regular"));
  assert.ok(!k.includes("gourmet"));
});

test("누적 10/30 → regular/gourmet 단계 획득", () => {
  assert.ok(keys({ orderCount: 10 }).includes("regular"));
  assert.ok(keys({ orderCount: 30 }).includes("gourmet"));
});

test("균형 마스터는 avgBalance≥0.8 + 주문≥5 동시 충족", () => {
  assert.ok(!keys({ avgBalance: 0.9, orderCount: 3 }).includes("balanced"));
  assert.ok(keys({ avgBalance: 0.9, orderCount: 5 }).includes("balanced"));
});

test("개성 발현은 personality!=neutral", () => {
  assert.ok(!keys({ personality: "neutral" }).includes("personality"));
  assert.ok(keys({ personality: "carbs" }).includes("personality"));
});

test("건강 지킴이는 주문≥5 + 영양 플래그 0", () => {
  assert.ok(keys({ orderCount: 6, health: { flags: [] } }).includes("healthy"));
  assert.ok(!keys({ orderCount: 6, health: { flags: [{ key: "sodium" }] } }).includes("healthy"));
});

test("모든 뱃지 정의는 key/icon/label/test 형태", () => {
  for (const b of BADGE_DEFS) {
    assert.equal(typeof b.key, "string");
    assert.equal(typeof b.label, "string");
    assert.equal(typeof b.test, "function");
  }
});
