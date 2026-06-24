import test from "node:test";
import assert from "node:assert/strict";
import { pointsState, costOf, canBuy, POINTS_PER_ORDER, DECOR_CATALOG } from "./decorCatalog.js";

test("적립 = 주문수 × POINTS_PER_ORDER, 음수 주문은 0", () => {
  assert.equal(pointsState(0, []).earned, 0);
  assert.equal(pointsState(5, []).earned, 5 * POINTS_PER_ORDER);
  assert.equal(pointsState(-3, []).earned, 0);
});

test("spent = 보유 비용 합, available = earned-spent (0 하한)", () => {
  const owned = ["balloon", "plant"]; // 15 + 25 = 40
  const st = pointsState(5, owned); // earned 50
  assert.equal(st.spent, 40);
  assert.equal(st.available, 10);
  // 주문 초기화로 earned<spent 여도 available 은 0 으로 클램프
  assert.equal(pointsState(0, owned).available, 0);
});

test("canBuy: 보유 중이면 false, 포인트 부족이면 false", () => {
  assert.equal(canBuy("sofa", 1, []), false); // earned 10 < 60
  assert.equal(canBuy("balloon", 2, []), true); // earned 20 >= 15
  assert.equal(canBuy("balloon", 2, ["balloon"]), false); // 이미 보유
  assert.equal(canBuy("없는키", 100, []), false);
});

test("costOf 는 카탈로그 비용, 없는 키는 0", () => {
  assert.equal(costOf("sofa"), 60);
  assert.equal(costOf("nope"), 0);
});

test("카탈로그 항목은 key/emoji/label/cost/pos 형태", () => {
  for (const d of DECOR_CATALOG) {
    assert.equal(typeof d.key, "string");
    assert.equal(typeof d.cost, "number");
    assert.ok(d.pos && typeof d.pos === "object");
  }
});
