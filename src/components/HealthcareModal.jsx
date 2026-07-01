import React from "react";
import { S } from "./styles.js";

export default function HealthcareModal({ allergens, selected, onToggle, onClose }) {
  return (
    <div style={S.modalBg} onClick={onClose}>
      <div style={{ ...S.modal, width: 320 }} onClick={(e) => e.stopPropagation()}>
        <div style={S.modalTitle}>헬스케어 · 알레르기</div>
        <p style={H.desc}>
          해당되는 항목을 선택하면 펫이 위험한 음식을 추천과 룰렛에서 자동으로 걸러줘요.
        </p>

        <div style={H.grid}>
          {Object.entries(allergens).map(([key, label]) => {
            const active = selected.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onToggle(key)}
                style={{ ...H.item, ...(active ? H.itemOn : null) }}
              >
                {active ? "✓ " : ""}{label}
              </button>
            );
          })}
        </div>

        <div style={H.summary}>
          {selected.length
            ? `알레르기 ON · ${selected.map((key) => allergens[key]).join(", ")} 제외 중`
            : "선택 없음 · 알레르기 OFF"}
        </div>

        <button style={{ ...S.modalPrimary, width: "100%", marginTop: 12 }} onClick={onClose}>
          완료
        </button>
      </div>
    </div>
  );
}

const H = {
  desc: { fontSize: 12.5, color: "#64748b", lineHeight: 1.5, marginBottom: 14, textAlign: "center" },
  grid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 14 },
  item: { fontSize: 13, fontWeight: 600, padding: "10px 6px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", color: "#475569", cursor: "pointer", fontFamily: "inherit" },
  itemOn: { background: "#FF5A5F", borderColor: "#FF5A5F", color: "#fff", fontWeight: 700 },
  summary: { fontSize: 12, fontWeight: 700, textAlign: "center", color: "#0e7490", background: "#ecfeff", border: "1px solid #cffafe", borderRadius: 10, padding: "8px" },
};
