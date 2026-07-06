import React, { useEffect, useState } from "react";
import { ACHIEVEMENTS, DEFAULT_ACHIEVEMENT_ID, findAchievement } from "./achievements.js";

const STORAGE_KEY = "foodpet_selectedAchievement_v1";

function loadSelectedId() {
  try {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_ACHIEVEMENT_ID;
  } catch {
    return DEFAULT_ACHIEVEMENT_ID;
  }
}

export default function AchievementPicker() {
  const [selectedId, setSelectedId] = useState(loadSelectedId);
  const [open, setOpen] = useState(false);
  const selected = findAchievement(selectedId);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, selected.id);
    } catch {
      /* noop */
    }
  }, [selected.id]);

  const choose = (id) => {
    setSelectedId(id);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        style={s.pill}
        onClick={() => setOpen(true)}
        aria-label="업적 선택"
      >
        <span aria-hidden>{selected.icon}</span>
        <span style={s.pillText}>{selected.title}</span>
      </button>

      {open && (
        <div style={s.overlay} onClick={() => setOpen(false)}>
          <div style={s.sheet} onClick={(e) => e.stopPropagation()}>
            <div style={s.handle} />
            <div style={s.head}>
              <div>
                <div style={s.title}>업적 선택</div>
                <div style={s.sub}>대시보드에 표시할 업적을 골라주세요</div>
              </div>
              <button type="button" style={s.close} onClick={() => setOpen(false)}>닫기</button>
            </div>

            <div style={s.list}>
              {ACHIEVEMENTS.map((achievement) => {
                const active = achievement.id === selected.id;
                return (
                  <button
                    key={achievement.id}
                    type="button"
                    style={{ ...s.card, ...(active ? s.cardActive : {}) }}
                    onClick={() => choose(achievement.id)}
                  >
                    <span style={s.cardIcon} aria-hidden>{achievement.icon}</span>
                    <span style={s.cardText}>
                      <span style={s.cardTitle}>{achievement.title}</span>
                      <span style={s.cardDesc}>{achievement.description}</span>
                    </span>
                    <span style={{ ...s.check, opacity: active ? 1 : 0 }}>✓</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const s = {
  pill: {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    border: "1px solid #FDE68A",
    background: "#FFFBEB",
    color: "#B45309",
    borderRadius: 999,
    padding: "5px 10px",
    minHeight: 28,
    fontSize: 11,
    fontWeight: 800,
    fontFamily: "inherit",
    cursor: "pointer",
    boxShadow: "0 3px 10px rgba(180,83,9,0.08)",
    transition: "transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease",
    whiteSpace: "nowrap",
  },
  pillText: { lineHeight: 1 },
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 65,
    background: "rgba(15,23,42,0.48)",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    padding: "0 12px 12px",
  },
  sheet: {
    width: 360,
    maxWidth: "100%",
    background: "#fff",
    borderRadius: 20,
    border: "1px solid #eef2f7",
    boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
    padding: "10px 14px 14px",
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 999,
    background: "#e2e8f0",
    margin: "0 auto 12px",
  },
  head: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: 900, color: "#1e293b", lineHeight: 1.2 },
  sub: { fontSize: 10.5, fontWeight: 600, color: "#94a3b8", marginTop: 3 },
  close: {
    border: "1px solid #e2e8f0",
    background: "#fff",
    color: "#64748b",
    borderRadius: 14,
    padding: "6px 10px",
    fontSize: 11,
    fontWeight: 800,
    fontFamily: "inherit",
    cursor: "pointer",
  },
  list: { display: "flex", flexDirection: "column", gap: 8 },
  card: {
    width: "100%",
    border: "1px solid #eef2f7",
    background: "#f8fafc",
    borderRadius: 14,
    padding: "11px 12px",
    display: "flex",
    alignItems: "center",
    gap: 10,
    textAlign: "left",
    fontFamily: "inherit",
    cursor: "pointer",
  },
  cardActive: {
    background: "#FFFBEB",
    border: "1px solid #FDE68A",
    boxShadow: "0 8px 20px rgba(180,83,9,0.08)",
  },
  cardIcon: {
    width: 34,
    height: 34,
    borderRadius: "50%",
    background: "#fff",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 17,
    flex: "0 0 auto",
  },
  cardText: { display: "flex", flexDirection: "column", gap: 2, minWidth: 0, flex: 1 },
  cardTitle: { fontSize: 13, fontWeight: 900, color: "#1e293b" },
  cardDesc: { fontSize: 10.5, fontWeight: 600, color: "#94a3b8", lineHeight: 1.35 },
  check: {
    width: 22,
    height: 22,
    borderRadius: "50%",
    background: "#FF5A5F",
    color: "#fff",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    fontWeight: 900,
    flex: "0 0 auto",
  },
};
