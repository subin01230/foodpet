import React, { useState } from "react";
import { T, YG, won } from "./yogiyoStyles.js";
import { optionPrice } from "./cartUtils.js";

/* ============================================================================
   YogiyoMenuOption — 실앱 메뉴 옵션 화면 (실캡처 5번 기준):
   큰 타일 → 메뉴명/가격/영양 → 추가 옵션 체크박스 → 수량 + "N원 담기" CTA.
   옵션은 시연용 공통 3종(실제 가게 옵션 아님 — sample 표기와 동일 원칙).
============================================================================ */

const DEMO_OPTIONS = [
  { name: "(추가) 곱빼기 · 양 많이", price: 2000 },
  { name: "(추가) 음료 355ml", price: 1500 },
  { name: "(변경) 덜 맵게 조리", price: 0 },
];

export default function YogiyoMenuOption({ shop, menu, onClose, onAdd }) {
  const [qty, setQty] = useState(1);
  const [checked, setChecked] = useState([]);
  if (!menu) return null;

  const toggle = (opt) =>
    setChecked((prev) => (prev.some((o) => o.name === opt.name) ? prev.filter((o) => o.name !== opt.name) : [...prev, opt]));
  const total = ((menu.price ?? 0) + optionPrice(checked)) * qty;

  return (
    <div style={O.overlay}>
      <div style={O.sheet}>
        <div style={O.heroWrap}>
          <div style={YG.tile(shop?.tint, 120)}>{shop?.thumb}</div>
          <button style={O.close} onClick={onClose} aria-label="닫기">×</button>
        </div>

        <div style={{ padding: "14px 18px 0" }}>
          <div style={O.name}>{menu.name}</div>
          <div style={O.price}>{won(menu.price)}원</div>
          <div style={{ ...YG.dim, marginTop: 4, lineHeight: 1.6 }}>
            {menu.kcal}kcal · 탄 {menu.carbs}g · 단 {menu.protein}g · 지 {menu.fat}g
            {menu.sample ? " · 시연용 예시 메뉴" : ""}
          </div>

          <div style={O.optTitle}>추가 옵션 <span style={YG.grayBadge}>시연 공통</span></div>
          {DEMO_OPTIONS.map((opt) => {
            const on = checked.some((o) => o.name === opt.name);
            return (
              <label key={opt.name} style={O.optRow}>
                <span style={{ ...O.checkbox, ...(on ? O.checkboxOn : {}) }}>{on ? "✓" : ""}</span>
                <input type="checkbox" checked={on} onChange={() => toggle(opt)} style={{ display: "none" }} />
                <span style={{ flex: 1, fontSize: 14.5, color: T.textStrong }}>{opt.name}</span>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{opt.price > 0 ? `+${won(opt.price)}원` : "+0원"}</span>
              </label>
            );
          })}
        </div>

        {/* 하단 수량 + 담기 */}
        <div style={O.bottom}>
          <div style={O.stepper}>
            <button style={O.stepBtn} onClick={() => setQty(Math.max(1, qty - 1))} aria-label="수량 줄이기">−</button>
            <span style={{ fontSize: 16, fontWeight: 800, minWidth: 22, textAlign: "center" }}>{qty}</span>
            <button style={O.stepBtn} onClick={() => setQty(qty + 1)} aria-label="수량 늘리기">＋</button>
          </div>
          <button style={{ ...YG.ctaBtn, flex: 1 }} onClick={() => onAdd(menu, qty, checked)}>
            {won(total)}원 담기
          </button>
        </div>
      </div>
    </div>
  );
}

const O = {
  overlay: { position: "absolute", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 22, display: "flex", alignItems: "flex-end" },
  sheet: { width: "100%", maxHeight: "88%", overflowY: "auto", background: T.canvas, borderRadius: "20px 20px 0 0", paddingBottom: 90, position: "relative", animation: "ygSlideUp 0.25s cubic-bezier(0,0,0.2,1)", fontFamily: T.font },
  heroWrap: { position: "relative", display: "flex", justifyContent: "center", paddingTop: 22 },
  close: { position: "absolute", top: 10, right: 12, width: 34, height: 34, borderRadius: "50%", border: "none", background: T.surface, fontSize: 18, cursor: "pointer", fontFamily: "inherit" },
  name: { fontSize: 20, fontWeight: 800, color: T.heading },
  price: { fontSize: 19, fontWeight: 800, color: T.heading, marginTop: 4 },
  optTitle: { fontSize: 16, fontWeight: 800, margin: "20px 0 6px", display: "flex", alignItems: "center", gap: 6 },
  optRow: { display: "flex", alignItems: "center", gap: 10, padding: "12px 0", borderBottom: `1px solid ${T.divider}`, cursor: "pointer" },
  checkbox: { width: 22, height: 22, borderRadius: 6, border: `1.5px solid ${T.tertiary}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: "#fff", flexShrink: 0 },
  checkboxOn: { background: T.heading, border: `1.5px solid ${T.heading}` },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", gap: 10, alignItems: "center", padding: "12px 16px 16px", background: T.canvas, borderTop: `1px solid ${T.divider}`, boxShadow: T.shadowUp },
  stepper: { display: "flex", alignItems: "center", gap: 8, border: `1px solid ${T.divider}`, borderRadius: 12, padding: "9px 12px" },
  stepBtn: { border: "none", background: "transparent", fontSize: 17, fontWeight: 700, cursor: "pointer", color: T.textStrong, width: 22, fontFamily: "inherit" },
};
