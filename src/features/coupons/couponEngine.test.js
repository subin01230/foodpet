import { test } from "node:test";
import assert from "node:assert/strict";
import { couponPool, rollCoupon, couponDiscount, AMOUNT_TIERS, PERCENT_TIERS } from "./couponEngine.js";

test("couponPool 가중치 합은 1", () => {
  const sum = couponPool().reduce((s, c) => s + c.weight, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
});

test("couponPool 은 정액 5종 + 정률 6종을 담는다", () => {
  const pool = couponPool();
  assert.equal(pool.filter((c) => c.type === "amount").length, AMOUNT_TIERS.length);
  assert.equal(pool.filter((c) => c.type === "percent").length, PERCENT_TIERS.length);
});

test("같은 종류 안에서 혜택이 클수록 확률이 낮다 (금액 대비 차등)", () => {
  const pool = couponPool();
  const amt = pool.filter((c) => c.type === "amount"); // 1000→5000 오름차순
  for (let i = 1; i < amt.length; i++) assert.ok(amt[i].weight < amt[i - 1].weight);
  const pct = pool.filter((c) => c.type === "percent"); // 5→10 오름차순
  for (let i = 1; i < pct.length; i++) assert.ok(pct[i].weight < pct[i - 1].weight);
});

test("rollCoupon 은 어떤 난수에도 유효한 쿠폰을 반환", () => {
  for (const rng of [() => 0, () => 0.25, () => 0.5, () => 0.75, () => 0.999, () => 1]) {
    const c = rollCoupon(rng);
    assert.ok(["amount", "percent"].includes(c.type));
    assert.ok(c.value > 0 && typeof c.label === "string" && c.label.length > 0);
  }
});

test("rollCoupon(()=>0) 은 첫 칸(가장 흔한 1000원)을 뽑는다", () => {
  const c = rollCoupon(() => 0);
  assert.deepEqual({ type: c.type, value: c.value }, { type: "amount", value: 1000 });
});

test("couponDiscount: 정액은 주문금액 상한, 정률은 비율 적용", () => {
  assert.equal(couponDiscount({ type: "amount", value: 3000 }, 10000), 3000);
  assert.equal(couponDiscount({ type: "amount", value: 3000 }, 2000), 2000); // 주문액 < 할인액 → 상한
  assert.equal(couponDiscount({ type: "percent", value: 10 }, 10000), 1000);
  assert.equal(couponDiscount(null, 10000), 0);
});
