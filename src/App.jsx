import React, { useState } from "react";
import YogiyoDemo from "./components/YogiyoDemo.jsx";
import PetSpace from "./components/PetSpace.jsx";
import RoomDecorPage from "./features/roomDecor/RoomDecorPage.jsx";
import { KEYFRAMES } from "./components/styles.js";
import { usePetBrain } from "./hooks/usePetBrain.js";
import { useRoomDecor } from "./features/roomDecor/useRoomDecor.js";
import { useProactiveTalk } from "./features/proactiveTalk/useProactiveTalk.js";
import { useMealGreeting } from "./features/mealGreeting/useMealGreeting.js";
import PersonalizationPrivacyPanel from "./features/privacy/PersonalizationPrivacyPanel.jsx";

export default function App() {
  const [view, setView] = useState("yogiyo");
  const [petOut, setPetOut] = useState(true);
  const pet = usePetBrain();
  const decor = useRoomDecor();

  useProactiveTalk(pet);
  useMealGreeting(pet);

  return (
    <div style={root}>
      <style>{KEYFRAMES}</style>
      <div style={tabs}>
        <button style={tab(view === "yogiyo")} onClick={() => setView("yogiyo")}>요기요 화면</button>
        <button style={tab(view === "dash" || view === "decor")} onClick={() => setView("dash")}>펫 대시보드</button>
      </div>

      {view === "yogiyo" && (
        <YogiyoDemo pet={pet} petOut={petOut} onSendHome={() => setPetOut(false)} onCallOut={() => setPetOut(true)} />
      )}
      {view === "dash" && (
        <PetSpace
          pet={pet}
          decor={decor}
          onOpenDecor={() => setView("decor")}
          onGoToYogiyo={() => setView("yogiyo")}
          onSendOut={() => {
            setPetOut(true);
            setView("yogiyo");
          }}
        />
      )}
      {view === "decor" && <RoomDecorPage decor={decor} onBack={() => setView("dash")} />}
      <PersonalizationPrivacyPanel pet={pet} />
    </div>
  );
}

const root = {
  minHeight: "100vh",
  background: "#0f172a",
  padding: "16px 0 32px",
  fontFamily: "Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', -apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif",
};

const tabs = { display: "flex", gap: 8, justifyContent: "center", marginBottom: 16 };

const tab = (active) => ({
  fontSize: 13,
  fontWeight: 700,
  border: "1px solid " + (active ? "#FA0050" : "rgba(255,255,255,0.15)"),
  background: active ? "#FA0050" : "rgba(255,255,255,0.05)",
  color: active ? "#fff" : "#cbd5e1",
  padding: "9px 16px",
  borderRadius: 20,
  cursor: "pointer",
});
