import React from "react";
import { S } from "./styles.js";

/* ============================================================================
   HealthcareModal — 알레르기 입력 (개인화 안전 가드레일)
   ----------------------------------------------------------------------------
   선택한 알레르기는 펫 두뇌(allergies)에 저장되어, 추천·룰렛·랜덤 주문에서
   위험 음식을 자동으로 제외합니다. (health-app Healthcare 기능 추출·간소화)
============================================================================ */
export default function HealthcareModal({ allergens, selected, onToggle, onClose }) {
  return (
    <div style={S.modalBg} onClick={onClose}>
      <div style={{ ...S.modal, width: 320 }} onClick={(e) => e.stopPropagation()}>
        <div style={S.modalTitle}>🏥 헬스케어 · 알레르기</div>
        <p style={H.desc}>
          해당하는 항목을 선택하면, 펫이 위험한 음식을 추천·룰렛에서 <b>자동으로 걸러줍니다</b> 🛡️
        </p>

        <div style={H.grid}>
          {Object.entries(allergens).map(([k, label]) => {
            const on = selected.includes(k);
            return (
              <button key={k} onClick={() => onToggle(k)} style={{ ...H.item, ...(on ? H.itemOn : {}) }}>
                {on ? "✓ " : ""}{label}
              </button>
            );
          })}
        </div>

        <div style={H.summary}>
          {selected.length
            ? `가드레일 ON · ${selected.map((k) => allergens[k]).join("·")} 제외 중`
            : "선택 없음 · 가드레일 OFF"}
        </div>

        <button style={{ ...S.modalPrimary, width: "100%", marginTop: 12 }} onClick={onClose}>완료</button>
      </div>
    </div>
  );
}

const H = {
  desc: { fontSize: 12.5, color: "#64748b", lineHeight: 1.5, marginBottom: 14, textAlign: "center" },
  grid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 14 },
  item: { fontSize: 13, fontWeight: 600, padding: "10px 6px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", color: "#475569", cursor: "pointer" },
  itemOn: { background: "#FF5A5F", borderColor: "#FF5A5F", color: "#fff", fontWeight: 700 },
  summary: { fontSize: 12, fontWeight: 700, textAlign: "center", color: "#0e7490", background: "#ecfeff", border: "1px solid #cffafe", borderRadius: 10, padding: "8px" },
};
