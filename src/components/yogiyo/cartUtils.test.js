import { test } from "node:test";
import assert from "node:assert/strict";
import { addToCart, setQty, cartCount, itemsTotal, cartSummary, minOrderGap, unitPrice } from "./cartUtils.js";

const f = (id, price, shopId = "s1") => ({ id, name: "메뉴" + id, price, shopId });

test("addToCart: 같은 메뉴+옵션은 수량 합침, 다른 옵션은 별도 행", () => {
  let { cart } = addToCart([], f(1, 10000));
  ({ cart } = addToCart(cart, f(1, 10000)));
  assert.equal(cart.length, 1);
  assert.equal(cart[0].qty, 2);
  ({ cart } = addToCart(cart, f(1, 10000), 1, [{ name: "곱빼기", price: 2000 }]));
  assert.equal(cart.length, 2);
  assert.equal(cartCount(cart), 3);
});

test("addToCart: 다른 가게 메뉴 담으면 교체(한 가게 원칙) + replaced 플래그", () => {
  let { cart } = addToCart([], f(1, 10000, "s1"));
  const r = addToCart(cart, f(2, 5000, "s2"));
  assert.equal(r.replaced, true);
  assert.equal(r.cart.length, 1);
  assert.equal(r.cart[0].food.id, 2);
});

test("합계: 옵션 가격 포함, 수량 0 이하는 행 제거", () => {
  let { cart } = addToCart([], f(1, 10000), 2, [{ name: "치즈", price: 1500 }]);
  assert.equal(unitPrice(cart[0]), 11500);
  assert.equal(itemsTotal(cart), 23000);
  cart = setQty(cart, cart[0].key, 0);
  assert.equal(cart.length, 0);
});

test("cartSummary: 가상 가게는 실제 배달비, 공공데이터(null)는 0원+unknown 플래그(날조 금지)", () => {
  const { cart } = addToCart([], f(1, 12000));
  const virtual = cartSummary(cart, { fee: 2000, minOrder: 10000 });
  assert.equal(virtual.total, 14000);
  assert.equal(virtual.feeUnknown, false);
  const pub = cartSummary(cart, { fee: null, minOrder: null, public: true });
  assert.equal(pub.fee, 0);
  assert.equal(pub.feeUnknown, true);
  assert.equal(pub.total, 12000);
});

test("minOrderGap: 최소주문 미달분 계산, 정보 없음(null)은 제한 없음", () => {
  const { cart } = addToCart([], f(1, 8000));
  assert.equal(minOrderGap(cart, { minOrder: 12000 }), 4000);
  assert.equal(minOrderGap(cart, { minOrder: null }), 0);
});
