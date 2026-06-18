import React, { useState, useRef } from "react";
import YogiyoScreen from "./YogiyoScreen.jsx";
import PetCharacter from "./PetCharacter.jsx";
import RouletteModal from "./RouletteModal.jsx";
import HealthcareModal from "./HealthcareModal.jsx";
import { voiceOn } from "../hooks/usePetBrain.js";
import { FEATURES } from "../config.js";

// 포인터 화면좌표가 특정 엘리먼트 영역 안에 있는지
function pointInEl(pt, el) {
  if (!pt || !el) return false;
  const r = el.getBoundingClientRect();
  return pt.x >= r.left && pt.x <= r.right && pt.y >= r.top && pt.y <= r.bottom;
}

/* ============================================================================
   YogiyoDemo — 요기요 더미 화면 위에 펫이 떠다니는 데모
   ----------------------------------------------------------------------------
   같은 펫 두뇌(usePetBrain)를 쓰되, 배경을 코지룸이 아닌 요기요 화면으로 둠.
   펫은 화면 위를 자유롭게 로밍하고, 아래 요기요 화면은 그대로 스크롤됩니다.
============================================================================ */
const NAV = [
  { i: "🏠", n: "홈", active: true }, { i: "％", n: "할인/혜택" },
  { i: "📋", n: "주문내역" }, { i: "♡", n: "찜" }, { i: "👤", n: "마이요기요" },
];

export default function YogiyoDemo({ pet, petOut, onSendHome, onCallOut }) {
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [overHome, setOverHome] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const homeRef = useRef(null);

  const w = pet.context?.weather;
  const ctxText = !w || w.loading ? "날씨…" : `${pet.context.time?.label ?? ""} ${w.emoji}${w.temp != null ? ` ${w.temp}°` : ""}`;

  return (
    <>
      <div style={P.phone}>
        {/* 광주 가게 리스트 (스크롤됨) — 펫이 룰렛으로 보고 있는 가게는 강조 */}
        <YogiyoScreen highlightShopIds={pet.roulettePool ? pet.roulettePool.pool.map((f) => f.shopId) : []} />

        {/* 집으로 돌려보내기 드롭존 (펫이 나와 드래그 중일 때만) */}
        {petOut && (
          <div
            ref={homeRef}
            style={{
              ...P.homeZone,
              opacity: dragging ? 1 : 0,
              transform: overHome ? "scale(1.12)" : dragging ? "scale(1)" : "scale(0.85)",
              ...(overHome ? P.homeZoneActive : {}),
            }}
          >
            <div style={{ fontSize: 26 }}>🏠</div>
            <div style={{ fontSize: 10, marginTop: 2, lineHeight: 1.3, textAlign: "center" }}>집으로<br />돌려보내기</div>
          </div>
        )}

        {/* 펫 오버레이 (나와 있을 때만 화면 위를 떠다님) */}
        {petOut && (
          <PetCharacter
            stats={pet.stats}
            flash={pet.flash}
            bubble={pet.bubble}
            listening={pet.listening}
            roaming={FEATURES.roaming}
            voiceEnabled={voiceOn}
            onTap={pet.handleTap}
            onStartVoice={pet.startVoice}
            onDragStart={() => setDragging(true)}
            onDragMove={(pt) => setOverHome(pointInEl(pt, homeRef.current))}
            onDragEnd={(pt) => {
              const home = pointInEl(pt, homeRef.current);
              setDragging(false);
              setOverHome(false);
              if (home && onSendHome) onSendHome(); // 펫만 집으로, 화면은 그대로
            }}
          />
        )}

        {/* 펫이 집에 있을 때: 다시 불러내기 버튼 */}
        {!petOut && (
          <button style={P.callBtn} onClick={onCallOut}>🐾 펫 불러내기</button>
        )}

        {/* 펫이 자동 파악한 시간·날씨 칩 (+ 가드레일 표시) */}
        <div style={P.ctxFloat}>
          🐾 {ctxText}{pet.allergies.length > 0 && <span> · 🛡️{pet.allergies.length}</span>}
        </div>

        {/* 시연용 컨트롤 바 (반투명, 탭바 위) */}
        <div style={P.demoBar}>
          <span style={P.demoTag}>DEMO</span>
          <button style={P.demoBtn} onClick={() => pet.simulateOrder()}>＋주문</button>
          <button style={P.chip} onClick={() => setHealthOpen(true)}>🏥</button>
          {["우울해", "룰렛"].map((c) => (
            <button key={c} style={P.chip} onClick={() => pet.handleUtterance(c)}>{c}</button>
          ))}
          <input
            style={P.input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) { pet.handleUtterance(text); setText(""); } }}
            placeholder="펫에게 말 걸기…"
          />
        </div>

        {/* 요기요 하단 탭바 */}
        <div style={P.nav}>
          {NAV.map((n) => (
            <div key={n.n} style={{ ...P.navItem, color: n.active ? "#FF5A5F" : "#94a3b8" }}>
              <div style={{ fontSize: 20 }}>{n.i}</div>
              <div style={{ fontSize: 10, fontWeight: n.active ? 700 : 500 }}>{n.n}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 헬스케어(알레르기) 모달 */}
      {healthOpen && (
        <HealthcareModal
          allergens={pet.ALLERGENS}
          selected={pet.allergies}
          onToggle={pet.toggleAllergy}
          onClose={() => setHealthOpen(false)}
        />
      )}

      {/* 룰렛 모달 — 펫이 룰렛 가장자리에서 공감 */}
      {FEATURES.roulette && pet.roulettePool && (
        <RouletteModal
          pool={pet.roulettePool.pool}
          intro={pet.roulettePool.intro}
          stats={pet.stats}
          onClose={() => pet.setRoulettePool(null)}
          onPick={(food) => {
            pet.simulateOrder(food);
            pet.setRoulettePool(null);
            pet.setBubble({ text: `${food.name} 좋은 선택! 잘 먹고 와 😋` });
          }}
        />
      )}
    </>
  );
}

const P = {
  phone: { width: 390, height: 780, position: "relative", borderRadius: 28, overflow: "hidden", background: "#fff", boxShadow: "0 20px 50px rgba(0,0,0,0.4)", margin: "0 auto" },
  demoBar: { position: "absolute", left: 8, right: 8, bottom: 70, zIndex: 15, display: "flex", alignItems: "center", gap: 6, background: "rgba(15,23,42,0.82)", backdropFilter: "blur(8px)", borderRadius: 14, padding: "8px 10px" },
  demoTag: { fontSize: 9, fontWeight: 800, color: "#fff", background: "#FF5A5F", padding: "3px 6px", borderRadius: 5 },
  demoBtn: { fontSize: 11, fontWeight: 700, border: "none", background: "#fff", color: "#0f172a", padding: "6px 9px", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap" },
  chip: { fontSize: 11, fontWeight: 600, border: "1px solid rgba(255,255,255,0.25)", background: "rgba(255,255,255,0.08)", color: "#fff", padding: "6px 9px", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap" },
  input: { flex: 1, minWidth: 60, border: "none", borderRadius: 8, padding: "7px 10px", fontSize: 12, outline: "none" },
  nav: { position: "absolute", left: 0, right: 0, bottom: 0, height: 64, zIndex: 20, background: "#fff", borderTop: "1px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-around", paddingBottom: 4 },
  navItem: { textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 },

  homeZone: {
    position: "absolute", top: 14, left: 14, zIndex: 30, width: 96, height: 96, borderRadius: 22,
    border: "2px dashed rgba(255,90,95,0.85)", background: "rgba(255,241,241,0.94)", color: "#FF5A5F",
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
    fontWeight: 800, pointerEvents: "none", transition: "opacity 0.2s, transform 0.2s, background 0.2s",
    boxShadow: "0 10px 24px rgba(0,0,0,0.18)",
  },
  homeZoneActive: { background: "#FF5A5F", color: "#fff", border: "2px solid #fff" },

  ctxFloat: {
    position: "absolute", top: 44, right: 12, zIndex: 16, pointerEvents: "none",
    fontSize: 11, fontWeight: 700, color: "#fff", background: "rgba(15,23,42,0.55)",
    backdropFilter: "blur(6px)", padding: "5px 10px", borderRadius: 14,
  },
  callBtn: {
    position: "absolute", left: "50%", bottom: 124, transform: "translateX(-50%)", zIndex: 16,
    border: "none", background: "#FF5A5F", color: "#fff", fontWeight: 800, fontSize: 14,
    padding: "12px 22px", borderRadius: 24, cursor: "pointer", boxShadow: "0 10px 24px rgba(255,90,95,0.45)",
  },
};
