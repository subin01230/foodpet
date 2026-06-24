import React, { useState } from "react";
import { FEATURES } from "../../config.js";
import { MOODS, NONE_REPLY } from "./moods.js";

/* ============================================================================
   MoodPicker (Track P / 감정 1탭 입력, DE-2) — 기분 버튼 + 6감정 이모지 팝오버
   ----------------------------------------------------------------------------
   props: mood(현재 선택 key|null), onPick(key, reply)
   탭 → onPick 으로 감정 전달(추천 엔진 감정 축 + 즉시 공감). 자기 플래그·자기 스타일.
   팝오버는 위로 열림(하단 데모바에 놓이므로). FEATURES.moodInput=false → null.
============================================================================ */
export default function MoodPicker({ mood, onPick }) {
  const [open, setOpen] = useState(false);
  if (!FEATURES.moodInput) return null;
  const cur = MOODS.find((m) => m.key === mood);

  return (
    <div style={s.wrap}>
      <button style={s.btn} onClick={() => setOpen((o) => !o)} title="지금 기분 선택">
        {cur ? `${cur.emoji} ${cur.label}` : "🙂 기분"}
      </button>
      {open && (
        <>
          <div style={s.backdrop} onClick={() => setOpen(false)} />
          <div style={s.pop}>
            <div style={s.popTitle}>지금 기분은?</div>
            <div style={s.grid}>
              {MOODS.map((m) => (
                <button
                  key={m.key}
                  style={{ ...s.opt, ...(m.key === mood ? s.optOn : {}) }}
                  onClick={() => { onPick && onPick(m.key, m.reply); setOpen(false); }}
                >
                  <span style={{ fontSize: 22 }} aria-hidden>{m.emoji}</span>
                  <span style={s.optLabel}>{m.label}</span>
                </button>
              ))}
            </div>
            <button
              style={{ ...s.none, ...(!mood ? s.noneOn : {}) }}
              onClick={() => { onPick && onPick(null, NONE_REPLY); setOpen(false); }}
            >
              😐 감정 선택 안함
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const s = {
  wrap: { position: "relative", display: "inline-flex" },
  btn: { fontSize: 11, fontWeight: 600, border: "1px solid rgba(255,255,255,0.25)", background: "rgba(255,255,255,0.08)", color: "#fff", padding: "6px 9px", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap" },
  backdrop: { position: "fixed", inset: 0, zIndex: 40 },
  pop: { position: "absolute", bottom: "calc(100% + 8px)", left: 0, zIndex: 41, background: "#fff", borderRadius: 14, padding: "10px 12px", boxShadow: "0 12px 32px rgba(0,0,0,0.3)", width: 210 },
  popTitle: { fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 8, textAlign: "center" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 },
  opt: { display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "8px 2px", border: "1px solid #eef2f7", background: "#f8fafc", borderRadius: 10, cursor: "pointer" },
  optOn: { border: "1px solid #FF5A5F", background: "#FFF1F1" },
  optLabel: { fontSize: 10, fontWeight: 700, color: "#475569" },
  none: { width: "100%", marginTop: 8, fontSize: 11, fontWeight: 600, color: "#64748b", border: "1px solid #eef2f7", background: "#f8fafc", padding: "8px 0", borderRadius: 10, cursor: "pointer" },
  noneOn: { border: "1px solid #94a3b8", background: "#f1f5f9", color: "#475569" },
};
