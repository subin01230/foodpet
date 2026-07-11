import React from "react";
import { T, YG, won } from "./yogiyoStyles.js";

/* ============================================================================
   YogiyoMyPage — 실앱 마이요기요 (실캡처 12번 기준):
   프로필 → 찜/선물함/리뷰관리 3분할 → 보상 컬렉션/포인트 → 요기패스 배너 →
   리스트 메뉴. 포인트 자리는 펫 XP 로 연결(주문 = 성장 서사).
============================================================================ */

export default function YogiyoMyPage({ stats, rewardsCount, ordersCount, onGoFavs }) {
  return (
    <div style={YG.screen}>
      <div style={YG.header}>
        <span style={{ width: 32 }} />
        <div style={YG.headerTitle}>마이요기요</div>
        <button style={YG.iconBtn} aria-label="설정">⚙</button>
      </div>

      <div style={{ padding: "6px 18px 0" }}>
        <div style={{ fontSize: 21, fontWeight: 800 }}>푸드펫 데모 계정 ›</div>
        <div style={{ ...YG.dim, marginTop: 4 }}>foodpet-demo@hackathon.local</div>
      </div>

      {/* 3분할 + 보상 컬렉션/포인트 */}
      <div style={M.quickCard}>
        <div style={M.quickRow}>
          <button style={M.quick} onClick={onGoFavs}><span style={{ fontSize: 19 }}>♡</span>찜 목록</button>
          <button style={M.quick}><span style={{ fontSize: 19 }}>🎁</span>선물함</button>
          <button style={M.quick}><span style={{ fontSize: 19 }}>💬</span>리뷰관리</button>
        </div>
        <div style={M.pointRow}>
          <span style={{ flex: 1, borderRight: `1px solid ${T.divider}` }}>
            보상 컬렉션 <b style={{ color: T.heading }}>{rewardsCount}개</b> ›
          </span>
          <span style={{ flex: 1, paddingLeft: 14 }}>
            펫 포인트 <b style={{ color: T.heading }}>{won(stats.totalXp ?? 0)}P</b> ›
          </span>
        </div>
      </div>

      {/* 푸드펫 연결 상태 */}
      <div style={M.petCard}>
        <div style={{ fontSize: 14.5, fontWeight: 800 }}>🐾 내 푸드펫</div>
        <div style={{ marginTop: 6, fontSize: 13, color: T.body, lineHeight: 1.7 }}>
          Lv.{stats.level} · 누적 주문 {ordersCount}건이 펫의 성장 연료가 됐어요.<br />
          주문할수록 펫이 자라요.
        </div>
      </div>

      <div style={M.passBanner}>
        <span style={{ fontWeight: 800, color: T.primary }}>요기패스X</span> 시작하기 ›
      </div>

      <div style={{ padding: "8px 18px 40px" }}>
        <div style={M.listGroup}>요기요 혜택 안내</div>
        {["요기서 1초결제 관리", "요기요 제휴카드"].map((t) => <div key={t} style={M.listRow}>{t}</div>)}
        <div style={M.listGroup}>고객만족센터</div>
        {["공지사항", "자주 묻는 질문", "1:1 문의"].map((t) => <div key={t} style={M.listRow}>{t}</div>)}
        <div style={{ ...YG.dim, marginTop: 18, lineHeight: 1.6 }}>
          요기요X오라클 해커톤 시연 화면입니다 — 실제 서비스 기능이 아니에요.
        </div>
      </div>
    </div>
  );
}

const M = {
  quickCard: { margin: "16px 14px 0", border: `1px solid ${T.divider}`, borderRadius: 16, overflow: "hidden" },
  quickRow: { display: "flex", borderBottom: `1px solid ${T.divider}` },
  quick: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, padding: "15px 0", fontSize: 13, fontWeight: 700, color: T.textStrong, border: "none", background: T.canvas, cursor: "pointer", fontFamily: "inherit" },
  pointRow: { display: "flex", padding: "13px 16px", fontSize: 13.5, color: T.body, background: T.canvas },
  petCard: { margin: "10px 14px 0", background: "#FFF1F5", border: "1px solid #FBCFE8", borderRadius: 16, padding: 14 },
  passBanner: { margin: "10px 14px 0", background: T.surface, borderRadius: 12, padding: "14px 16px", fontSize: 14.5, fontWeight: 700, color: T.heading },
  listGroup: { marginTop: 18, fontSize: 12.5, color: T.secondary },
  listRow: { padding: "13px 0", fontSize: 15, fontWeight: 600, color: T.heading, borderBottom: `1px solid ${T.divider}`, cursor: "pointer" },
};
