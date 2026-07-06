import React, { useEffect } from "react";
import PetAvatar from "./PetAvatar.jsx";
import { STAGES } from "../engine/petEngine.js";

const STAGE_LABELS = {
  egg: "알",
  smallCloud: "작은 구름",
  mediumCloud: "중간 구름",
  largeCloud: "큰 구름",
  bagCloud: "가방 구름",
  helmetCloud: "헬멧 구름",
  riderCloud: "라이더 구름",
};

export function petStageLabel(stage) {
  return STAGE_LABELS[stage?.key] || stage?.label || "";
}

export default function PetGrowthModal({ currentStageKey, onClose }) {
  // ESC 로 닫기(P2 접근성) — 키보드 사용자도 모달을 빠져나갈 수 있게.
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div style={styles.backdrop} role="dialog" aria-modal="true" aria-label="펫 성장 단계">
      <div style={styles.modal}>
        <div style={styles.header}>
          <div>
            <div style={styles.eyebrow}>성장 도감</div>
            <h2 style={styles.title}>구름이가 자라는 모습</h2>
          </div>
          <button type="button" style={styles.close} onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>

        <div style={styles.timeline}>
          {STAGES.map((stage, index) => {
            const isCurrent = stage.key === currentStageKey;
            return (
              <div key={stage.key} style={{ ...styles.card, ...(isCurrent ? styles.currentCard : null) }}>
                <div style={styles.step}>STEP {index + 1}</div>
                <div style={styles.avatarBox}>
                  <PetAvatar stage={stage} size={72} mood="idle" />
                </div>
                <div style={styles.name}>{STAGE_LABELS[stage.key]}</div>
                <div style={styles.level}>Lv.{stage.minLevel}부터</div>
                {isCurrent && <div style={styles.now}>현재</div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const styles = {
  backdrop: {
    position: "fixed",
    inset: 0,
    zIndex: 80,
    background: "rgba(15, 23, 42, 0.56)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
  },
  modal: {
    width: "min(360px, 100%)",
    maxHeight: "82vh",
    overflow: "auto",
    background: "#fff",
    borderRadius: 22,
    boxShadow: "0 24px 70px rgba(15, 23, 42, 0.35)",
    padding: 18,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 14,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: 800,
    color: "#FA0050",
    marginBottom: 4,
  },
  title: {
    margin: 0,
    color: "#1e293b",
    fontSize: 18,
    lineHeight: 1.25,
    letterSpacing: 0,
  },
  close: {
    width: 32,
    height: 32,
    borderRadius: 16,
    border: "1px solid #fee2e2",
    background: "#fff7f7",
    color: "#ef4444",
    fontSize: 22,
    lineHeight: "28px",
    cursor: "pointer",
  },
  timeline: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 10,
  },
  card: {
    position: "relative",
    minHeight: 154,
    borderRadius: 16,
    border: "1px solid #f1f5f9",
    background: "linear-gradient(180deg, #ffffff 0%, #fff7ed 100%)",
    padding: "12px 10px 10px",
    textAlign: "center",
  },
  currentCard: {
    border: "2px solid #FF8A5B",
    boxShadow: "0 10px 26px rgba(255, 138, 91, 0.22)",
  },
  step: {
    fontSize: 10,
    fontWeight: 900,
    color: "#f97316",
    marginBottom: 6,
  },
  avatarBox: {
    height: 78,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    marginTop: 6,
    color: "#1f2937",
    fontSize: 13,
    fontWeight: 900,
  },
  level: {
    marginTop: 3,
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: 700,
  },
  now: {
    position: "absolute",
    top: 8,
    right: 8,
    padding: "3px 7px",
    borderRadius: 999,
    background: "#FA0050",
    color: "#fff",
    fontSize: 10,
    fontWeight: 900,
  },
};
