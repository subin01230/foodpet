/* ============================================================================
   yogiyoStyles — 요기요 디자인 토큰 + 공용 스타일 (DESIGN.md 기준)
   ----------------------------------------------------------------------------
   실캡처(2026-07-06, 12장) + DESIGN.md prose-derived 토큰을 데모에 이식.
   원칙: red #FA0050 은 CTA·active·할인 뱃지에만(배경 도배 금지),
   음식(이모지 타일)이 식욕 포인트, 숫자(평점·배달비·시간·최소주문)는 一급 정보.
============================================================================ */

export const T = {
  primary: "#FA0050",
  primaryDeep: "#E00048",
  primaryLight: "rgba(250,0,80,0.08)",
  canvas: "#FFFFFF",
  surface: "#F5F5F7",
  surfaceStrong: "#ECECEF",
  heading: "#1A1A1A",
  textStrong: "#333333",
  body: "#666666",
  secondary: "#999999",
  tertiary: "#BBBBBB",
  divider: "#ECECEF",
  rating: "#FFB300",
  success: "#21C17A",
  error: "#F5444C",
  font: `Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif`,
  shadow: "0px 2px 8px rgba(0,0,0,0.06)",
  shadowCard: "0px 2px 12px rgba(0,0,0,0.08)",
  shadowUp: "0px -2px 12px rgba(0,0,0,0.06)",
  shadowToast: "0px 4px 12px rgba(0,0,0,0.16)",
};

export const won = (n) => (n ?? 0).toLocaleString("ko-KR");

// 공용 컴포넌트 스타일
export const YG = {
  // 화면 공통
  screen: { position: "absolute", inset: 0, background: T.canvas, overflowY: "auto", fontFamily: T.font, color: T.heading, paddingBottom: 120 },
  statusbar: { display: "flex", justifyContent: "space-between", padding: "10px 18px 4px", fontSize: 12, color: T.heading },

  // 헤더류
  header: { display: "flex", alignItems: "center", gap: 8, padding: "10px 16px" },
  headerTitle: { flex: 1, textAlign: "center", fontSize: 17, fontWeight: 700 },
  iconBtn: { border: "none", background: "transparent", fontSize: 20, cursor: "pointer", color: T.heading, padding: 6, fontFamily: "inherit", lineHeight: 1 },
  addrPill: { display: "inline-flex", alignItems: "center", gap: 6, background: "#111", color: "#fff", borderRadius: 999, padding: "9px 16px", fontSize: 15, fontWeight: 700, border: "none", cursor: "pointer", fontFamily: "inherit" },

  // 버튼
  ctaBar: { position: "absolute", left: 0, right: 0, bottom: 64, padding: "10px 16px 12px", background: T.canvas, borderTop: `1px solid ${T.divider}`, boxShadow: T.shadowUp, zIndex: 12 },
  ctaBtn: { width: "100%", border: "none", background: T.primary, color: "#fff", fontSize: 16, fontWeight: 600, borderRadius: 12, padding: "15px 20px", cursor: "pointer", fontFamily: "inherit" },
  ctaNote: { textAlign: "center", fontSize: 12, color: T.primary, fontWeight: 700, marginBottom: 7 },
  outlineBtn: { border: `1px solid ${T.primary}`, background: T.canvas, color: T.primary, fontSize: 14, fontWeight: 600, borderRadius: 12, padding: "11px 16px", cursor: "pointer", fontFamily: "inherit" },
  neutralBtn: { border: "none", background: T.surface, color: T.textStrong, fontSize: 14, fontWeight: 600, borderRadius: 12, padding: "11px 16px", cursor: "pointer", fontFamily: "inherit" },

  // 카드
  card: { background: T.canvas, borderRadius: 16, boxShadow: T.shadow, padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 700, padding: "18px 16px 10px", color: T.heading },

  // 칩/뱃지
  chip: { display: "inline-flex", alignItems: "center", gap: 4, background: T.surface, color: T.body, borderRadius: 999, padding: "7px 14px", fontSize: 13, fontWeight: 500, border: "none", cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit" },
  chipOn: { background: T.primaryLight, color: T.primary, fontWeight: 700 },
  saleBadge: { background: T.primary, color: "#fff", borderRadius: 6, padding: "2px 6px", fontSize: 11, fontWeight: 700 },
  couponBadge: { background: "#fff", color: "#2563eb", border: "1px solid #bfdbfe", borderRadius: 6, padding: "2px 7px", fontSize: 11, fontWeight: 700 },
  grayBadge: { background: T.surface, color: T.body, borderRadius: 6, padding: "2px 7px", fontSize: 11, fontWeight: 700 },
  pubBadge: { background: "#E0F2FE", color: "#0369a1", borderRadius: 6, padding: "2px 7px", fontSize: 11, fontWeight: 800 },
  petBadge: { background: T.primary, color: "#fff", borderRadius: 999, padding: "3px 9px", fontSize: 10.5, fontWeight: 800 },

  // 탭
  topTabs: { display: "flex", gap: 18, padding: "0 16px", borderBottom: `1px solid ${T.divider}`, overflowX: "auto", scrollbarWidth: "none" },
  topTab: (on) => ({ padding: "11px 2px", fontSize: 15, fontWeight: on ? 700 : 600, color: on ? T.heading : T.secondary, borderBottom: on ? `2px solid ${T.heading}` : "2px solid transparent", cursor: "pointer", whiteSpace: "nowrap", background: "transparent", border: "none", borderBottomStyle: "solid", fontFamily: "inherit" }),

  // 하단 네비
  nav: { position: "absolute", left: 0, right: 0, bottom: 0, height: 64, background: T.canvas, borderTop: `1px solid ${T.divider}`, display: "flex", alignItems: "center", justifyContent: "space-around", zIndex: 14, paddingBottom: 4 },
  navItem: (on) => ({ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, color: on ? T.primary : T.tertiary, fontSize: 10.5, fontWeight: on ? 700 : 500, cursor: "pointer", background: "transparent", border: "none", fontFamily: "inherit" }),
  cartFab: { position: "absolute", right: 12, bottom: 76, width: 52, height: 52, borderRadius: "50%", background: T.primary, color: "#fff", border: "none", fontSize: 22, cursor: "pointer", boxShadow: "0 8px 20px rgba(250,0,80,0.35)", zIndex: 15 },
  cartCount: { position: "absolute", top: -4, right: -2, minWidth: 19, height: 19, borderRadius: 10, background: "#111", color: "#fff", fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 5px" },

  // 스낵바
  snackbar: { position: "absolute", left: "50%", bottom: 140, transform: "translateX(-50%)", background: T.heading, color: "#fff", fontSize: 14, fontWeight: 500, padding: "12px 16px", borderRadius: 12, boxShadow: T.shadowToast, zIndex: 30, whiteSpace: "nowrap", pointerEvents: "none" },

  // 메뉴 썸네일 타일 (사진 대체 — 이모지 + 틴트)
  tile: (tint, size = 84) => ({ width: size, height: size, borderRadius: 12, background: tint || T.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.42, flexShrink: 0 }),

  // 숫자 행 (평점·시간·배달비)
  metaRow: { display: "flex", alignItems: "center", gap: 5, fontSize: 12.5, color: T.body, flexWrap: "wrap" },
  ratingTxt: { color: T.heading, fontWeight: 700 },
  star: { color: T.rating },
  dim: { color: T.secondary, fontSize: 12 },
  dot: { color: T.surfaceStrong },
};

export const YG_KEYFRAMES = `
@keyframes ygPop { 0% { transform: scale(1); } 40% { transform: scale(1.15); } 100% { transform: scale(1); } }
@keyframes ygSlideUp { from { transform: translateY(40px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
`;
