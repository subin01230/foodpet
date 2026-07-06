import React from "react";
import { T, YG, won } from "./yogiyoStyles.js";

/* ============================================================================
   YogiyoShopDetail — 실앱 가게 상세 (실캡처 3~4번 화면 기준):
   히어로 → 원형 로고 → 가게명 → 리뷰/정보 pill → 배달·포장 탭 →
   배달정보 카드 → 쿠폰 배너 → 펫 추천 버튼 → 메뉴 리스트 → sticky 주문 CTA.
   공공데이터 실가게는 평점·배달정보 미표기(날조 금지) + 예시 메뉴 캡션.
============================================================================ */

export default function YogiyoShopDetail({
  shop, fav, onToggleFav, onBack, onMenuTap, onPetReco,
  recoMenuName = null, cartInfo = null, onCheckout,
}) {
  if (!shop) return null;
  const pub = Boolean(shop.public);

  return (
    <div style={{ ...YG.screen, paddingBottom: 170 }}>
      {/* 히어로 */}
      <div style={D.hero(shop.tint)}>
        <button style={{ ...D.circleBtn, left: 12 }} onClick={onBack} aria-label="뒤로">‹</button>
        <button
          style={{ ...D.circleBtn, right: 12, color: fav ? T.primary : T.heading }}
          onClick={() => onToggleFav(shop.id)}
          aria-label={fav ? "찜 해제" : "찜"}
        >
          {fav ? "♥" : "♡"}
        </button>
        <span style={D.heroEmoji}>{shop.thumb}</span>
      </div>

      {/* 로고 + 이름 + pill */}
      <div style={{ textAlign: "center", marginTop: -34 }}>
        <div style={D.logo(shop.tint)}>{shop.thumb}</div>
        <div style={D.name}>{shop.name}</div>
        <div style={D.pillRow}>
          {pub ? (
            <span style={{ ...D.pill, ...YG.pubBadge, fontSize: 12.5 }}>공공데이터 실가게 · 평점 없음</span>
          ) : (
            <span style={D.pill}><span style={YG.star}>⭐</span> 리뷰 <b>{shop.rating}</b> ({won(shop.reviews)}) ›</span>
          )}
          <span style={D.pill}>가게·영양성분 ›</span>
        </div>
        <div style={D.certLine}>
          {pub
            ? `📂 광주 북구 인허가 공공데이터${shop.since ? ` · ${shop.since}년 개업` : ""} · ${shop.area}`
            : "🌿 영양성분 식약처 식품영양성분DB 기준 표기"}
        </div>
      </div>

      {/* 배달/포장 탭 */}
      <div style={{ ...YG.topTabs, marginTop: 14 }}>
        <button style={YG.topTab(true)}>배달 {pub ? "" : `${shop.eta}분`}</button>
        <button style={{ ...YG.topTab(false), cursor: "default" }}>포장 바로 가능</button>
      </div>

      {/* 배달정보 카드 */}
      <div style={{ padding: "14px 16px 0" }}>
        <div style={{ ...YG.card, boxShadow: "none", border: `1px solid ${T.divider}` }}>
          {pub ? (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>배달정보 없음 <span style={YG.grayBadge}>공공데이터</span></div>
              <div style={{ marginTop: 6, fontSize: 13, color: T.body, lineHeight: 1.6 }}>
                실존 가게라 배달비·최소주문을 만들어 붙이지 않았어요.<br />시연 주문에서는 배달비 0원으로 계산돼요.
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{shop.eta}분 가게배달 <span style={YG.grayBadge}>자세히</span></div>
              <div style={{ marginTop: 6, fontSize: 13.5, color: T.textStrong }}>
                배달비 <b>{shop.fee === 0 ? "무료" : `${won(shop.fee)}원`}</b>
                <span style={{ color: T.primary, fontWeight: 700 }}> · 요기패스는 무료 ›</span>
              </div>
              <div style={{ marginTop: 3, fontSize: 13.5, color: T.textStrong }}>최소주문 <b>{won(shop.minOrder)}원</b></div>
            </>
          )}
        </div>

        {!pub && (
          <div style={D.coupon}>
            <span>🏷️ 최대 3,000원 쿠폰</span>
            <span style={D.couponBtn}>쿠폰확인 ›</span>
          </div>
        )}

        {/* 펫 추천 — 요기요 톤을 해치지 않는 보조 버튼 */}
        <button style={{ ...YG.outlineBtn, width: "100%", marginTop: 10 }} onClick={() => onPetReco(shop)}>
          🐾 펫에게 이 가게 메뉴 추천받기
        </button>
      </div>

      {/* 메뉴 리스트 */}
      <div style={YG.sectionTitle}>대표메뉴</div>
      <div style={{ padding: "0 16px" }}>
        {shop.menu.map((m, i) => {
          const reco = recoMenuName && m.name === recoMenuName;
          return (
            <div
              key={i}
              style={{ ...D.menuRow, ...(reco ? D.menuRowOn : {}) }}
              onClick={() => onMenuTap(m)}
              role="button"
              tabIndex={0}
              aria-label={`${m.name} 옵션 선택`}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onMenuTap(m); } }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={D.menuName}>{m.name}</span>
                  {reco && <span style={YG.petBadge}>🐾 펫 추천</span>}
                </div>
                <div style={D.menuPrice}>{won(m.price)}원</div>
                <div style={YG.dim}>
                  {m.kcal}kcal · 단백질 {m.protein}g{m.sample ? " · 시연용 예시 메뉴" : ""}
                </div>
              </div>
              <div style={{ position: "relative" }}>
                <div style={YG.tile(shop.tint, 76)}>{shop.thumb}</div>
                <span style={D.plus}>＋</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* sticky 주문 CTA — 이 가게 장바구니가 있을 때 */}
      {cartInfo && cartInfo.count > 0 && (
        <div style={{ ...YG.ctaBar, animation: "ygSlideUp 0.25s cubic-bezier(0,0,0.2,1)" }}>
          {cartInfo.gap > 0 && <div style={YG.ctaNote}>{won(cartInfo.gap)}원 더 담으면 주문할 수 있어요</div>}
          <button style={{ ...YG.ctaBtn, ...(cartInfo.gap > 0 ? D.ctaDisabled : {}) }} onClick={cartInfo.gap > 0 ? undefined : onCheckout}>
            {won(cartInfo.total)}원 배달 주문하기 <span style={D.ctaCount}>{cartInfo.count}</span>
          </button>
        </div>
      )}
    </div>
  );
}

const D = {
  hero: (tint) => ({ position: "relative", height: 150, background: `linear-gradient(180deg, ${tint || "#FFE8D6"}, #ffffff)`, display: "flex", alignItems: "center", justifyContent: "center" }),
  heroEmoji: { fontSize: 64, filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.12))" },
  circleBtn: { position: "absolute", top: 14, width: 38, height: 38, borderRadius: "50%", border: "none", background: "rgba(255,255,255,0.92)", boxShadow: T.shadow, fontSize: 18, cursor: "pointer", fontFamily: "inherit" },
  logo: (tint) => ({ width: 64, height: 64, margin: "0 auto", borderRadius: "50%", background: tint || T.surface, border: "3px solid #fff", boxShadow: T.shadow, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }),
  name: { marginTop: 8, fontSize: 21, fontWeight: 800, color: T.heading },
  pillRow: { display: "flex", gap: 8, justifyContent: "center", marginTop: 10, flexWrap: "wrap" },
  pill: { display: "inline-flex", alignItems: "center", gap: 4, border: `1px solid ${T.divider}`, borderRadius: 999, padding: "8px 14px", fontSize: 13, color: T.textStrong, background: T.canvas },
  certLine: { marginTop: 10, fontSize: 11.5, color: "#8a6d1a", background: "#FEF9E7", display: "inline-block", padding: "5px 12px", borderRadius: 999 },

  coupon: { marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 12, padding: "12px 14px", fontSize: 13.5, fontWeight: 700, color: T.heading },
  couponBtn: { fontSize: 12.5, fontWeight: 700, color: "#2563eb", background: "#fff", border: "1px solid #BFDBFE", borderRadius: 999, padding: "6px 12px" },

  menuRow: { display: "flex", gap: 12, alignItems: "center", padding: "14px 0", borderBottom: `1px solid ${T.divider}`, cursor: "pointer" },
  menuRowOn: { background: "rgba(250,0,80,0.03)", margin: "0 -12px", padding: "14px 12px", borderRadius: 12 },
  menuName: { fontSize: 15, fontWeight: 600, color: T.textStrong },
  menuPrice: { fontSize: 15.5, fontWeight: 800, color: T.heading, margin: "3px 0" },
  plus: { position: "absolute", right: 6, bottom: 6, width: 26, height: 26, borderRadius: 8, background: "rgba(255,255,255,0.95)", boxShadow: T.shadow, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, color: T.heading },
  ctaDisabled: { background: T.surface, color: T.tertiary, cursor: "default" },
  ctaCount: { display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 20, height: 20, borderRadius: 10, background: "rgba(255,255,255,0.28)", fontSize: 12, fontWeight: 800, marginLeft: 6, padding: "0 6px" },
};
