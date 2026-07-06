import React, { useState, useRef, useEffect } from "react";
import YogiyoScreen from "./YogiyoScreen.jsx";
import PetCharacter from "./PetCharacter.jsx";
import RouletteModal from "./RouletteModal.jsx";
import { voiceOn } from "../hooks/usePetBrain.js";
import { FEATURES } from "../config.js";
import MoodPicker from "../features/moodInput/MoodPicker.jsx";

/* ============================================================================
   YogiyoDemo — 폰 프레임 + 요기요 앱(YogiyoScreen 라우터) + 펫 오버레이.
   하단 네비는 실앱 형식으로 YogiyoScreen 내부로 이동. 데모 조작 바는
   실앱 화면을 가리지 않게 접을 수 있다(🛠 토글).
============================================================================ */

function pointInEl(pt, el) {
  if (!pt || !el) return false;
  const rect = el.getBoundingClientRect();
  return pt.x >= rect.left && pt.x <= rect.right && pt.y >= rect.top && pt.y <= rect.bottom;
}

export default function YogiyoDemo({ pet, petOut, onSendHome, onCallOut }) {
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [overHome, setOverHome] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false); // 실앱 화면 우선 — 기본 접힘
  const homeRef = useRef(null);

  const submitText = () => {
    if (!text.trim()) return;
    pet.handleUtterance(text);
    setText("");
  };

  // + 주문 즉시 피드백(P1-3)
  const [orderToast, setOrderToast] = useState(null);
  const orderToastTimer = useRef(null);
  useEffect(() => () => clearTimeout(orderToastTimer.current), []);
  const handleDemoOrder = () => {
    const o = pet.simulateOrder();
    if (!o) return;
    setOrderToast(`✅ 주문 기록됨 · ${o.name} · +${o.kcal}kcal (대시보드 반영)`);
    clearTimeout(orderToastTimer.current);
    orderToastTimer.current = setTimeout(() => setOrderToast(null), 2600);
  };

  return (
    <>
      <div style={P.phone}>
        <YogiyoScreen pet={pet} />

        {petOut && (
          <div
            ref={homeRef}
            style={{
              ...P.homeZone,
              opacity: dragging ? 1 : 0,
              transform: overHome ? "scale(1.12)" : dragging ? "scale(1)" : "scale(0.85)",
              ...(overHome ? P.homeZoneActive : null),
            }}
          >
            <div style={{ fontSize: 26 }}>⌂</div>
            <div style={{ fontSize: 10, marginTop: 2, lineHeight: 1.3, textAlign: "center" }}>
              집으로<br />보내기
            </div>
          </div>
        )}

        {petOut && (
          <PetCharacter
            stats={pet.stats}
            flash={pet.flash}
            bubble={pet.bubble}
            listening={pet.listening || pet.voiceChat}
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
              if (home && onSendHome) onSendHome();
            }}
          />
        )}

        {!petOut && (
          <button style={P.callBtn} onClick={onCallOut}>펫 불러오기</button>
        )}

        {/* 데모 조작 — 접이식(실앱 화면을 가리지 않게) */}
        {demoOpen ? (
          <div style={P.demoBar}>
            <span style={P.demoTag}>DEMO</span>
            <button style={P.demoBtn} onClick={handleDemoOrder}>+ 주문</button>
            <MoodPicker mood={pet.mood} onPick={pet.selectMood} />
            <button style={P.chip} onClick={() => pet.handleUtterance("룰렛")}>룰렛</button>
            <input
              style={P.input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") submitText(); }}
              placeholder="펫에게 말 걸기"
            />
            <button style={P.chip} onClick={() => setDemoOpen(false)} aria-label="데모 바 접기">▾</button>
          </div>
        ) : (
          <button style={P.demoFab} onClick={() => setDemoOpen(true)} aria-label="데모 조작 열기">🛠</button>
        )}

        {orderToast && <div style={P.orderToast}>{orderToast}</div>}
      </div>

      {FEATURES.roulette && pet.roulettePool && (
        <RouletteModal
          pool={pet.roulettePool.pool}
          intro={pet.roulettePool.intro}
          reason={pet.roulettePool.reason}
          allergyExcluded={pet.roulettePool.allergyExcluded}
          allergyDetail={pet.roulettePool.allergyDetail}
          stats={pet.stats}
          allergies={pet.allergies}
          allergens={pet.ALLERGENS}
          onToggleAllergy={pet.toggleAllergy}
          onClose={() => pet.setRoulettePool(null)}
          onPick={(food) => {
            pet.simulateOrder(food);
            pet.setRoulettePool(null);
            pet.setBubble({ text: `${food.name} 좋아! 선택했어. 맛있게 먹고 와` });
          }}
        />
      )}
    </>
  );
}

const P = {
  phone: { width: 390, height: 780, position: "relative", borderRadius: 28, overflow: "hidden", background: "#fff", boxShadow: "0 20px 50px rgba(0,0,0,0.4)", margin: "0 auto", WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none" },
  demoBar: { position: "absolute", left: 8, right: 8, bottom: 70, zIndex: 18, display: "flex", alignItems: "center", gap: 6, background: "rgba(15,23,42,0.82)", backdropFilter: "blur(8px)", borderRadius: 14, padding: "8px 10px" },
  demoTag: { fontSize: 9, fontWeight: 800, color: "#fff", background: "#FA0050", padding: "3px 6px", borderRadius: 5 },
  demoFab: { position: "absolute", left: 10, bottom: 74, zIndex: 18, width: 40, height: 40, borderRadius: "50%", border: "none", background: "rgba(15,23,42,0.82)", color: "#fff", fontSize: 16, cursor: "pointer", boxShadow: "0 8px 20px rgba(0,0,0,0.3)" },
  orderToast: {
    position: "absolute", left: "50%", bottom: 128, transform: "translateX(-50%)", zIndex: 25,
    background: "rgba(15,23,42,0.92)", color: "#fff", fontSize: 12.5, fontWeight: 700,
    padding: "9px 14px", borderRadius: 12, whiteSpace: "nowrap",
    boxShadow: "0 8px 24px rgba(0,0,0,0.3)", pointerEvents: "none",
  },
  demoBtn: { fontSize: 11, fontWeight: 700, border: "none", background: "#fff", color: "#0f172a", padding: "6px 9px", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit" },
  chip: { fontSize: 11, fontWeight: 600, border: "1px solid rgba(255,255,255,0.25)", background: "rgba(255,255,255,0.08)", color: "#fff", padding: "6px 9px", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit" },
  input: { flex: 1, minWidth: 60, border: "none", borderRadius: 8, padding: "7px 10px", fontSize: 12, outline: "none", WebkitUserSelect: "text", userSelect: "text" },
  homeZone: {
    position: "absolute", top: 14, left: 14, zIndex: 30, width: 96, height: 96, borderRadius: 22,
    border: "2px dashed rgba(250,0,80,0.85)", background: "rgba(255,241,245,0.94)", color: "#FA0050",
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
    fontWeight: 800, pointerEvents: "none", transition: "opacity 0.2s, transform 0.2s, background 0.2s",
    boxShadow: "0 10px 24px rgba(0,0,0,0.18)",
  },
  homeZoneActive: { background: "#FA0050", color: "#fff", border: "2px solid #fff" },
  callBtn: {
    position: "absolute", left: "50%", bottom: 124, transform: "translateX(-50%)", zIndex: 16,
    border: "none", background: "#FA0050", color: "#fff", fontWeight: 800, fontSize: 14,
    padding: "12px 22px", borderRadius: 24, cursor: "pointer", boxShadow: "0 10px 24px rgba(250,0,80,0.45)",
    fontFamily: "inherit",
  },
};
