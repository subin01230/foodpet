/* ============================================================================
   cartUtils — 장바구니 순수 로직 (한 가게 원칙 = 실앱과 동일)
   ----------------------------------------------------------------------------
   항목: { key, food, qty, options: [{name, price}] }
   공공데이터 실가게는 배달비 정보가 없음(null) — 날조 금지 원칙에 따라
   시연 결제에서는 0원으로 처리하되 UI 가 "정보 없음(시연 0원)"을 명시한다.
============================================================================ */

export const itemKey = (food, options = []) =>
  `${food.id}|${options.map((o) => o.name).join(",")}`;

export const optionPrice = (options = []) => options.reduce((s, o) => s + (o.price || 0), 0);

export const unitPrice = (item) => (item.food.price ?? 0) + optionPrice(item.options);

/* 담기 — 같은 메뉴+같은 옵션이면 수량 합침. 다른 가게 메뉴면 교체(실앱: 한 가게만) */
export function addToCart(cart, food, qty = 1, options = []) {
  const sameShop = !cart.length || cart[0].food.shopId === food.shopId;
  const base = sameShop ? cart : [];
  const key = itemKey(food, options);
  const found = base.find((it) => it.key === key);
  const next = found
    ? base.map((it) => (it.key === key ? { ...it, qty: it.qty + qty } : it))
    : [...base, { key, food, qty, options }];
  return { cart: next, replaced: !sameShop };
}

export function setQty(cart, key, qty) {
  if (qty <= 0) return cart.filter((it) => it.key !== key);
  return cart.map((it) => (it.key === key ? { ...it, qty } : it));
}

export const cartCount = (cart) => cart.reduce((s, it) => s + it.qty, 0);

export const itemsTotal = (cart) => cart.reduce((s, it) => s + unitPrice(it) * it.qty, 0);

/* 배달비 — 가상 가게는 fee 그대로, 공공데이터 실가게(fee=null)는 시연 0원 + 표기 플래그 */
export function deliveryFeeOf(shop) {
  if (!shop) return { fee: 0, unknown: false };
  if (shop.fee == null) return { fee: 0, unknown: true };
  return { fee: shop.fee, unknown: false };
}

export function cartSummary(cart, shop) {
  const goods = itemsTotal(cart);
  const d = deliveryFeeOf(shop);
  return { goods, fee: d.fee, feeUnknown: d.unknown, total: goods + d.fee, count: cartCount(cart) };
}

/* 최소주문 미달 안내 (minOrder null = 정보 없음 → 제한 없음으로 처리) */
export function minOrderGap(cart, shop) {
  if (!shop || shop.minOrder == null) return 0;
  return Math.max(0, shop.minOrder - itemsTotal(cart));
}
