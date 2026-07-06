import React from "react";
import { T, YG, won } from "./yogiyoStyles.js";

/* ============================================================================
   YogiyoFavorites — 실앱 찜 (실캡처 11번 기준):
   빈 상태(따뜻한 한 줄 + CTA 하나) / 찜한 가게 카드 리스트 + 하트 해제.
============================================================================ */

export default function YogiyoFavorites({ shops, favIds, onOpenShop, onToggleFav, onBrowse }) {
  const favs = shops.filter((s) => favIds.has(s.id));

  return (
    <div style={YG.screen}>
      <div style={YG.header}>
        <span style={{ width: 32 }} />
        <div style={YG.headerTitle}>찜</div>
        <span style={{ width: 32 }} />
      </div>

      {favs.length === 0 ? (
        <div style={F.emptyBox}>
          <div style={F.emptyTxt}>아직 찜한 가게가 없어요.<br />가게 상세에서 ♥ 를 눌러 보세요.</div>
          <button style={{ ...YG.outlineBtn, marginTop: 16 }} onClick={onBrowse}>맛집 구경하러 가기 👀</button>
        </div>
      ) : (
        <div style={{ padding: "4px 16px" }}>
          {favs.map((s) => (
            <div key={s.id} style={F.row}>
              <div style={YG.tile(s.tint, 56)} onClick={() => onOpenShop(s)}>{s.thumb}</div>
              <div style={{ flex: 1, minWidth: 0, cursor: "pointer" }} onClick={() => onOpenShop(s)}>
                <div style={{ fontSize: 15.5, fontWeight: 800 }}>{s.name}</div>
                {s.public ? (
                  <div style={{ ...YG.metaRow, marginTop: 3 }}>
                    <span style={YG.pubBadge}>공공데이터 실가게</span>
                    <span style={YG.dim}>{s.area}</span>
                  </div>
                ) : (
                  <div style={{ ...YG.metaRow, marginTop: 3 }}>
                    <span style={YG.star}>⭐</span>
                    <span style={YG.ratingTxt}>{s.rating}</span>
                    <span style={YG.dim}>({won(s.reviews)})</span>
                    <span style={YG.dot}>·</span>
                    <span style={YG.dim}>포장가능</span>
                  </div>
                )}
              </div>
              <button style={F.heart} onClick={() => onToggleFav(s.id)} aria-label="찜 해제">♥</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const F = {
  emptyBox: { margin: "14px 16px", background: T.surface, borderRadius: 16, padding: "44px 20px", textAlign: "center" },
  emptyTxt: { fontSize: 15, color: T.secondary, lineHeight: 1.8 },
  row: { display: "flex", gap: 12, alignItems: "center", padding: "14px 0", borderBottom: `1px solid ${T.divider}` },
  heart: { border: "none", background: "transparent", fontSize: 22, color: T.primary, cursor: "pointer", fontFamily: "inherit" },
};
