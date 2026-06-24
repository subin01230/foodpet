import test from "node:test";
import assert from "node:assert/strict";
import { interactionFor, nearestDecoKey, DECO_INTERACTIONS } from "./decoInteractions.js";

test("interactionFor: 정의된 키는 배열, 없는 키는 null", () => {
  assert.ok(Array.isArray(interactionFor("sofa")));
  assert.equal(interactionFor("없는데코"), null);
});

test("nearestDecoKey: threshold 안의 가장 가까운 데코 key", () => {
  const placed = [
    { key: "sofa", x: 50, y: 88 },
    { key: "plant", x: 12, y: 82 },
  ];
  assert.equal(nearestDecoKey({ x: 52, y: 86 }, placed, 14), "sofa");
  assert.equal(nearestDecoKey({ x: 14, y: 80 }, placed, 14), "plant");
});

test("nearestDecoKey: threshold 밖이면 null", () => {
  const placed = [{ key: "sofa", x: 50, y: 88 }];
  assert.equal(nearestDecoKey({ x: 10, y: 10 }, placed, 14), null);
});

test("nearestDecoKey: 빈 입력 안전", () => {
  assert.equal(nearestDecoKey(null, []), null);
  assert.equal(nearestDecoKey({ x: 1, y: 1 }, []), null);
});

test("모든 상호작용 항목은 비어있지 않은 배열", () => {
  for (const [k, v] of Object.entries(DECO_INTERACTIONS)) {
    assert.ok(Array.isArray(v) && v.length > 0, `${k} 멘트 비어있음`);
  }
});
