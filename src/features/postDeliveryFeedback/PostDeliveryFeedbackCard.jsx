import React, { useState } from "react";
import { FEEDBACK_XP, FOOD_ATTRIBUTES } from "./feedbackEngine.js";

const SAT = [["very_satisfied", "아주 만족"], ["satisfied", "만족"], ["neutral", "보통"], ["disappointed", "아쉬움"]];
const REORDER = [["yes", "다시 주문하고 싶어요"], ["maybe", "상황에 따라 주문할 것 같아요"], ["no", "다시 주문하지 않을 것 같아요"]];
const ATTR_LABEL = { warm: "따뜻했어요", cool: "시원했어요", filling: "든든했어요", light: "가벼웠어요", spicy: "매콤했어요", mild: "순했어요", familiar: "익숙한 맛이었어요", new: "새로운 맛이었어요" };

export default function PostDeliveryFeedbackCard({ submittedEvent, onSubmit }) {
  const [satisfaction, setSatisfaction] = useState(null);
  const [reorderIntent, setReorderIntent] = useState(null);
  const [attributes, setAttributes] = useState([]);
  const [skipped, setSkipped] = useState(false);
  if (submittedEvent) return <div style={F.done}><strong>{submittedEvent.recordDeleted ? "피드백 기록이 삭제됐어요." : "피드백이 저장됐어요."}</strong><br />성장 포인트 {submittedEvent.xpGranted}P는 유지돼요.{!submittedEvent.recordDeleted && " 다음 추천을 위한 요약에 참고할게요."}</div>;
  if (skipped) return <div style={F.done}>지금은 건너뛰었어요. 주문 내역은 그대로 이용할 수 있어요.</div>;
  const toggle = (id) => setAttributes((prev) => prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]);
  return <div style={F.wrap}>
    <strong>이번 메뉴는 어땠나요?</strong>
    <p style={F.help}>짧게 알려주면 다음 추천에 참고할게요. 건너뛰어도 괜찮아요.</p>
    <div style={F.label}>만족도 · 필수</div><div style={F.grid}>{SAT.map(([id, label]) => <button key={id} style={{ ...F.choice, ...(satisfaction === id ? F.on : {}) }} onClick={() => setSatisfaction(id)}>{label}</button>)}</div>
    <div style={F.label}>다시 주문할 의향 · 선택</div><div style={F.stack}>{REORDER.map(([id, label]) => <button key={id} style={{ ...F.choice, ...(reorderIntent === id ? F.on : {}) }} onClick={() => setReorderIntent(id)}>{label}</button>)}</div>
    <div style={F.label}>음식 느낌 · 복수 선택 가능</div><div style={F.grid}>{FOOD_ATTRIBUTES.map((id) => <button key={id} style={{ ...F.choice, ...(attributes.includes(id) ? F.on : {}) }} onClick={() => toggle(id)}>{ATTR_LABEL[id]}</button>)}</div>
    <div style={F.actions}><button style={{ ...F.submit, ...(!satisfaction ? F.disabled : {}) }} disabled={!satisfaction} onClick={() => onSubmit({ satisfaction, reorderIntent, attributes })}>피드백 보내기 · {FEEDBACK_XP}P</button><button style={F.skip} onClick={() => setSkipped(true)}>건너뛰기</button></div>
  </div>;
}

const F = {
  wrap: { marginTop: 9, fontSize: 12, color: "#334155" }, help: { margin: "5px 0 8px", color: "#64748b", lineHeight: 1.4 }, label: { margin: "9px 0 5px", fontSize: 10.5, fontWeight: 800, color: "#64748b" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }, stack: { display: "grid", gap: 5 }, choice: { minHeight: 34, border: "1px solid #e2e8f0", borderRadius: 9, background: "#fff", color: "#475569", fontSize: 10.5, fontWeight: 700 }, on: { borderColor: "#FA0050", color: "#FA0050", background: "#FFF1F5" },
  actions: { display: "flex", gap: 6, marginTop: 10 }, submit: { flex: 2, minHeight: 38, border: "none", borderRadius: 10, background: "#FA0050", color: "#fff", fontWeight: 800 }, disabled: { background: "#e2e8f0", color: "#94a3b8" }, skip: { flex: 1, border: "1px solid #e2e8f0", borderRadius: 10, background: "#fff", color: "#64748b", fontWeight: 700 }, done: { marginTop: 8, padding: 11, borderRadius: 10, background: "#FFF1F5", color: "#475569", fontSize: 11.5, lineHeight: 1.55 },
};
