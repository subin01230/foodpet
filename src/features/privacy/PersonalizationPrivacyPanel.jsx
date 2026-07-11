import React, { useState } from "react";
import { PERSONALIZATION_RETENTION_DAYS } from "./privacyEngine.js";

export default function PersonalizationPrivacyPanel({ pet }) {
  const privacy = pet.privacy;
  const [details, setDetails] = useState(false);
  const [notice, setNotice] = useState(null);
  if (!privacy?.panelMode) return null;
  const manage = privacy.panelMode === "manage";
  const confirmDelete = (label, action) => { if (window.confirm(`저장된 ${label}을 삭제할까요?\n삭제한 기록은 데모 환경에서 복구할 수 없어요.`)) { action(); setNotice(`${label}을 삭제했어요.`); } };
  const recent = privacy.emotionEvents.at(-1);
  return <div style={P.overlay} onClick={() => privacy.setPanelMode(null)}><section style={P.panel} onClick={(e) => e.stopPropagation()}>
    <div style={P.head}><strong>{manage ? "개인화 데이터 관리" : "감정 기반 추천을 사용할까요?"}</strong><button style={P.close} onClick={() => privacy.setPanelMode(null)}>닫기</button></div>
    <p style={P.text}>선택한 기분과 메뉴 피드백은 음식 추천을 더 잘 맞추는 데 사용돼요.</p>
    <ul style={P.list}><li>의료·심리 진단에는 사용하지 않아요.</li><li>AI 대화 원문은 개인화 기록으로 저장하지 않아요.</li><li>동의하지 않아도 주문과 펫 기능을 이용할 수 있어요.</li><li>기록은 {PERSONALIZATION_RETENTION_DAYS}일 후 자동 삭제돼요.</li></ul>
    <button style={P.detail} onClick={() => setDetails((v) => !v)}>자세히 보기</button>
    {details && <div style={P.detailBox}>저장 항목: 직접 선택한 기분, 감정이 사용된 추천 메뉴 ID, 선택형 식후 피드백. 자유 입력·음성·대화 원문·진단 정보는 저장하지 않으며 언제든 범위별로 삭제할 수 있어요.</div>}
    {!manage && <div style={P.actions}><button style={P.primary} onClick={privacy.allow}>동의하고 사용하기</button><button style={P.secondary} onClick={() => privacy.setPanelMode(null)}>사용하지 않기</button></div>}
    {manage && <>
      <div style={P.status}><b>동의 상태</b><span>{privacy.active ? "감정 기반 추천 사용 중" : "사용하지 않음"}</span><span>동의 일자 {privacy.consent.consentedAt?.slice(0, 10) || "없음"}</span><span>보존 기간 {PERSONALIZATION_RETENTION_DAYS}일</span></div>
      <div style={P.status}><b>저장 데이터</b><span>감정 기록 {privacy.emotionEvents.length}건</span><span>최근 감정 기록 {recent?.createdAt?.slice(0, 10) || "없음"}</span><span>추천 개인화 기록 {privacy.recommendations.length}건</span><span>식후 피드백 {pet.postDeliveryFeedback.events.length}건</span></div>
      {!privacy.active ? <button style={P.primary} onClick={privacy.allow}>동의하고 사용하기</button> : <div style={P.actions}><button style={P.secondary} onClick={() => privacy.withdraw(false)}>동의만 철회</button><button style={P.secondary} onClick={() => privacy.withdraw(true)}>철회 및 감정 기록 삭제</button></div>}
      <div style={P.deleteGrid}>
        <button onClick={() => confirmDelete("감정 기록", privacy.clearEmotion)}>감정 기록 삭제</button>
        <button onClick={() => confirmDelete("추천 개인화 기록", privacy.clearRecommendations)}>추천 기록 삭제</button>
        <button onClick={() => confirmDelete("식후 피드백 기록", pet.clearFeedbackRecords)}>피드백 기록 삭제</button>
        <button onClick={() => confirmDelete("개인화 기록 전체", pet.clearAllPersonalizationRecords)}>전체 기록 삭제</button>
      </div>
      {notice && <div style={{ marginTop: 8, padding: 8, borderRadius: 9, background: "#ecfdf5", color: "#047857", fontSize: 11, fontWeight: 700 }}>{notice}</div>}
      <p style={P.note}>기록을 삭제해도 주문·출석·펫 레벨·이미 받은 XP와 보상은 유지돼요.</p>
    </>}
  </section></div>;
}

const P = {
  overlay: { position: "fixed", inset: 0, zIndex: 100, background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }, panel: { width: 380, maxWidth: "100%", maxHeight: "85vh", overflowY: "auto", background: "#fff", borderRadius: 20, padding: 18, fontFamily: "inherit", color: "#1e293b" },
  head: { display: "flex", justifyContent: "space-between", gap: 10, fontSize: 17 }, close: { border: "none", background: "transparent", color: "#64748b" }, text: { fontSize: 13, lineHeight: 1.5 }, list: { paddingLeft: 20, fontSize: 12, lineHeight: 1.7, color: "#475569" }, detail: { border: "none", background: "transparent", color: "#FA0050", fontWeight: 800 }, detailBox: { marginTop: 7, padding: 10, borderRadius: 10, background: "#f8fafc", fontSize: 11, lineHeight: 1.55 }, actions: { display: "flex", gap: 7, marginTop: 12 }, primary: { width: "100%", minHeight: 42, border: "none", borderRadius: 11, background: "#FA0050", color: "#fff", fontWeight: 800, marginTop: 10 }, secondary: { flex: 1, minHeight: 40, border: "1px solid #e2e8f0", borderRadius: 10, background: "#fff", color: "#475569", fontWeight: 700 }, status: { display: "grid", gap: 4, marginTop: 12, padding: 11, borderRadius: 11, background: "#f8fafc", fontSize: 11.5 }, deleteGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 12 }, note: { fontSize: 10.5, color: "#64748b", lineHeight: 1.5 },
};
