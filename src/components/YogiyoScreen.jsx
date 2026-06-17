import React from "react";

/* ============================================================================
   YogiyoScreen — 요기요 홈 화면 "더미 배경" (정적 목업)
   ----------------------------------------------------------------------------
   펫이 그 위에서 로밍하는 모습을 보여주기 위한 가짜 배경입니다.
   실제 요기요 화면/이미지 자산은 없으므로 레이아웃·색·이모지로 근사하게 재현.
   (이 자리에 추후 실제 앱 화면을 끼우면 됩니다.)
============================================================================ */
const CATS = [
  { i: "🍽️", n: "전체" }, { i: "🍗", n: "치킨" }, { i: "🍔", n: "버거" }, { i: "🍕", n: "피자/양식" },
  { i: "🐔", n: "BHC치킨" }, { i: "🍜", n: "중국집" }, { i: "🍚", n: "한식" }, { i: "☕", n: "카페/디저트" },
];
const SHOPS = [
  { i: "🧺", n: "장보기·쇼핑", c: "#3B82F6" }, { i: "🎟️", n: "장보기쿠폰팩", c: "#EF4444" },
  { i: "🏪", n: "GS25", c: "#1D4ED8" }, { i: "🟣", n: "CU", c: "#7C3AED" }, { i: "7️⃣", n: "세븐일레븐", c: "#059669" },
];

export default function YogiyoScreen() {
  return (
    <div style={Y.scroll}>
      {/* 상태바 */}
      <div style={Y.statusbar}>
        <span style={{ fontWeight: 700 }}>23:07</span>
        <span style={{ fontSize: 12 }}>•••• LTE 🔋</span>
      </div>

      {/* 보라 헤더 */}
      <div style={Y.header}>
        <div style={Y.headRow}>
          <div style={Y.addr}>제봉로 92 ▾</div>
          <div style={Y.menuBtn}>≡</div>
        </div>
        <div style={Y.bannerRow}>
          <div>
            <div style={Y.bannerTitle}>한 번만 주문해도<br />1,000 포인트 더 적립</div>
            <div style={Y.bannerSub}>지금 주문하러 가기 ›</div>
          </div>
          <div style={Y.coupon}>+Point<br /><b style={{ fontSize: 22 }}>1,000</b></div>
        </div>
      </div>

      {/* 흰 시트 */}
      <div style={Y.sheet}>
        {/* 검색바 */}
        <div style={Y.search}><span style={{ color: "#FF5A5F", fontWeight: 800, marginRight: 8 }}>3</span>닭똥집<span style={{ marginLeft: "auto" }}>🔍</span></div>

        {/* 혜택 칩 */}
        <div style={Y.benefits}>
          <div style={Y.benefit}><span style={Y.tagP}>5% 추가적립</span><div style={Y.benefitMain}>🅿️ 요기더적립</div></div>
          <div style={Y.benefit}><span style={Y.tagP}>5% 할인</span><div style={Y.benefitMain}>🥡 포장</div></div>
          <div style={Y.benefit}><div style={Y.benefitMain}>💵 고유가지원금</div></div>
        </div>

        {/* 카테고리 그리드 */}
        <div style={Y.catWrap}>
          <div style={Y.megaCard}>이번 주 한정!<br /><b style={{ fontSize: 18 }}>메가적립<br />페스타</b><div style={{ fontSize: 24, marginTop: 6 }}>⚽🎆</div></div>
          <div style={Y.catGrid}>
            {CATS.map((c) => (
              <div key={c.n} style={Y.cat}>
                <div style={Y.catIcon}>{c.i}</div>
                <div style={Y.catName}>{c.n}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 편의점/쇼핑 */}
        <div style={Y.shopRow}>
          {SHOPS.map((s) => (
            <div key={s.n} style={Y.shop}>
              <div style={{ ...Y.shopIcon, background: s.c + "22", color: s.c }}>{s.i}</div>
              <div style={Y.shopName}>{s.n}</div>
            </div>
          ))}
        </div>

        {/* 타임특가 바 */}
        <div style={Y.promo}>
          <span>🔥 최대 <b style={{ color: "#FF5A5F" }}>1만원</b> 할인, 지금 단 15분</span>
          <b style={{ color: "#FF5A5F", fontSize: 18, marginLeft: "auto" }}>14:55 ›</b>
        </div>
        <div style={{ height: 80 }} />
      </div>
    </div>
  );
}

const Y = {
  scroll: { position: "absolute", inset: 0, overflowY: "auto", background: "#fff", WebkitOverflowScrolling: "touch" },
  statusbar: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 20px 4px", color: "#fff", background: "#6D28D9", fontSize: 14 },
  header: { background: "linear-gradient(160deg,#7C3AED,#5B21B6)", padding: "8px 18px 26px", color: "#fff" },
  headRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 },
  addr: { background: "rgba(0,0,0,0.35)", padding: "8px 16px", borderRadius: 22, fontWeight: 800, fontSize: 17 },
  menuBtn: { background: "rgba(0,0,0,0.35)", width: 40, height: 40, borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 },
  bannerRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  bannerTitle: { fontSize: 22, fontWeight: 800, lineHeight: 1.3 },
  bannerSub: { fontSize: 14, opacity: 0.9, marginTop: 8 },
  coupon: { background: "linear-gradient(135deg,#fff,#eee)", color: "#7C3AED", borderRadius: 12, padding: "10px 16px", fontWeight: 700, textAlign: "center", fontSize: 12, transform: "rotate(-4deg)" },

  sheet: { background: "#fff", borderRadius: "24px 24px 0 0", marginTop: -18, padding: "18px 16px 0", position: "relative" },
  search: { display: "flex", alignItems: "center", border: "1px solid #e2e8f0", borderRadius: 14, padding: "14px 16px", fontSize: 15, color: "#334155", boxShadow: "0 2px 8px rgba(0,0,0,0.04)", marginBottom: 16 },
  benefits: { display: "flex", gap: 8, marginBottom: 20, overflowX: "hidden" },
  benefit: { flex: 1, border: "1px solid #f1f5f9", borderRadius: 14, padding: "12px 10px", boxShadow: "0 2px 6px rgba(0,0,0,0.03)" },
  tagP: { fontSize: 10, fontWeight: 700, color: "#FF5A5F", background: "#FFF1F1", padding: "2px 6px", borderRadius: 6 },
  benefitMain: { fontSize: 14, fontWeight: 700, color: "#1e293b", marginTop: 8 },

  catWrap: { display: "flex", gap: 12, marginBottom: 22 },
  megaCard: { width: 110, flexShrink: 0, background: "linear-gradient(160deg,#5B21B6,#7C3AED)", color: "#fff", borderRadius: 14, padding: 12, fontSize: 12, fontWeight: 700, lineHeight: 1.4 },
  catGrid: { flex: 1, display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "14px 4px" },
  cat: { textAlign: "center" },
  catIcon: { fontSize: 34, lineHeight: 1 },
  catName: { fontSize: 12, color: "#334155", marginTop: 4, fontWeight: 600 },

  shopRow: { display: "flex", justifyContent: "space-between", padding: "16px 4px", borderTop: "1px solid #f1f5f9", marginBottom: 16 },
  shop: { textAlign: "center", width: 64 },
  shopIcon: { width: 48, height: 48, borderRadius: 24, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, margin: "0 auto 6px" },
  shopName: { fontSize: 11, color: "#475569", fontWeight: 600 },

  promo: { display: "flex", alignItems: "center", gap: 8, background: "#F8F5FF", border: "1px solid #ede9fe", borderRadius: 14, padding: "16px 16px", fontSize: 14, color: "#334155", fontWeight: 600 },
};
