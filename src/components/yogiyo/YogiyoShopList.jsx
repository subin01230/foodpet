import React, { useState } from "react";
import { T, YG, won } from "./yogiyoStyles.js";
import { BUKGU_STATS, PUBLIC_SHOP_COUNT } from "../../data/shopCatalog.js";

/* ============================================================================
   YogiyoShopList — 실앱 가게 목록 (실캡처 2번 화면 기준):
   텍스트 카테고리 탭(밑줄) → 필터 칩 → "맞춤 추천 가게 AD" → 가게 카드
   (메뉴 미리보기 타일 3개 + 가게 행: 로고·이름·평점·배달정보·뱃지).
   공공데이터 실가게: 평점·배달정보 날조 금지 — "정보 없음" 그대로 표기.
============================================================================ */

const CATS = ["전체", "한식", "분식", "중식", "치킨", "버거", "피자", "일식", "건강식"];
const SORTS = [
  { key: "rank", label: "랭킹순" },
  { key: "fast", label: "빠른배달" },
  { key: "fee", label: "배달비낮은순" },
];

export default function YogiyoShopList({
  shops, cat, onCat, onBack, onShopTap,
  highlightIds = new Set(), recoShopId = null, recoToast = null,
}) {
  const [sort, setSort] = useState(null);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);

  const etaNum = (e) => parseInt(String(e), 10) || 999;
  const q = query.trim();
  const list = shops
    .filter((s) => cat === "전체" || s.menu.some((m) => m.cat === cat))
    .filter((s) => !q || s.name.includes(q) || s.menu.some((m) => m.name.includes(q)))
    .slice()
    .sort((a, b) => {
      if (sort === "rank") return (b.rating ?? -1) - (a.rating ?? -1);
      if (sort === "fast") return etaNum(a.eta) - etaNum(b.eta);
      if (sort === "fee") return (a.fee ?? Infinity) - (b.fee ?? Infinity);
      return 0;
    });

  return (
    <div style={YG.screen}>
      <div style={YG.statusbar}>
        <span style={{ fontWeight: 700 }}>13:01</span>
        <span style={{ fontSize: 12 }}>•••• LTE 🔋</span>
      </div>

      {/* 헤더: 뒤로 + 주소 + 검색 */}
      <div style={YG.header}>
        <button style={YG.iconBtn} onClick={onBack} aria-label="홈으로">‹</button>
        <div style={{ flex: 1, textAlign: "center", fontSize: 16, fontWeight: 700 }}>
          제봉로 92 <span style={{ fontSize: 11, color: T.secondary }}>▾</span>
        </div>
        <button style={YG.iconBtn} onClick={() => setSearching((v) => !v)} aria-label="검색">🔍</button>
      </div>
      {searching && (
        <div style={{ padding: "0 16px 10px" }}>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="광주 맛집·메뉴 검색"
            style={L.searchInput}
          />
        </div>
      )}

      {/* 카테고리 텍스트 탭 */}
      <div style={YG.topTabs}>
        {CATS.map((c) => (
          <button key={c} style={YG.topTab(cat === c)} onClick={() => onCat(c)}>{c}</button>
        ))}
      </div>

      {/* 필터 칩 */}
      <div style={L.chipRow}>
        {SORTS.map((s) => (
          <button
            key={s.key}
            style={{ ...YG.chip, ...(sort === s.key ? YG.chipOn : {}) }}
            onClick={() => setSort(sort === s.key ? null : s.key)}
          >
            {s.label}
          </button>
        ))}
        <span style={{ ...YG.chip, cursor: "default" }}>쿠폰/할인</span>
      </div>

      {/* 추천 섹션 타이틀 */}
      <div style={L.adTitle}>
        푸드펫님 맞춤 추천 가게 <span style={L.adTag}>AD</span>
      </div>
      {PUBLIC_SHOP_COUNT > 0 && (
        <div style={L.pubNote}>
          북구 공공데이터 실가게 {PUBLIC_SHOP_COUNT}곳 포함 · 인허가 {BUKGU_STATS.total.toLocaleString("ko-KR")}곳 연동 · 실가게 메뉴·가격은 시연용 예시
        </div>
      )}

      {/* 가게 카드 */}
      <div style={{ padding: "4px 16px 40px" }}>
        {list.length === 0 && <div style={L.empty}>조건에 맞는 가게가 없어요. 카테고리를 바꿔 보세요.</div>}
        {list.map((s) => {
          const on = highlightIds.has(s.id) || s.id === recoShopId;
          const preview = s.menu.slice(0, 3);
          return (
            <div
              key={s.id}
              style={{ ...L.card, ...(on ? L.cardOn : {}) }}
              onClick={() => onShopTap(s)}
              role="button"
              tabIndex={0}
              aria-label={`${s.name} 가게 상세 보기`}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onShopTap(s); } }}
            >
              {/* 메뉴 미리보기 타일 */}
              <div style={L.previewRow}>
                {preview.map((m, i) => (
                  <div key={i} style={L.preview}>
                    <div style={YG.tile(s.tint, 92)}>{s.thumb}</div>
                    <div style={L.prevName}>{m.name}</div>
                    <div style={L.prevPrice}>{won(m.price)}원</div>
                  </div>
                ))}
              </div>

              {/* 가게 행 */}
              <div style={L.shopRow}>
                <div style={L.logo(s.tint)}>{s.thumb}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={L.nameRow}>
                    <span style={L.name}>{s.name}</span>
                    {on && <span style={YG.petBadge}>🐾 펫 추천</span>}
                  </div>
                  {s.public ? (
                    <div style={YG.metaRow}>
                      <span style={YG.pubBadge}>공공데이터 실가게</span>
                      <span style={YG.dim}>평점·배달정보 없음</span>
                    </div>
                  ) : (
                    <>
                      <div style={YG.metaRow}>
                        <span style={YG.star}>⭐</span>
                        <span style={YG.ratingTxt}>{s.rating}</span>
                        <span style={YG.dim}>({won(s.reviews)})</span>
                        <span style={YG.dot}>·</span>
                        <span>{s.eta}분</span>
                        <span style={YG.dot}>·</span>
                        <span style={s.fee === 0 ? { color: T.success, fontWeight: 700 } : {}}>
                          {s.fee === 0 ? "무료배달" : `배달비 ${won(s.fee)}원`}
                        </span>
                      </div>
                      <div style={{ ...YG.dim, marginTop: 3 }}>최소주문 {won(s.minOrder)}원 · {s.area}</div>
                    </>
                  )}
                  {s.public && (
                    <div style={{ ...YG.dim, marginTop: 3 }}>
                      {s.area}{s.since ? ` · ${s.since}년 개업` : ""} · 메뉴·가격은 시연용 예시
                    </div>
                  )}
                  <div style={L.badgeRow}>
                    {!s.public && <span style={YG.couponBadge}>3,000원 쿠폰</span>}
                    {(s.badges || []).filter((b) => b !== "공공데이터").map((b) => (
                      <span key={b} style={YG.grayBadge}>{b}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {recoToast && <div style={YG.snackbar}>{recoToast}</div>}
    </div>
  );
}

const L = {
  searchInput: { width: "100%", boxSizing: "border-box", background: T.surface, border: "none", borderRadius: 12, padding: "12px 16px", fontSize: 15, outline: "none", fontFamily: "inherit" },
  chipRow: { display: "flex", gap: 8, padding: "12px 16px 4px", overflowX: "auto", scrollbarWidth: "none" },
  adTitle: { padding: "16px 16px 2px", fontSize: 19, fontWeight: 800, color: T.heading },
  adTag: { fontSize: 10, fontWeight: 700, color: T.secondary, background: T.surface, borderRadius: 999, padding: "2px 8px", verticalAlign: "middle" },
  pubNote: { padding: "4px 16px 6px", fontSize: 10.5, color: T.secondary, lineHeight: 1.5 },
  empty: { padding: "40px 0", textAlign: "center", color: T.secondary, fontSize: 14 },

  card: { padding: "16px 0", borderBottom: `1px solid ${T.divider}`, cursor: "pointer" },
  cardOn: { background: "rgba(250,0,80,0.03)", margin: "0 -16px", padding: "16px 16px", borderRadius: 16, border: `1.5px solid ${T.primary}` },
  previewRow: { display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", marginBottom: 10 },
  preview: { width: 92, flexShrink: 0 },
  prevName: { marginTop: 5, fontSize: 11.5, fontWeight: 600, color: T.textStrong, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  prevPrice: { fontSize: 12, fontWeight: 800, color: T.heading },

  shopRow: { display: "flex", gap: 10, alignItems: "flex-start" },
  logo: (tint) => ({ width: 44, height: 44, borderRadius: 12, background: tint || T.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0, border: `1px solid ${T.divider}` }),
  nameRow: { display: "flex", alignItems: "center", gap: 6, marginBottom: 4 },
  name: { fontSize: 16, fontWeight: 700, color: T.heading, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  badgeRow: { display: "flex", gap: 5, marginTop: 7, flexWrap: "wrap" },
};
