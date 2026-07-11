import React from "react";
import { CHECK_IN_XP } from "./dailyCheckInEngine.js";

export default function DailyCheckInCard({ checkIn, onClaim, onFeed }) {
  const { state, status } = checkIn;
  return (
    <section style={C.card} aria-label="일일 출석 먹이">
      <div style={C.head}><strong>🍚 오늘의 먹이</strong><span style={C.streak}>함께한 날 {state.currentStreak}일</span></div>
      {status === "available" && <>
        <p style={C.text}>하루 한 번 무료 기본 먹이를 받을 수 있어요. 하루 쉬어도 괜찮아요.</p>
        <button style={C.button} onClick={onClaim}>오늘의 먹이 받기</button>
      </>}
      {status === "claimed" && <>
        <p style={C.text}>오늘 출석 완료 · 기본 먹이 1개 보유 중<br />포리에게 주면 성장 포인트 {CHECK_IN_XP}P를 받아요.</p>
        <button style={C.button} onClick={onFeed}>포리에게 먹이 주기</button>
      </>}
      {status === "used" && <>
        <p style={C.text}>오늘 출석 완료 · 오늘의 먹이 사용 완료<br />내일 새로운 먹이가 준비돼요.</p>
        <div style={C.done}>오늘은 이미 함께 성장했어요.</div>
      </>}
    </section>
  );
}

const C = {
  card: { marginBottom: 8, padding: 14, background: "#fff", border: "1px solid #eef2f7", borderRadius: 16, boxShadow: "0 8px 22px rgba(15,23,42,0.06)" },
  head: { display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, color: "#1e293b" },
  streak: { fontSize: 10.5, color: "#64748b", fontWeight: 700 },
  text: { margin: "8px 0 10px", fontSize: 11.5, lineHeight: 1.55, color: "#64748b" },
  button: { width: "100%", minHeight: 42, border: "none", borderRadius: 12, background: "#FA0050", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" },
  done: { padding: "10px 12px", borderRadius: 12, background: "#FFF1F5", color: "#FA0050", fontSize: 11.5, fontWeight: 800, textAlign: "center" },
};
