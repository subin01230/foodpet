import React, { useState } from "react";
import { FEATURES } from "../../config.js";
import { DECOR_CATALOG, POINTS_PER_ORDER } from "./decorCatalog.js";
import DecorSprite from "./DecorSprite.jsx";

/* ============================================================================
   DecorShopButton (Track P / 룸 꾸미기) — "꾸미기" 버튼 + 상점 모달 (자기 스타일 소유)
   ----------------------------------------------------------------------------
   props: decor = useRoomDecor() 결과(owned/buy/available/earned).
   포인트로 데코 구매 → owned 갱신 → RoomDecorLayer 가 무대에 반영.
============================================================================ */
export default function DecorShopButton({ decor }) {
  const [open, setOpen] = useState(false);
  if (!FEATURES.roomDecor) return null;

  return (
    <>
      <button style={btn} onClick={() => setOpen(true)}>🎁 꾸미기 · {decor.available}P</button>
      {open && <Shop decor={decor} onClose={() => setOpen(false)} />}
    </>
  );
}

function Shop({ decor, onClose }) {
  return (
    <div style={s.bg} onClick={onClose}>
      <div style={s.box} onClick={(e) => e.stopPropagation()}>
        <div style={s.title}>
          🎁 룸 꾸미기 <span style={s.pts}>{decor.available}P</span>
        </div>
        <div style={s.grid}>
          {DECOR_CATALOG.map((d) => {
            const owned = decor.owned.includes(d.key);
            const affordable = decor.available >= d.cost;
            const disabled = owned || !affordable;
            return (
              <button
                key={d.key}
                disabled={disabled}
                style={{ ...s.item, ...(owned ? s.itemOwned : {}), opacity: owned || affordable ? 1 : 0.45, cursor: disabled ? "default" : "pointer" }}
                onClick={() => decor.buy(d.key)}
              >
                <DecorSprite item={d} size={26} />
                <span style={s.label}>{d.label}</span>
                <span style={s.cost}>{owned ? "✓ 보유" : `${d.cost}P`}</span>
              </button>
            );
          })}
        </div>
        <div style={s.foot}>주문 1회 = {POINTS_PER_ORDER}P · 누적 {decor.earned}P</div>
        <div style={s.actions}>
          <button style={s.reset} onClick={decor.reset}>비우기</button>
          <button style={s.close} onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  );
}

const btn = { fontSize: 12, fontWeight: 700, border: "1px solid #FDE68A", background: "#FFFBEB", color: "#B45309", padding: "7px 12px", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap" };
const s = {
  bg: { position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 },
  box: { background: "#fff", borderRadius: 20, padding: 20, width: 300, boxShadow: "0 20px 60px rgba(0,0,0,0.4)" },
  title: { fontSize: 16, fontWeight: 800, color: "#1e293b", textAlign: "center", marginBottom: 14, display: "flex", justifyContent: "center", alignItems: "center", gap: 8 },
  pts: { fontSize: 12, fontWeight: 800, color: "#B45309", background: "#FFFBEB", border: "1px solid #FDE68A", padding: "3px 9px", borderRadius: 12 },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 12 },
  item: { display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "10px 4px", border: "1px solid #e2e8f0", background: "#f8fafc", borderRadius: 12 },
  itemOwned: { border: "1px solid #6EE7B7", background: "#ECFDF5" },
  label: { fontSize: 11, fontWeight: 700, color: "#334155" },
  cost: { fontSize: 11, fontWeight: 700, color: "#B45309" },
  foot: { fontSize: 11, color: "#94a3b8", textAlign: "center", marginBottom: 12 },
  actions: { display: "flex", gap: 8 },
  reset: { border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 13, padding: "10px 14px", borderRadius: 12, cursor: "pointer" },
  close: { flex: 1, border: "none", background: "#FF5A5F", color: "#fff", fontWeight: 700, fontSize: 14, padding: "10px 0", borderRadius: 12, cursor: "pointer" },
};
