import React, { useState, useRef, useEffect } from "react";
import { ROOM_THEMES, getRoomTheme, roomBackgroundStyle } from "./roomThemes.js";
import { S } from "../../components/styles.js";

export default function RoomDecorPage({ decor, onBack }) {
  const theme = getRoomTheme(decor.roomTheme);

  // 선택 피드백(P2) — 스타일 변화에만 의존하던 선택 완료를 토스트로도 확인시켜 준다.
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  // "(으)로" 템플릿 노출(Codex §5) → 마지막 글자 받침 유무로 조사를 확정한다.
  const roJosa = (w) => {
    const c = (w || "").charCodeAt((w || "").length - 1);
    return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 > 0 ? "으로" : "로";
  };
  const pickRoom = (room) => {
    decor.selectRoom(room.key);
    setToast(`«${room.label}»${roJosa(room.label)} 바꿨어요 ✨`);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  return (
    <div style={S.phone}>
      <div style={styles.header}>
        <button style={styles.back} onClick={onBack} aria-label="뒤로가기">‹</button>
        <div>
          <div style={styles.title}>방꾸미기</div>
          <div style={styles.sub}>배경을 골라 펫 방 분위기를 바꿔요</div>
        </div>
      </div>

      <div style={{ ...styles.preview, ...roomBackgroundStyle(theme) }} />

      <section style={styles.section}>
        <div style={styles.sectionHead}>
          <span>방 배경</span>
          <small>8가지 분위기</small>
        </div>
        <div style={styles.roomGrid}>
          {ROOM_THEMES.map((room) => {
            const selected = room.key === decor.roomTheme;
            return (
              <button
                key={room.key}
                style={{ ...styles.roomCard, ...(selected ? styles.roomSelected : {}) }}
                onClick={() => pickRoom(room)}
                aria-pressed={selected}
              >
                <span style={{ ...styles.roomThumb, ...roomBackgroundStyle(room) }}>
                  <span style={styles.roomEmoji}>{room.emoji}</span>
                </span>
                <span style={styles.roomLabel}>{room.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {toast && <div style={styles.toast}>{toast}</div>}
    </div>
  );
}

const styles = {
  header: { display: "flex", alignItems: "center", gap: 12, padding: "16px 18px 12px" },
  back: { width: 34, height: 34, border: "none", borderRadius: 17, background: "#f1f5f9", color: "#334155", fontSize: 26, lineHeight: 1, cursor: "pointer" },
  title: { fontSize: 19, fontWeight: 900, color: "#0f172a" },
  sub: { fontSize: 12, fontWeight: 700, color: "#94a3b8", marginTop: 2 },
  preview: { position: "relative", height: 230, margin: "0 14px 14px", borderRadius: 20, overflow: "hidden", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.75)" },
  section: { padding: "0 18px 18px" },
  sectionHead: { display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 14, fontWeight: 900, color: "#1e293b", marginBottom: 9 },
  roomGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 },
  roomCard: { display: "flex", alignItems: "center", gap: 9, border: "1px solid #e2e8f0", background: "#fff", borderRadius: 12, padding: 8, cursor: "pointer", textAlign: "left" },
  roomSelected: { borderColor: "#FF5A5F", background: "#FFF1F1", boxShadow: "0 0 0 2px rgba(255,90,95,0.12)" },
  roomThumb: { position: "relative", width: 64, height: 48, borderRadius: 9, overflow: "hidden", flexShrink: 0, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.75)" },
  roomEmoji: { position: "absolute", left: 6, top: 5, fontSize: 16 },
  roomLabel: { fontSize: 12, fontWeight: 800, color: "#334155" },
  toast: {
    position: "absolute", left: "50%", bottom: 28, transform: "translateX(-50%)", zIndex: 40,
    background: "rgba(15,23,42,0.92)", color: "#fff", fontSize: 12.5, fontWeight: 700,
    padding: "9px 14px", borderRadius: 12, whiteSpace: "nowrap",
    boxShadow: "0 8px 24px rgba(0,0,0,0.3)", pointerEvents: "none",
  },
};
