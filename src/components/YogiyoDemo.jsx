import React, { useState } from "react";
import YogiyoScreen from "./YogiyoScreen.jsx";
import PetCharacter from "./PetCharacter.jsx";
import RouletteModal from "./RouletteModal.jsx";
import { usePetBrain, voiceOn } from "../hooks/usePetBrain.js";
import { FEATURES } from "../config.js";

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

export default function YogiyoDemo() {
  const pet = usePetBrain();
  const [text, setText] = useState("");

  return (
    <>
      <div style={P.phone}>
        {/* 더미 배경 (스크롤됨) */}
        <YogiyoScreen />

        {/* 펫 오버레이 (화면 위를 떠다님) */}
        <PetCharacter
          stats={pet.stats}
          flash={pet.flash}
          bubble={pet.bubble}
          listening={pet.listening}
          roaming={FEATURES.roaming}
          voiceEnabled={voiceOn}
          onTap={pet.handleTap}
          onStartVoice={pet.startVoice}
        />

        {/* 시연용 컨트롤 바 (반투명, 탭바 위) */}
        <div style={P.demoBar}>
          <span style={P.demoTag}>DEMO</span>
          <button style={P.demoBtn} onClick={() => pet.simulateOrder()}>＋주문(성장)</button>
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

      {/* 룰렛 모달 */}
      {FEATURES.roulette && pet.roulettePool && (
        <RouletteModal
          pool={pet.roulettePool}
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
};
