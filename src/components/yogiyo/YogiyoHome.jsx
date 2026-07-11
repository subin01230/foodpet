import React from "react";
import { T, YG } from "./yogiyoStyles.js";
import RecommendationCardList from "../../features/recommendationCards/RecommendationCardList.jsx";

/* ============================================================================
   YogiyoHome — 실앱 홈 구성: 핑크 히어로(주소 pill) → 검색 → 혜택 칩 →
   카테고리 그리드 → 장보기·쇼핑 → 타임딜 배너. (실캡처 1번 화면 기준)
   사진 대신 음식 이모지 타일이 식욕 포인트를 담당한다(시연).
============================================================================ */

const CATS = [
  { i: "🍽️", n: "전체" }, { i: "🍚", n: "한식" }, { i: "🍢", n: "분식" }, { i: "🍜", n: "중식" },
  { i: "🍗", n: "치킨" }, { i: "🍔", n: "버거" }, { i: "🍕", n: "피자" }, { i: "🍥", n: "일식" },
  { i: "🥗", n: "건강식" },
];

const BENEFITS = [
  { tag: "최대 13% 적립", label: "요기더적립", icon: "🅿️" },
  { tag: "5% 할인", label: "포장", icon: "🥡" },
  { tag: "현장결제", label: "고유가지원금", icon: "💳" },
];

const MARTS = [
  { icon: "🛒", label: "장보기·쇼핑", tint: "#DBEAFE" },
  { icon: "🎟️", label: "장보기쿠폰팩", tint: "#FEE2E2" },
  { icon: "🏪", label: "CU", tint: "#EDE9FE" },
  { icon: "🏪", label: "GS25", tint: "#DBEAFE" },
  { icon: "🏪", label: "세븐일레븐", tint: "#DCFCE7" },
];

export default function YogiyoHome({ onCategory, onSearch, recommendationState, onRecommend, onOpenRecommendation, hasAllergies }) {
  return (
    <div style={{ ...YG.screen, background: T.surface }}>
      {/* 핑크 히어로 */}
      <div style={H.hero}>
        <div style={{ ...YG.statusbar, color: "#fff" }}>
          <span style={{ fontWeight: 700 }}>13:00</span>
          <span style={{ fontSize: 12 }}>•••• LTE 🔋</span>
        </div>
        <div style={H.heroRow}>
          <button style={YG.addrPill}>제봉로 92 <span style={{ fontSize: 11 }}>▾</span></button>
          <button style={H.menuBtn}>≡</button>
        </div>
        <div style={H.heroCopy}>
          <div style={H.heroTitle}>주문할수록 자라는<br />내 푸드펫 🐾</div>
          <div style={H.heroSub}>오늘의 끼니, 펫이 골라드려요 &gt;</div>
        </div>
      </div>

      {/* 흰 시트: 검색 + 혜택 칩 */}
      <div style={H.sheetTop}>
        <button style={H.search} onClick={onSearch}>
          <span style={{ color: T.tertiary }}>🔍</span>
          <span style={{ color: T.tertiary, fontSize: 15 }}>광주 맛집·메뉴 검색</span>
        </button>
        <div style={H.benefitRow}>
          {BENEFITS.map((b) => (
            <div key={b.label} style={H.benefit}>
              <span style={H.benefitTag}>{b.tag}</span>
              <span style={{ fontSize: 17 }}>{b.icon}</span>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: T.heading }}>{b.label}</span>
            </div>
          ))}
        </div>
      </div>

      <RecommendationCardList state={recommendationState} onRequest={onRecommend} onOpen={onOpenRecommendation} hasAllergies={hasAllergies} />

      {/* 카테고리 그리드 */}
      <div style={H.section}>
        <div style={H.catGrid}>
          {CATS.map((c) => (
            <button key={c.n} style={H.cat} onClick={() => onCategory(c.n)}>
              <div style={H.catIcon}>{c.i}</div>
              <div style={H.catName}>{c.n}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 장보기·쇼핑 (정적 시연) */}
      <div style={H.section}>
        <div style={H.martRow}>
          {MARTS.map((m) => (
            <div key={m.label} style={H.mart}>
              <div style={{ ...H.martIcon, background: m.tint }}>{m.icon}</div>
              <div style={H.martLabel}>{m.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 타임딜 배너 */}
      <div style={{ padding: "0 16px 16px" }}>
        <button style={H.deal} onClick={() => onCategory("전체")}>
          <span style={H.dealFire}>🔥</span>
          <span style={{ flex: 1, textAlign: "left" }}>
            <b style={{ color: T.primary }}>최대 1만원 할인</b>, 지금 단 15분
          </span>
          <span style={H.dealTime}>14:50</span>
          <span style={{ color: T.secondary }}>›</span>
        </button>
      </div>
    </div>
  );
}

const H = {
  hero: { background: "linear-gradient(160deg, #FF5A7E 0%, #FA0050 70%)", paddingBottom: 26 },
  heroRow: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 16px 0" },
  menuBtn: { width: 40, height: 40, borderRadius: "50%", border: "none", background: "#111", color: "#fff", fontSize: 18, cursor: "pointer" },
  heroCopy: { padding: "18px 20px 6px", color: "#fff" },
  heroTitle: { fontSize: 24, fontWeight: 800, lineHeight: 1.3 },
  heroSub: { marginTop: 8, fontSize: 13.5, fontWeight: 600, opacity: 0.92 },

  sheetTop: { background: T.canvas, borderRadius: "18px 18px 0 0", marginTop: -14, padding: "16px 16px 6px" },
  search: { display: "flex", alignItems: "center", gap: 8, width: "100%", background: T.canvas, border: `1px solid ${T.divider}`, boxShadow: "0 6px 18px rgba(0,0,0,0.07)", borderRadius: 999, padding: "13px 16px", cursor: "pointer", fontFamily: "inherit" },
  benefitRow: { display: "flex", gap: 8, padding: "14px 0 10px", overflowX: "auto", scrollbarWidth: "none" },
  benefit: { display: "flex", alignItems: "center", gap: 6, background: T.canvas, border: `1px solid ${T.divider}`, borderRadius: 999, padding: "8px 12px", position: "relative", whiteSpace: "nowrap", boxShadow: T.shadow },
  benefitTag: { fontSize: 10, fontWeight: 800, color: T.primary },

  section: { background: T.canvas, marginTop: 8, padding: "14px 16px" },
  catGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 },
  cat: { border: "none", background: "transparent", cursor: "pointer", textAlign: "center", padding: 4, fontFamily: "inherit" },
  catIcon: { width: 56, height: 56, margin: "0 auto", borderRadius: 16, background: T.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 27 },
  catName: { marginTop: 6, fontSize: 12.5, fontWeight: 600, color: T.textStrong },

  martRow: { display: "flex", justifyContent: "space-between", gap: 6 },
  mart: { textAlign: "center", flex: 1 },
  martIcon: { width: 46, height: 46, margin: "0 auto", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 },
  martLabel: { marginTop: 5, fontSize: 10.5, color: T.body, fontWeight: 600 },

  deal: { display: "flex", alignItems: "center", gap: 10, width: "100%", background: T.canvas, border: `1px solid ${T.divider}`, borderRadius: 16, padding: "13px 14px", fontSize: 13.5, fontWeight: 600, color: T.heading, cursor: "pointer", boxShadow: T.shadow, fontFamily: "inherit" },
  dealFire: { width: 34, height: 34, borderRadius: "50%", background: "#FFF1F2", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 },
  dealTime: { fontSize: 15, fontWeight: 800, color: T.primary, letterSpacing: 1 },
};
