import React from "react";
import { S } from "./styles.js";

/* 작은 UI 조각들 */

// 자동 컨텍스트(시간·날씨) + 알레르기 가드레일 칩
export function ContextChip({ context, allergies = [], allergens = {} }) {
  const w = context?.weather;
  const t = context?.time;
  const weatherText = !w || w.loading
    ? "날씨 확인 중…"
    : `${t?.label ?? ""} · ${w.emoji} ${w.label}${w.temp != null ? ` ${w.temp}°` : ""}`;
  return (
    <div style={S.ctxRow}>
      <span style={S.ctxChip}>🕒 {weatherText}</span>
      {allergies.length > 0 && (
        <span style={S.guardChip}>🛡️ {allergies.map((k) => allergens[k]).filter(Boolean).join("·")} 가드</span>
      )}
    </div>
  );
}

export function MicIcon({ listening }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ animation: listening ? "micPulse 1s infinite" : "none" }}>
      <rect x="9" y="3" width="6" height="11" rx="3" fill="#fff" />
      <path d="M6 11a6 6 0 0 0 12 0" stroke="#fff" strokeWidth="2" fill="none" />
      <line x1="12" y1="17" x2="12" y2="21" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

export function MacroBar({ label, pct, color }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4, fontWeight: 600 }}>{label} {Math.round(pct * 100)}%</div>
      <div style={{ height: 8, borderRadius: 6, background: "#f1f5f9", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct * 100}%`, background: color, borderRadius: 6, transition: "width 0.5s" }} />
      </div>
    </div>
  );
}

export function Stat({ k, v }) {
  return (
    <div style={{ textAlign: "center", flex: 1 }}>
      <div style={{ fontSize: 10, color: "#94a3b8", marginBottom: 2 }}>{k}</div>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#1e293b" }}>{v}</div>
    </div>
  );
}
