import React, { useState } from "react";
import YogiyoDemo from "./components/YogiyoDemo.jsx";
import PetSpace from "./components/PetSpace.jsx";
import { KEYFRAMES } from "./components/styles.js";
import { usePetBrain } from "./hooks/usePetBrain.js";
import { useProactiveTalk } from "./features/proactiveTalk/useProactiveTalk.js";
import { useMealGreeting } from "./features/mealGreeting/useMealGreeting.js";

export default function App() {
  const [view, setView] = useState("yogiyo");   // 보고 있는 화면
  const [petOut, setPetOut] = useState(true);    // 펫이 요기요 화면에 나와 있는지
  // 펫 두뇌는 한 번만 — 두 화면이 같은 펫(성장/주문/대화 상태)을 공유한다.
  // (대시보드엔 펫이 항상 있고, 요기요 화면엔 petOut 일 때만 나온다.)
  const pet = usePetBrain();
  useProactiveTalk(pet); // 1~5분 랜덤 능동 발화 (두 화면 공통)
  useMealGreeting(pet);  // 앱 진입 시 끼니 시간대면 식사 인사

  return (
    <div style={root}>
      <style>{KEYFRAMES}</style>
      <div style={tabs}>
        <button style={tab(view === "yogiyo")} onClick={() => setView("yogiyo")}>🍔 요기요 화면</button>
        <button style={tab(view === "dash")} onClick={() => setView("dash")}>📊 펫 대시보드</button>
      </div>
      {view === "yogiyo"
        ? <YogiyoDemo pet={pet} petOut={petOut} onSendHome={() => setPetOut(false)} onCallOut={() => setPetOut(true)} />
        : <PetSpace pet={pet} onSendOut={() => { setPetOut(true); setView("yogiyo"); }} />}
    </div>
  );
}

const root = {
  minHeight: "100vh",
  background: "#0f172a",
  padding: "16px 0 32px",
  fontFamily: "system-ui, -apple-system, 'Apple SD Gothic Neo', sans-serif",
};
const tabs = { display: "flex", gap: 8, justifyContent: "center", marginBottom: 16 };
const tab = (active) => ({
  fontSize: 13,
  fontWeight: 700,
  border: "1px solid " + (active ? "#FF5A5F" : "rgba(255,255,255,0.15)"),
  background: active ? "#FF5A5F" : "rgba(255,255,255,0.05)",
  color: active ? "#fff" : "#cbd5e1",
  padding: "9px 16px",
  borderRadius: 20,
  cursor: "pointer",
});
