import React, { useState, useEffect, useRef } from "react";
import { ALL_SHOPS, PUBLIC_SHOP_COUNT, BUKGU_STATS } from "../data/shopCatalog.js";

/* ============================================================================
   YogiyoScreen — 요기요 홈 "가게 리스트" 목업 (광주광역시 / 가상 가맹점)
   ----------------------------------------------------------------------------
   펫이 그 위에서 로밍하는 배경이자, 펫이 실시간으로 조회하는 "지역 가맹점"의
   실제 화면. 데이터는 gwangjuShops.js(전부 가상)에서 옵니다.

   props:
     highlightShopIds : 펫이 지금 추천/룰렛으로 보고 있는 가게 id 배열
                        → 해당 카드를 코랄 링 + "🐾 펫 추천" 으로 강조
============================================================================ */
const CATS = [
  { i: "🍽️", n: "전체" }, { i: "🍗", n: "치킨" }, { i: "🍔", n: "버거" }, { i: "🍕", n: "피자" },
  { i: "🍜", n: "중식" }, { i: "🍚", n: "한식" }, { i: "🍥", n: "일식" }, { i: "🥗", n: "건강식" },
];
const SORTS = ["추천순", "⭐ 별점높은순", "🛵 빠른배달", "💸 배달비낮은순"];

const won = (n) => n.toLocaleString("ko-KR");
const feeText = (fee) => (fee === 0 ? "무료배달" : `배달 ${won(fee)}원`);

export default function YogiyoScreen({ highlightShopIds = [], recoShopId = null, recoMenu = null, onShopTap }) {
  const [cat, setCat] = useState("전체");
  const [sortBy, setSortBy] = useState(SORTS[0]);
  const [query, setQuery] = useState("");
  const hi = new Set(highlightShopIds);

  // 카드 탭 = '상세 진입'이 아니라 '펫 추천'임을 요기요 화면에서도 바로 보이게(#8).
  // 펫 말풍선은 대시보드에 떠서 여기선 안 보이므로, 화면 내 토스트로 명확히 알린다.
  // 낙관적 피드백(P1-4): 추천 도착 전(recoMenu=null)에도 "확인 중"을 즉시 띄워
  // 카드 클릭이 무반응으로 보이지 않게 한다(결과 오면 추천 문구로 교체).
  const [recoToast, setRecoToast] = useState(null);
  useEffect(() => {
    if (!recoShopId) { setRecoToast(null); return; }
    if (!recoMenu) { setRecoToast("🐾 펫이 메뉴 확인 중…"); return; }
    setRecoToast(`🐾 이 가게에서 펫 추천: ${recoMenu}`);
    const t = setTimeout(() => setRecoToast(null), 2800);
    return () => clearTimeout(t);
  }, [recoShopId, recoMenu]);

  // 추천/룰렛으로 강조된 가게가 있으면 해당 카드로 자동 스크롤(#14 — 추천→목록 연결).
  const highlightRef = useRef(null);
  const hiKey = highlightShopIds.join(",");
  useEffect(() => {
    if (highlightRef.current) highlightRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [recoShopId, hiKey]);

  // 카테고리·검색·정렬을 실제로 반영한 목록(정적 데이터 위 client-side).
  const etaNum = (e) => parseInt(String(e), 10) || 999;
  const q = query.trim();
  // 공공데이터 실가게는 평점·배달정보가 null(날조 금지) → 정렬에선 뒤로 보낸다.
  const shops = ALL_SHOPS
    .filter((s) => cat === "전체" || s.menu.some((m) => m.cat === cat))
    .filter((s) => !q || s.name.includes(q) || s.menu.some((m) => m.name.includes(q)))
    .slice()
    .sort((a, b) => {
      if (sortBy === "⭐ 별점높은순") return (b.rating ?? -1) - (a.rating ?? -1);
      if (sortBy === "🛵 빠른배달") return etaNum(a.eta) - etaNum(b.eta);
      if (sortBy === "💸 배달비낮은순") return (a.fee ?? Infinity) - (b.fee ?? Infinity);
      return 0; // 추천순 = 원래 순서
    });

  return (
    <div style={Y.scroll}>
      {/* 상태바 */}
      <div style={Y.statusbar}>
        <span style={{ fontWeight: 700 }}>12:30</span>
        <span style={{ fontSize: 12 }}>•••• LTE 🔋</span>
      </div>

      {/* 코랄 헤더 + 위치 + 검색 */}
      <div style={Y.header}>
        <div style={Y.headRow}>
          <div style={Y.addr}>📍 광주 동명동 ▾</div>
          <div style={Y.menuBtn}>≡</div>
        </div>
        <div style={Y.search}>
          <span style={{ marginRight: 8 }}>🔍</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="광주 맛집·메뉴 검색"
            style={Y.searchInput}
          />
          {query && (
            <button type="button" style={Y.searchClear} onClick={() => setQuery("")} aria-label="검색어 지우기">
              ×
            </button>
          )}
        </div>
      </div>

      {/* 흰 시트 */}
      <div style={Y.sheet}>
        {/* 카테고리 그리드 */}
        <div style={Y.catGrid}>
          {CATS.map((c) => (
            <div key={c.n} style={Y.cat} onClick={() => setCat(c.n)}>
              <div style={{ ...Y.catIcon, ...(cat === c.n ? Y.catIconOn : {}) }}>{c.i}</div>
              <div style={{ ...Y.catName, color: cat === c.n ? "#FF5A5F" : "#334155" }}>{c.n}</div>
            </div>
          ))}
        </div>

        {/* 정렬 칩 */}
        <div style={Y.sortRow}>
          {SORTS.map((s) => (
            <span key={s} onClick={() => setSortBy(s)} style={{ ...Y.sortChip, cursor: "pointer", ...(sortBy === s ? Y.sortChipOn : {}) }}>{s}</span>
          ))}
        </div>

        {/* 섹션 타이틀 */}
        <div style={Y.secTitle}>
          {cat === "전체" ? "광주 인기 가게" : `${cat} 가게`} <b style={{ color: "#FF5A5F" }}>{shops.length}</b>곳
        </div>
        {PUBLIC_SHOP_COUNT > 0 && (
          <div style={Y.pubNote}>
            북구 공공데이터 실가게 {PUBLIC_SHOP_COUNT}곳 포함 · 인허가 {BUKGU_STATS.total.toLocaleString("ko-KR")}곳 연동(기준일 {BUKGU_STATS.dataDate}) · 실가게 메뉴·가격은 시연용 예시
          </div>
        )}

        {/* 가게 리스트 */}
        <div style={{ paddingBottom: 150 }}>
          {shops.length === 0 && (
            <div style={Y.empty}>조건에 맞는 가게가 없어요. 카테고리나 검색어를 바꿔보세요.</div>
          )}
          {shops.map((s) => {
            const on = hi.has(s.id);
            const recoItem = s.id === recoShopId && recoMenu ? s.menu.find((m) => m.name === recoMenu) : null;
            const others = s.menu.filter((m) => m !== recoItem).slice(0, recoItem ? 1 : 2);
            return (
              <div
                key={s.id}
                ref={(s.id === recoShopId || on) ? highlightRef : null}
                style={{ ...Y.card, ...(on ? Y.cardOn : {}), cursor: "pointer" }}
                onClick={() => onShopTap && onShopTap(s)}
                title="펫에게 이 가게 메뉴 추천받기"
                role="button"
                tabIndex={0}
                aria-label={`${s.name} — 펫에게 이 가게 메뉴 추천받기`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onShopTap && onShopTap(s); }
                }}
              >
                <div style={{ ...Y.thumb, background: s.tint }}>{s.thumb}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={Y.cardTop}>
                    <span style={Y.shopName}>{s.name}</span>
                    {on && <span style={Y.petTag}>🐾 펫 추천</span>}
                  </div>
                  {s.public ? (
                    // 실존 상호(공공데이터) — 평점·배달정보 날조 금지, 없음 그대로 표기
                    <div style={Y.meta}>
                      <span style={Y.pubTag}>공공데이터 실가게</span>
                      <span style={Y.metaDim}>평점·배달정보 없음</span>
                    </div>
                  ) : (
                    <div style={Y.meta}>
                      <span style={{ color: "#f59e0b", fontWeight: 700 }}>⭐ {s.rating}</span>
                      <span style={Y.metaDim}>({won(s.reviews)})</span>
                      <span style={Y.dot}>·</span>
                      <span>🛵 {s.eta}분</span>
                      <span style={Y.dot}>·</span>
                      <span style={{ color: s.fee === 0 ? "#16a34a" : "#475569", fontWeight: s.fee === 0 ? 700 : 500 }}>{feeText(s.fee)}</span>
                    </div>
                  )}
                  <div style={Y.metaDim2}>
                    📍 {s.area}
                    {s.public
                      ? `${s.since ? ` · ${s.since}년 개업` : ""} · 메뉴·가격은 시연용 예시`
                      : ` · 최소주문 ${won(s.minOrder)}원`}
                  </div>
                  <div style={Y.menuRow}>
                    {recoItem && (
                      <span style={Y.recoChip}>🐾 {recoItem.name} <b>{won(recoItem.price)}</b></span>
                    )}
                    {others.map((m) => (
                      <span key={m.name} style={Y.menuChip}>{m.name} <b>{won(m.price)}</b></span>
                    ))}
                    {s.menu.length > 2 && <span style={Y.moreChip}>+{s.menu.length - 2}</span>}
                  </div>
                  {s.badges.length > 0 && (
                    <div style={Y.badgeRow}>
                      {s.badges.map((b) => <span key={b} style={Y.badge}>{b}</span>)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {recoToast && <div style={Y.toast}>{recoToast}</div>}
    </div>
  );
}

const Y = {
  scroll: { position: "absolute", inset: 0, overflowY: "auto", background: "#f8fafc", WebkitOverflowScrolling: "touch" },
  statusbar: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 20px 4px", color: "#fff", background: "#E23744", fontSize: 14 },

  header: { background: "linear-gradient(160deg,#FF5A5F,#E23744)", padding: "8px 16px 22px", color: "#fff" },
  headRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  addr: { background: "rgba(0,0,0,0.18)", padding: "8px 16px", borderRadius: 22, fontWeight: 800, fontSize: 17 },
  menuBtn: { background: "rgba(0,0,0,0.18)", width: 40, height: 40, borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 },
  search: { display: "flex", alignItems: "center", background: "#fff", borderRadius: 14, padding: "13px 16px", fontSize: 14, fontWeight: 600, boxShadow: "0 4px 12px rgba(0,0,0,0.12)" },
  searchInput: { flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", fontSize: 14, fontWeight: 600, color: "#1e293b" },
  searchClear: { width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, border: "none", borderRadius: "50%", background: "#e2e8f0", color: "#64748b", fontSize: 15, fontWeight: 700, lineHeight: 1, cursor: "pointer", flexShrink: 0 },
  empty: { textAlign: "center", color: "#94a3b8", fontSize: 13, padding: "30px 12px", lineHeight: 1.5 },
  toast: { position: "fixed", left: "50%", bottom: 84, transform: "translateX(-50%)", background: "rgba(15,23,42,0.92)", color: "#fff", fontSize: 13, fontWeight: 700, padding: "10px 16px", borderRadius: 12, zIndex: 70, boxShadow: "0 8px 24px rgba(0,0,0,0.3)", whiteSpace: "nowrap", maxWidth: "90vw" },

  sheet: { background: "#f8fafc", borderRadius: "20px 20px 0 0", marginTop: -14, padding: "16px 14px 0", position: "relative" },

  catGrid: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "12px 4px", marginBottom: 16 },
  cat: { textAlign: "center", cursor: "pointer" },
  catIcon: { fontSize: 30, lineHeight: 1, width: 52, height: 52, margin: "0 auto", borderRadius: 16, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 6px rgba(0,0,0,0.05)" },
  catIconOn: { boxShadow: "0 0 0 2px #FF5A5F, 0 2px 6px rgba(255,90,95,0.25)" },
  catName: { fontSize: 12, marginTop: 5, fontWeight: 600 },

  sortRow: { display: "flex", gap: 6, overflowX: "auto", marginBottom: 14, paddingBottom: 2 },
  sortChip: { flexShrink: 0, fontSize: 12, fontWeight: 600, color: "#475569", background: "#fff", border: "1px solid #e2e8f0", borderRadius: 16, padding: "7px 12px", whiteSpace: "nowrap" },
  sortChipOn: { color: "#fff", background: "#1e293b", border: "1px solid #1e293b" },

  secTitle: { fontSize: 15, fontWeight: 800, color: "#1e293b", margin: "4px 4px 12px" },

  card: { display: "flex", gap: 12, background: "#fff", borderRadius: 16, padding: 12, marginBottom: 10, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", border: "2px solid transparent", transition: "border 0.2s, box-shadow 0.2s" },
  cardOn: { border: "2px solid #FF5A5F", boxShadow: "0 6px 18px rgba(255,90,95,0.25)" },
  thumb: { width: 64, height: 64, borderRadius: 14, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34 },

  cardTop: { display: "flex", alignItems: "center", gap: 6, marginBottom: 4 },
  shopName: { fontSize: 15, fontWeight: 800, color: "#1e293b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  petTag: { flexShrink: 0, fontSize: 10, fontWeight: 800, color: "#fff", background: "#FF5A5F", padding: "2px 7px", borderRadius: 10 },
  pubTag: { flexShrink: 0, fontSize: 10, fontWeight: 800, color: "#0369a1", background: "#E0F2FE", padding: "2px 7px", borderRadius: 10 },
  pubNote: { fontSize: 10.5, color: "#94a3b8", padding: "0 16px 8px", lineHeight: 1.5 },

  meta: { display: "flex", alignItems: "center", gap: 4, fontSize: 12.5, color: "#475569", flexWrap: "wrap", marginBottom: 3 },
  metaDim: { color: "#94a3b8", fontSize: 11.5 },
  metaDim2: { fontSize: 11.5, color: "#94a3b8", marginBottom: 7 },
  dot: { color: "#cbd5e1" },

  menuRow: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 },
  menuChip: { fontSize: 11.5, color: "#334155", background: "#f1f5f9", borderRadius: 8, padding: "4px 8px", whiteSpace: "nowrap" },
  recoChip: { fontSize: 11.5, fontWeight: 700, color: "#fff", background: "#FF5A5F", borderRadius: 8, padding: "4px 8px", whiteSpace: "nowrap" },
  moreChip: { fontSize: 11.5, color: "#94a3b8", background: "#f1f5f9", borderRadius: 8, padding: "4px 8px" },

  badgeRow: { display: "flex", gap: 5, flexWrap: "wrap" },
  badge: { fontSize: 10, fontWeight: 700, color: "#FF5A5F", background: "#FFF1F1", border: "1px solid #fecaca", padding: "2px 7px", borderRadius: 6 },
};
