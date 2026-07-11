import React, { useState } from "react";
import PostDeliveryFeedbackCard from "../postDeliveryFeedback/PostDeliveryFeedbackCard.jsx";

export default function DeliveryWaitingCard({ pet }) {
  const delivery = pet.delivery;
  const [text, setText] = useState("");
  if (!delivery || delivery.state.deliveryStatus === "idle") return null;
  const { deliveryStatus: status } = delivery.state;
  const send = async () => {
    const value = text.trim(); if (!value) return;
    setText(""); await pet.handleUtterance(value);
  };
  return (
    <section style={C.card} aria-label="배달 대기 상태">
      <div style={C.head}><strong>{status === "delivered" ? "✅ 배달 완료" : status === "preparing" ? "👩‍🍳 주문 준비 중" : "🛵 배달 중"}</strong><span style={C.demo}>DEMO</span></div>
      {status === "preparing" && <>
        <p style={C.text}>주문이 접수됐어요. 가게에서 음식을 준비하고 있어요.<br />예상 도착까지 약 {delivery.deliveryMinutes ?? 30}분</p>
        <button style={C.subButton} onClick={delivery.beginDelivery}>배달 시작으로 전환 (DEMO)</button>
      </>}
      {status === "delivering" && !delivery.canChat && !delivery.state.chatEndedAt && <>
        <p style={C.text}>예상 남은 시간 약 {delivery.deliveryMinutes ?? 0}분</p>
        <div style={C.prompt}><strong>포리와 함께 기다릴까요?</strong><br /><span>포리는 FoodPet의 AI 마스코트예요. 짧은 텍스트 대화만 제공해요.</span></div>
        <div style={C.actions}><button style={C.button} onClick={delivery.optIn}>대화 시작</button><button style={C.subButton} onClick={delivery.decline}>사용하지 않기</button></div>
      </>}
      {status === "delivering" && !delivery.canChat && delivery.state.chatEndedAt && <>
        <p style={C.text}>{delivery.state.chatStartedAt ? "대화는 여기까지예요. 주문 상태는 계속 확인할 수 있어요." : `예상 남은 시간 약 ${delivery.deliveryMinutes ?? 0}분 · AI 대화를 사용하지 않고 있어요.`}</p>
        <button style={C.subButton} onClick={delivery.complete}>배달 완료로 전환 (DEMO)</button>
      </>}
      {status === "delivering" && delivery.canChat && <>
        <p style={C.text}>예상 배달 {delivery.deliveryMinutes ?? 0}분 · 대화 가능 약 {delivery.chatMinutes}분<br />포리는 FoodPet의 AI 마스코트예요.</p>
        <div style={C.inputRow}><input style={C.input} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="짧은 음식 이야기를 입력해 주세요" /><button style={C.send} onClick={send}>전송</button></div>
        <div style={C.actions}><button style={C.subButton} onClick={delivery.optOut}>대화 종료</button><button style={C.subButton} onClick={delivery.complete}>배달 완료로 전환 (DEMO)</button></div>
      </>}
      {status === "delivered" && <>
        <p style={C.text}>대화 세션이 종료됐어요. 주문 내역에서 주문을 확인할 수 있어요.</p>
        <PostDeliveryFeedbackCard submittedEvent={pet.feedbackEventForActiveOrder} onSubmit={pet.submitPostDeliveryFeedback} />
      </>}
    </section>
  );
}

const C = {
  card: { position: "absolute", left: 10, right: 10, bottom: 72, zIndex: 17, maxHeight: 650, overflowY: "auto", padding: 14, borderRadius: 16, background: "#fff", border: "1px solid #e5e7eb", boxShadow: "0 12px 30px rgba(15,23,42,.18)", fontFamily: "inherit" },
  head: { display: "flex", justifyContent: "space-between", color: "#1f2937", fontSize: 14 }, demo: { fontSize: 9, color: "#64748b", background: "#f1f5f9", padding: "3px 6px", borderRadius: 6 },
  text: { margin: "8px 0", fontSize: 12, color: "#64748b", lineHeight: 1.55 }, prompt: { padding: 10, background: "#FFF1F5", borderRadius: 10, fontSize: 11.5, color: "#475569", lineHeight: 1.5 },
  actions: { display: "flex", gap: 7, marginTop: 9 }, button: { flex: 1, minHeight: 38, border: "none", borderRadius: 10, background: "#FA0050", color: "#fff", fontWeight: 800, cursor: "pointer" },
  subButton: { flex: 1, minHeight: 38, border: "1px solid #e2e8f0", borderRadius: 10, background: "#fff", color: "#475569", fontWeight: 700, cursor: "pointer" },
  inputRow: { display: "flex", gap: 6 }, input: { flex: 1, minWidth: 0, border: "1px solid #e2e8f0", borderRadius: 10, padding: "9px 10px", fontSize: 12 }, send: { border: "none", borderRadius: 10, background: "#FA0050", color: "#fff", padding: "0 13px", fontWeight: 800 },
};
