import React, { useState } from "react";

/* 기존 파일 경로를 유지하는 레벨 보상 컬렉션 UI. */
export default function CouponWallet({ rewards = [] }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={WRAP}>
      <button type="button" style={TRIGGER} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span style={LEFT}><span style={ICON}>🏅</span><span style={TITLE}>보상 컬렉션</span></span>
        <span style={RIGHT}>
          <span style={BADGE}>획득 {rewards.length}개</span>
          <span style={{ ...ARROW, transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>⌄</span>
        </span>
      </button>

      <div style={{ ...BODY, maxHeight: open ? 1200 : 0, opacity: open ? 1 : 0 }}>
        <div style={INNER}>
          {rewards.length ? rewards.map((reward) => (
            <article key={reward.id} style={CARD}>
              <div style={CARD_HEAD}>
                <strong style={NAME}>{reward.name}</strong>
                <span style={STATUS}>획득 완료</span>
              </div>
              <div style={CONDITION}>{reward.condition}</div>
              <p style={DESCRIPTION}>{reward.description}</p>
              <div style={META}>
                <span>획득일 {reward.acquiredAt || "기록 없음"}</span>
                <span>{reward.available ? "현재 사용 가능" : "준비 중"}</span>
              </div>
            </article>
          )) : <span style={EMPTY}>조건을 달성하면 정해진 성장 보상이 이곳에 기록돼요.</span>}
        </div>
      </div>
    </div>
  );
}

const WRAP = { background: "#fff", border: "1px solid #eef2f7", borderRadius: 16, boxShadow: "0 8px 22px rgba(15,23,42,0.06)", marginBottom: 8, overflow: "hidden" };
const TRIGGER = { width: "100%", minHeight: 52, border: "none", background: "#fff", padding: "12px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, cursor: "pointer", fontFamily: "inherit", textAlign: "left" };
const LEFT = { display: "flex", alignItems: "center", gap: 8, minWidth: 0 };
const ICON = { width: 26, height: 26, borderRadius: "50%", background: "#FFF1F1", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 13, flex: "0 0 auto" };
const TITLE = { fontSize: 13, fontWeight: 800, color: "#1e293b", lineHeight: 1.25 };
const RIGHT = { display: "flex", alignItems: "center", gap: 8, flex: "0 0 auto" };
const BADGE = { fontSize: 11, fontWeight: 800, color: "#FA0050", background: "#FFF1F1", borderRadius: 12, padding: "4px 8px", whiteSpace: "nowrap" };
const ARROW = { color: "#94a3b8", fontSize: 17, lineHeight: 1, transition: "transform 0.22s ease" };
const BODY = { overflow: "hidden", transition: "max-height 0.28s ease, opacity 0.2s ease" };
const INNER = { padding: "0 14px 14px", display: "grid", gap: 8 };
const CARD = { border: "1px solid #FFD9D9", background: "#FFF8FA", borderRadius: 12, padding: "11px 12px" };
const CARD_HEAD = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 };
const NAME = { fontSize: 12.5, color: "#1e293b" };
const STATUS = { fontSize: 10, fontWeight: 800, color: "#FA0050", whiteSpace: "nowrap" };
const CONDITION = { marginTop: 5, fontSize: 10.5, fontWeight: 700, color: "#64748b" };
const DESCRIPTION = { margin: "5px 0 7px", fontSize: 11, color: "#475569", lineHeight: 1.45 };
const META = { display: "flex", justifyContent: "space-between", gap: 8, fontSize: 10, fontWeight: 700, color: "#64748b" };
const EMPTY = { display: "block", paddingTop: 2, fontSize: 11, fontWeight: 600, color: "#94a3b8", lineHeight: 1.45 };
