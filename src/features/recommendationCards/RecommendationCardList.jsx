import React from "react";
import RecommendationCard from "./RecommendationCard.jsx";

export default function RecommendationCardList({ state, onRequest, onOpen, hasAllergies }) {
  return <section style={L.wrap} aria-live="polite" aria-label="FoodPet 메뉴 추천">
    <div style={L.head}><div><strong>오늘 뭐 먹지?</strong><div style={L.sub}>포리가 최대 3개만 골라드려요.</div></div><button style={L.request} onClick={onRequest} disabled={state.status === "loading"}>{state.status === "loading" ? "추천 준비 중…" : state.cards.length ? "다시 추천" : "메뉴 추천받기"}</button></div>
    {state.status === "loading" && <div style={L.info}>안전한 메뉴 후보를 확인하고 있어요.</div>}
    {state.status === "error" && <div style={L.info}>AI 연결이 원활하지 않아 규칙 기반 추천을 준비했어요.</div>}
    {state.status === "empty" && <div style={L.info}>현재 조건에 맞는 메뉴를 찾지 못했어요.<br />알레르기 설정이나 음식 조건을 확인한 뒤 다시 시도해 주세요.</div>}
    {state.cards.length > 0 && <div style={L.list}>{state.cards.map((card) => <RecommendationCard key={card.menuId} card={card} onOpen={onOpen} />)}</div>}
    {state.cards.length > 0 && state.cards.length < 3 && <div style={L.info}>안전 조건에 맞는 후보만 보여드렸어요.</div>}
    {hasAllergies && <div style={L.safety}>등록한 알레르기 정보를 기준으로 후보를 제외했어요. 주문 전 음식점의 상세 원재료 정보를 다시 확인해 주세요.</div>}
  </section>;
}
const L = { wrap: { background: "#fff", marginTop: 8, padding: "14px 16px" }, head: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, color: "#1e293b" }, sub: { marginTop: 3, fontSize: 11, color: "#64748b" }, request: { minHeight: 38, border: "none", borderRadius: 10, padding: "0 12px", background: "#FA0050", color: "#fff", fontSize: 11.5, fontWeight: 800, cursor: "pointer" }, list: { display: "grid", gap: 8, marginTop: 11 }, info: { marginTop: 10, padding: 10, borderRadius: 10, background: "#f8fafc", color: "#64748b", fontSize: 11.5, lineHeight: 1.5 }, safety: { marginTop: 9, fontSize: 10.5, lineHeight: 1.45, color: "#64748b" } };
