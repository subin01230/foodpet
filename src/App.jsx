import React, { useState } from "react";
import YogiyoDemo from "./components/YogiyoDemo.jsx";
import PetSpace from "./components/PetSpace.jsx";
import { KEYFRAMES } from "./components/styles.js";

export default function App() {
  const [view, setView] = useState("yogiyo");
  return (
    <div style={root}>
      <style>{KEYFRAMES}</style>
      <div style={tabs}>
        <button style={tab(view === "yogiyo")} onClick={() => setView("yogiyo")}>🍔 요기요 화면</button>
        <button style={tab(view === "dash")} onClick={() => setView("dash")}>📊 펫 대시보드</button>
      </div>
      {view === "yogiyo" ? <YogiyoDemo /> : <PetSpace />}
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
