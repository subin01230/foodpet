import React, { useEffect, useState } from "react";
import { PET_DESIGNS, findPetDesign, loadSelectedPetDesignId, saveSelectedPetDesignId } from "./petDesigns.js";

const BASIC_DESIGNS = PET_DESIGNS.filter((design) => design.group === "basic");
const SUBSCRIPTION_DESIGNS = PET_DESIGNS.filter((design) => design.group === "subscription");

export default function PetDesignPicker() {
  const [selectedId, setSelectedId] = useState(loadSelectedPetDesignId);
  const [open, setOpen] = useState(false);
  const selected = findPetDesign(selectedId);

  useEffect(() => {
    setSelectedId(saveSelectedPetDesignId(selected.id));
  }, [selected.id]);

  const choose = (id) => {
    setSelectedId(saveSelectedPetDesignId(id));
    setOpen(false);
  };

  const renderCard = (design) => {
    const active = design.id === selected.id;
    return (
      <button
        key={design.id}
        type="button"
        style={{ ...s.card, ...(active ? s.cardActive : {}) }}
        onClick={() => choose(design.id)}
      >
        <span style={s.cardIcon} aria-hidden>{design.icon}</span>
        <span style={s.cardName}>{design.name}</span>
        <span style={{ ...s.check, opacity: active ? 1 : 0 }}>✓</span>
      </button>
    );
  };

  return (
    <>
      <button
        type="button"
        style={s.pill}
        onClick={() => setOpen(true)}
        aria-label="펫 디자인 선택"
      >
        <span aria-hidden>🎨</span>
        <span style={s.pillText}>{selected.name}</span>
      </button>

      {open && (
        <div style={s.overlay} onClick={() => setOpen(false)}>
          <div style={s.sheet} onClick={(e) => e.stopPropagation()}>
            <div style={s.handle} />
            <div style={s.head}>
              <div>
                <div style={s.title}>펫 디자인</div>
                <div style={s.sub}>표시할 펫 디자인을 선택하세요</div>
              </div>
              <button type="button" style={s.close} onClick={() => setOpen(false)}>닫기</button>
            </div>

            <div style={s.list}>
              {BASIC_DESIGNS.map(renderCard)}
            </div>

            <div style={s.sectionLabel}>구독</div>
            <div style={s.list}>
              {SUBSCRIPTION_DESIGNS.map(renderCard)}
            </div>

            <div style={s.note}>
              STEP1 알은 항상 기본 이미지로 표시되고, STEP2부터 선택한 디자인이 적용됩니다.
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
    border: "1px solid #e2e8f0",
    background: "#fff",
    color: "#475569",
    borderRadius: 999,
    padding: "5px 10px",
    minHeight: 28,
    fontSize: 11,
    fontWeight: 800,
    fontFamily: "inherit",
    cursor: "pointer",
    boxShadow: "0 3px 10px rgba(15,23,42,0.06)",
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
  list: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
  sectionLabel: {
    marginTop: 14,
    marginBottom: 7,
    fontSize: 11,
    fontWeight: 800,
    color: "#94a3b8",
    textAlign: "left",
  },
  card: {
    width: "100%",
    border: "1px solid #eef2f7",
    background: "#f8fafc",
    borderRadius: 14,
    padding: "12px 10px",
    display: "flex",
    alignItems: "center",
    gap: 8,
    textAlign: "left",
    fontFamily: "inherit",
    cursor: "pointer",
  },
  cardActive: {
    background: "#FFF1F1",
    border: "1px solid #FF5A5F",
    boxShadow: "0 8px 20px rgba(255,90,95,0.1)",
  },
  cardIcon: {
    width: 30,
    height: 30,
    borderRadius: "50%",
    background: "#fff",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 16,
    flex: "0 0 auto",
  },
  cardName: { minWidth: 0, flex: 1, fontSize: 13, fontWeight: 900, color: "#1e293b" },
  check: {
    width: 20,
    height: 20,
    borderRadius: "50%",
    background: "#FF5A5F",
    color: "#fff",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 900,
    flex: "0 0 auto",
  },
  note: {
    marginTop: 10,
    borderTop: "1px solid #f1f5f9",
    paddingTop: 10,
    fontSize: 10.5,
    fontWeight: 600,
    color: "#94a3b8",
    lineHeight: 1.45,
  },
};
