import React, { useEffect, useRef, useState } from "react";
import { ALL_SHOPS } from "../data/shopCatalog.js";
import { T, YG, YG_KEYFRAMES, won } from "./yogiyo/yogiyoStyles.js";
import { addToCart, setQty as setCartQty, cartCount, cartSummary, minOrderGap, optionPrice } from "./yogiyo/cartUtils.js";
import YogiyoHome from "./yogiyo/YogiyoHome.jsx";
import YogiyoShopList from "./yogiyo/YogiyoShopList.jsx";
import YogiyoShopDetail from "./yogiyo/YogiyoShopDetail.jsx";
import YogiyoMenuOption from "./yogiyo/YogiyoMenuOption.jsx";
import YogiyoCheckout from "./yogiyo/YogiyoCheckout.jsx";
import YogiyoOrders from "./yogiyo/YogiyoOrders.jsx";
import YogiyoFavorites from "./yogiyo/YogiyoFavorites.jsx";
import YogiyoMyPage from "./yogiyo/YogiyoMyPage.jsx";
import YogiyoBenefits from "./yogiyo/YogiyoBenefits.jsx";
import DeliveryWaitingCard from "../features/deliveryChat/DeliveryWaitingCard.jsx";

/* ============================================================================
   YogiyoScreen — 요기요 앱 라우터 (실캡처 12장 기준 전면 재작업)
   ----------------------------------------------------------------------------
   화면 상태: 하단 탭(홈/할인·혜택/주문내역/찜/마이) × 홈 내부(홈→리스트→
   상세→메뉴옵션→주문하기). 장바구니는 한 가게 원칙(실앱 동일).
   펫 연동: 가게 상세의 "펫 추천" → recommendInShop, 담기 → 펫 말풍선 반응,
   결제 → orderItems(펫 XP·영양 기록) → 주문내역 반영.
============================================================================ */

const NAV = [
  { key: "home", i: "⌂", n: "홈" },
  { key: "benefits", i: "％", n: "할인/혜택" },
  { key: "orders", i: "▤", n: "주문내역" },
  { key: "favs", i: "♡", n: "찜" },
  { key: "my", i: "◉", n: "마이요기요" },
];

const FAVS_KEY = "foodpet_favs_v1";
const loadFavs = () => {
  try { return new Set(JSON.parse(localStorage.getItem(FAVS_KEY) || "[]")); } catch { return new Set(); }
};

export default function YogiyoScreen({ pet }) {
  const [tab, setTab] = useState("home");
  const [listCat, setListCat] = useState(null);   // null=홈 메인, 값=가게 리스트
  const [shop, setShop] = useState(null);          // 가게 상세
  const [menu, setMenu] = useState(null);          // 메뉴 옵션 시트
  const [checkout, setCheckout] = useState(false); // 주문하기
  const [cart, setCart] = useState([]);
  const [favIds, setFavIds] = useState(loadFavs);
  const [snack, setSnack] = useState(null);
  const [popCart, setPopCart] = useState(false);
  const snackTimer = useRef(null);
  useEffect(() => () => clearTimeout(snackTimer.current), []);

  const say = (msg) => {
    setSnack(msg);
    clearTimeout(snackTimer.current);
    snackTimer.current = setTimeout(() => setSnack(null), 2600);
  };

  // 펫 추천/룰렛 강조 (기존 흐름 유지)
  const highlightIds = new Set(
    pet.roulettePool ? pet.roulettePool.pool.map((f) => f.shopId)
      : pet.shopReco ? [pet.shopReco.shopId] : []
  );
  const recoShopId = pet.shopReco?.shopId ?? null;
  const recoMenu = pet.shopReco?.menuName ?? null;
  // 추천 도착 전 낙관 피드백(P1-4) 유지
  const recoToast = recoShopId
    ? (recoMenu ? `🐾 펫 추천: ${recoMenu}` : "🐾 펫이 메뉴 확인 중…")
    : null;

  const cartShop = cart.length ? ALL_SHOPS.find((s) => s.id === cart[0].food.shopId) : null;
  const shopsById = new Map(ALL_SHOPS.map((s) => [s.id, s]));

  const toggleFav = (id) => {
    setFavIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); say("찜을 해제했어요"); }
      else { next.add(id); say("찜했어요 ♥"); }
      try { localStorage.setItem(FAVS_KEY, JSON.stringify([...next])); } catch { /* noop */ }
      return next;
    });
  };

  /* 담기 — 메뉴에 가게 메타를 실어 카트로 (엔진 스키마와 동일 shopId/shop/area) */
  const handleAdd = (m, qty, options) => {
    const foodLike = { ...m, id: m.id ?? `${shop.id}:${m.name}`, shopId: shop.id, shop: shop.name, area: shop.area };
    const r = addToCart(cart, foodLike, qty, options);
    setCart(r.cart);
    setMenu(null);
    say(r.replaced ? "다른 가게 메뉴가 있어 장바구니를 비우고 담았어요" : "장바구니에 담았어요");
    setPopCart(true); setTimeout(() => setPopCart(false), 300);
    pet.setBubble({ text: `${m.name}${qty > 1 ? ` ${qty}개` : ""}? 든든하겠다! 🐾` });
  };

  /* 결제(시연) — 펫 성장 기록 → 주문내역 탭으로 */
  const handlePay = () => {
    const items = cart.map((it) => ({ food: it.food, qty: it.qty, optionPrice: optionPrice(it.options) }));
    const r = pet.orderItems(items);
    if (!r) return;
    pet.delivery.startOrder(r.orderId, cartShop?.eta ?? 30);
    setCart([]);
    setCheckout(false);
    setShop(null);
    setListCat(null);
    setTab("orders");
    say(`주문이 기록됐어요 · 펫 XP +${won(r.total)}P`);
    pet.setBubble({ text: `잘 먹겠습니다! ${won(r.kcal)}kcal 만큼 자랄게 🌱` });
  };

  const openList = (cat) => { setTab("home"); setListCat(cat); };
  const openShop = (s) => { setTab("home"); setListCat(listCat ?? s.cat ?? "전체"); setShop(s); };

  // 상세 CTA 정보(이 가게 카트일 때만)
  const detailCart = shop && cartShop && cartShop.id === shop.id
    ? { ...cartSummary(cart, shop), gap: minOrderGap(cart, shop) }
    : null;

  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: T.font }}>
      <style>{YG_KEYFRAMES}</style>

      {/* ── 본문 화면 ───────────────────────────────────────────── */}
      {tab === "home" && !listCat && <YogiyoHome
        onCategory={openList}
        onSearch={() => openList("전체")}
        recommendationState={pet.recommendationCards}
        onRecommend={pet.requestRecommendationCards}
        hasAllergies={pet.allergies.length > 0}
        onOpenRecommendation={(card) => {
          const targetShop = ALL_SHOPS.find((candidate) => String(candidate.id) === card.shopId);
          if (!targetShop) return;
          const targetMenu = targetShop.menu?.find((candidate) => candidate.name === card.menuName) || null;
          setTab("home"); setListCat(targetShop.cat ?? "전체"); setShop(targetShop); setMenu(targetMenu);
        }}
      />}
      {tab === "home" && listCat && !shop && (
        <YogiyoShopList
          shops={ALL_SHOPS}
          cat={listCat}
          onCat={setListCat}
          onBack={() => setListCat(null)}
          onShopTap={openShop}
          highlightIds={highlightIds}
          recoShopId={recoShopId}
          recoToast={recoToast}
        />
      )}
      {tab === "home" && shop && !checkout && (
        <YogiyoShopDetail
          shop={shop}
          fav={favIds.has(shop.id)}
          onToggleFav={toggleFav}
          onBack={() => setShop(null)}
          onMenuTap={setMenu}
          onPetReco={(s) => pet.recommendInShop(s)}
          recoMenuName={recoShopId === shop.id ? recoMenu : null}
          cartInfo={detailCart}
          onCheckout={() => setCheckout(true)}
        />
      )}
      {tab === "home" && checkout && (
        <YogiyoCheckout
          cart={cart}
          shop={cartShop}
          onBack={() => setCheckout(false)}
          onSetQty={(key, q) => setCart((c) => setCartQty(c, key, q))}
          onAddMore={() => setCheckout(false)}
          onPay={handlePay}
        />
      )}
      {tab === "benefits" && <YogiyoBenefits shops={ALL_SHOPS} onOpenShop={openShop} />}
      {tab === "orders" && (
        <YogiyoOrders
          orders={pet.orders}
          stats={pet.stats}
          shopsById={shopsById}
          onReorder={(o) => {
            const r = pet.orderItems([{ food: o, qty: 1 }]);
            if (r) { pet.delivery.startOrder(r.orderId, shopsById.get(o.shopId)?.eta ?? 30); say("같은 메뉴로 다시 주문했어요"); pet.setBubble({ text: `${o.name} 또 먹는 거야? 좋았어! 🐾` }); }
          }}
        />
      )}
      {tab === "favs" && (
        <YogiyoFavorites
          shops={ALL_SHOPS}
          favIds={favIds}
          onOpenShop={openShop}
          onToggleFav={toggleFav}
          onBrowse={() => openList("전체")}
        />
      )}
      {tab === "my" && (
        <YogiyoMyPage
          stats={pet.stats}
          rewardsCount={pet.rewards?.length ?? 0}
          ordersCount={pet.orders.length}
          onGoFavs={() => setTab("favs")}
        />
      )}

      {/* ── 메뉴 옵션 시트 ─────────────────────────────────────── */}
      {menu && <YogiyoMenuOption shop={shop} menu={menu} onClose={() => setMenu(null)} onAdd={handleAdd} />}

      {/* ── 장바구니 FAB ───────────────────────────────────────── */}
      {cart.length > 0 && !checkout && (
        <button
          style={{ ...YG.cartFab, animation: popCart ? "ygPop 0.3s cubic-bezier(0.34,1.4,0.64,1)" : "none" }}
          onClick={() => { setTab("home"); if (!shop && cartShop) { setListCat(cartShop.cat ?? "전체"); setShop(cartShop); } setCheckout(true); }}
          aria-label={`장바구니 ${cartCount(cart)}개 — 주문하기`}
        >
          🛒
          <span style={YG.cartCount}>{cartCount(cart)}</span>
        </button>
      )}

      {/* ── 스낵바 ─────────────────────────────────────────────── */}
      {snack && <div style={YG.snackbar}>{snack}</div>}
      <DeliveryWaitingCard pet={pet} />

      {/* ── 하단 네비 ──────────────────────────────────────────── */}
      <div style={YG.nav}>
        {NAV.map((item) => (
          <button
            key={item.key}
            style={YG.navItem(tab === item.key)}
            onClick={() => { setTab(item.key); if (item.key === "home") { /* 홈 탭 재탭 = 홈 메인 */ if (tab === "home") { setShop(null); setCheckout(false); setListCat(null); } } }}
          >
            <div style={{ fontSize: 19 }}>{item.i}</div>
            <div>{item.n}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
