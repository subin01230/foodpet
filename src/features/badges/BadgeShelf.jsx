import React from "react";
import { FEATURES } from "../../config.js";
import { earnedBadges } from "./badgeRules.js";

/* ============================================================================
   BadgeShelf (Track P / P-3) — 획득 뱃지 표시 (자기 플래그·자기 스타일 소유)
   ----------------------------------------------------------------------------
   입력: stats(computeStats 결과, 읽기 전용). 판정은 badgeRules.earnedBadges.
   FEATURES.badges=false 또는 획득 0개면 null → 제거 안전.
============================================================================ */
export default function BadgeShelf({ stats }) {
  if (!FEATURES.badges) return null;
  const earned = earnedBadges(stats);
  if (!earned.length) return null;

  return (
    <div style={wrap}>
      {earned.map((b) => (
        <span key={b.key} style={chip} title={b.label}>
          <span aria-hidden>{b.icon}</span> {b.label}
        </span>
      ))}
    </div>
  );
}

const wrap = { display: "flex", gap: 6, flexWrap: "wrap", padding: "10px 0 2px", justifyContent: "center" };
const chip = {
  fontSize: 11,
  fontWeight: 700,
  padding: "4px 9px",
  borderRadius: 14,
  background: "#FFFBEB",
  color: "#B45309",
  border: "1px solid #FDE68A",
};
