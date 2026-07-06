import React, { useState } from "react";

/* 레벨업으로 발행된 쿠폰 지갑 — 대시보드용 접이식 쿠폰함. */
export default function CouponWallet({ coupons = [] }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={WRAP}>
      <button
        type="button"
        style={TRIGGER}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span style={LEFT}>
          <span style={ICON}>🎟</span>
          <span style={TITLE}>쿠폰함</span>
        </span>
        <span style={RIGHT}>
          <span style={BADGE}>보유 {coupons.length}장</span>
          <span style={{ ...ARROW, transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>⌄</span>
        </span>
      </button>

      <div style={{ ...BODY, maxHeight: open ? 900 : 0, opacity: open ? 1 : 0 }}>
        <div style={INNER}>
          {coupons.length ? (
            <div style={ROW}>
              {coupons.map((c) => (
                <span key={c.id} style={CHIP} title={`레벨 ${c.level} 보상`}>
                  {c.label}
                </span>
              ))}
            </div>
          ) : (
            <span style={EMPTY}>아직 보유한 쿠폰이 없어요.</span>
          )}
        </div>
      </div>
    </div>
  );
}

const WRAP = {
  background: "#fff",
  border: "1px solid #eef2f7",
  borderRadius: 16,
  boxShadow: "0 8px 22px rgba(15,23,42,0.06)",
  marginBottom: 8,
  overflow: "hidden",
};
const TRIGGER = {
  width: "100%",
  minHeight: 52,
  border: "none",
  background: "#fff",
  padding: "12px 14px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 10,
  cursor: "pointer",
  fontFamily: "inherit",
  textAlign: "left",
};
const LEFT = { display: "flex", alignItems: "center", gap: 8, minWidth: 0 };
const ICON = {
  width: 26,
  height: 26,
  borderRadius: "50%",
  background: "#FFF1F1",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 13,
  flex: "0 0 auto",
};
const TITLE = { fontSize: 13, fontWeight: 800, color: "#1e293b", lineHeight: 1.25 };
const RIGHT = { display: "flex", alignItems: "center", gap: 8, flex: "0 0 auto" };
const BADGE = {
  fontSize: 11,
  fontWeight: 800,
  color: "#FA0050",
  background: "#FFF1F1",
  borderRadius: 12,
  padding: "4px 8px",
  whiteSpace: "nowrap",
};
const ARROW = {
  color: "#94a3b8",
  fontSize: 17,
  lineHeight: 1,
  transition: "transform 0.22s ease",
};
const BODY = {
  overflow: "hidden",
  transition: "max-height 0.28s ease, opacity 0.2s ease",
};
const INNER = { padding: "0 14px 14px" };
const ROW = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 7,
  paddingTop: 2,
};
const CHIP = {
  fontSize: 11,
  fontWeight: 700,
  color: "#FA0050",
  background: "#FFF1F1",
  border: "1px solid #FFD9D9",
  padding: "5px 10px",
  borderRadius: 14,
  lineHeight: 1.25,
};
const EMPTY = {
  display: "block",
  paddingTop: 2,
  fontSize: 11,
  fontWeight: 600,
  color: "#94a3b8",
  lineHeight: 1.45,
};
