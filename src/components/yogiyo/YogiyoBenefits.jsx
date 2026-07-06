import React from "react";
import { T, YG } from "./yogiyoStyles.js";

/* ============================================================================
   YogiyoBenefits — 실앱 할인/혜택 (실캡처 9번 기준, 경량):
   적립 배너 2줄 → 타임딜 카드 → 브랜드 혜택 리스트(가상 가맹점 뱃지 기반).
============================================================================ */

export default function YogiyoBenefits({ shops, onOpenShop }) {
  const branded = shops.filter((s) => !s.public && (s.badges || []).length > 0).slice(0, 6);

  return (
    <div style={{ ...YG.screen, background: T.surface }}>
      <div style={{ ...YG.header, background: T.canvas }}>
        <span style={{ width: 32 }} />
        <div style={YG.headerTitle}>할인/혜택</div>
        <span style={{ width: 32 }} />
      </div>

      <div style={B.bannerCard}>
        <div style={B.bannerRow}>
          <span style={B.bannerIcon}>➕</span>
          <div style={{ flex: 1 }}>
            <div style={YG.dim}>오직 여기서만! 5% 추가 적립</div>
            <div style={{ fontSize: 15.5, fontWeight: 800 }}>추가 포인트 받으러 가기 ›</div>
          </div>
        </div>
        <div style={{ ...B.bannerRow, borderTop: `1px solid ${T.divider}` }}>
          <span style={{ ...B.bannerIcon, background: "#FEF3C7" }}>🪙</span>
          <div style={{ flex: 1 }}>
            <div style={YG.dim}>포인트 적립</div>
            <div style={{ fontSize: 15.5, fontWeight: 800 }}>미션 참여하고 포인트 받기 ›</div>
          </div>
        </div>
      </div>

      <div style={B.deal}>
        <span style={B.dealIcon}>🔥</span>
        <div style={{ flex: 1 }}>
          <div style={YG.dim}>다음 오픈시간은 13:30 <span style={{ float: "right" }}>(기회 2/3)</span></div>
          <div style={{ fontSize: 15.5, fontWeight: 800 }}>최대 10,000원 할인 타임딜!</div>
        </div>
      </div>

      <div style={{ ...YG.topTabs, background: T.canvas, marginTop: 10 }}>
        <button style={YG.topTab(true)}>브랜드 혜택</button>
        <button style={{ ...YG.topTab(false), cursor: "default" }}>이벤트</button>
        <button style={{ ...YG.topTab(false), cursor: "default" }}>결제 혜택</button>
      </div>
      <div style={{ background: T.canvas, padding: "14px 16px 40px" }}>
        <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>{branded.length}개 가게 할인&적립 중!</div>
        {branded.map((s) => (
          <div key={s.id} style={B.brandRow} onClick={() => onOpenShop(s)}>
            <div style={YG.tile(s.tint, 46)}>{s.thumb}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                <span style={YG.grayBadge}>추천</span>
                <span style={{ fontSize: 14.5, fontWeight: 800 }}>{s.name}</span>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: T.primary, marginTop: 3 }}>최대 3,000원 할인</div>
            </div>
            <span style={{ color: T.secondary }}>›</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const B = {
  bannerCard: { margin: "10px 12px 0", background: T.canvas, borderRadius: 16, boxShadow: T.shadow, overflow: "hidden" },
  bannerRow: { display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" },
  bannerIcon: { width: 42, height: 42, borderRadius: "50%", background: "#EDE9FE", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 },
  deal: { margin: "10px 12px 0", background: T.canvas, borderRadius: 16, boxShadow: T.shadow, display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" },
  dealIcon: { width: 42, height: 42, borderRadius: "50%", background: "#FFF1F2", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 },
  brandRow: { display: "flex", gap: 11, alignItems: "center", padding: "12px 0", borderBottom: `1px solid ${T.divider}`, cursor: "pointer" },
};
