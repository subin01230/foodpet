import React from "react";

/* 레벨업으로 발행된 쿠폰 지갑 — 대시보드용 컴팩트 칩 목록.
   쿠폰이 없으면 렌더하지 않는다(빈 영역 방지). 최신 6장까지 노출. */
export default function CouponWallet({ coupons = [] }) {
  if (!coupons.length) return null;
  return (
    <div style={WRAP}>
      <span style={TITLE}>🎟️ 내 쿠폰 {coupons.length}장</span>
      <div style={ROW}>
        {coupons.slice(0, 6).map((c) => (
          <span key={c.id} style={CHIP} title={`레벨 ${c.level} 보상`}>
            {c.label}
          </span>
        ))}
        {coupons.length > 6 && <span style={MORE}>+{coupons.length - 6}</span>}
      </div>
    </div>
  );
}

const WRAP = { marginTop: 12 };
const TITLE = { fontSize: 11, color: "#94a3b8", fontWeight: 600 };
const ROW = { display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 };
const CHIP = {
  fontSize: 11,
  fontWeight: 700,
  color: "#FA0050",
  background: "#FFF1F1",
  border: "1px solid #FFD9D9",
  padding: "4px 9px",
  borderRadius: 14,
};
const MORE = { fontSize: 11, color: "#94a3b8", fontWeight: 600, alignSelf: "center" };
