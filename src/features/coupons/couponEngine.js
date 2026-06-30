/* ============================================================================
   레벨업 보상 쿠폰 — 가중 랜덤 발행 (순수 로직 + RNG 주입)
   ----------------------------------------------------------------------------
   - 두 종류: 정액(원) 1,000~5,000 / 정률(%) 5~10.
   - "확률은 금액 대비 차등": 같은 종류 안에서 혜택이 클수록(=값이 클수록) 더 희박.
   - 정액/정률 두 종류는 각각 0.5 비중으로 정규화해 종류 편향을 없앤다.
   - rng(0~1) 주입 가능 → 테스트 결정성 확보. 앱에서는 Math.random 기본.
============================================================================ */

export const AMOUNT_TIERS = [1000, 2000, 3000, 4000, 5000]; // 원
export const PERCENT_TIERS = [5, 6, 7, 8, 9, 10]; // %

// 값이 클수록 가중치↓ (선형 역가중)
const amountWeight = (won) => (6000 - won) / 1000; // 1000→5 ... 5000→1
const percentWeight = (pct) => 11 - pct; // 5→6 ... 10→1

// 발행 후보 풀 — { type, value, label, weight }. weight 합 = 1.
export function couponPool() {
  const aSum = AMOUNT_TIERS.reduce((s, v) => s + amountWeight(v), 0);
  const pSum = PERCENT_TIERS.reduce((s, v) => s + percentWeight(v), 0);
  const pool = [];
  for (const v of AMOUNT_TIERS)
    pool.push({ type: "amount", value: v, label: `${v.toLocaleString("ko-KR")}원 할인`, weight: (0.5 * amountWeight(v)) / aSum });
  for (const v of PERCENT_TIERS)
    pool.push({ type: "percent", value: v, label: `${v}% 할인`, weight: (0.5 * percentWeight(v)) / pSum });
  return pool;
}

// 가중 랜덤으로 쿠폰 한 장 뽑기. 반환: { type, value, label }
export function rollCoupon(rng = Math.random) {
  const pool = couponPool();
  let r = rng();
  for (const c of pool) {
    r -= c.weight;
    if (r <= 0) return { type: c.type, value: c.value, label: c.label };
  }
  const last = pool[pool.length - 1]; // 부동소수 잔차 안전망
  return { type: last.type, value: last.value, label: last.label };
}

// 쿠폰 → 주문 금액 기준 실제 할인액(원). 표시·검증용.
//   정액: 주문액을 넘지 않도록 상한 / 정률: 비율 적용 후 반올림.
export function couponDiscount(coupon, orderAmount = 0) {
  if (!coupon) return 0;
  if (coupon.type === "amount") return Math.min(coupon.value, orderAmount);
  if (coupon.type === "percent") return Math.round((orderAmount * coupon.value) / 100);
  return 0;
}
