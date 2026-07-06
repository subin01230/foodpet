import React from "react";
import { T, YG, won } from "./yogiyoStyles.js";

/* ============================================================================
   YogiyoOrders — 실앱 주문내역 (실캡처 10번 기준):
   배달/포장 탭 → 주문 카드(가게배달 라벨·일시·상태·메뉴 요약·다시 담기).
   펫 성장 연결 요약 박스로 "주문 = 펫의 식사" 를 한 줄로 보여준다.
============================================================================ */

export default function YogiyoOrders({ orders, stats, shopsById, onReorder }) {
  const list = [...orders].reverse();

  return (
    <div style={{ ...YG.screen, background: T.surface }}>
      <div style={{ ...YG.header, background: T.canvas }}>
        <span style={{ width: 32 }} />
        <div style={YG.headerTitle}>회원 주문내역</div>
        <span style={{ width: 32 }} />
      </div>
      <div style={{ ...YG.topTabs, background: T.canvas }}>
        <button style={YG.topTab(true)}>배달/포장</button>
        <button style={{ ...YG.topTab(false), cursor: "default" }}>요마트/요편의점</button>
      </div>

      {/* 펫 성장 연결 요약 */}
      <div style={R.petBox}>
        🐾 지금까지 <b>{orders.length}번</b>의 주문이 펫의 식사가 됐어요 — <b>Lv.{stats.level}</b> {stats.stage?.label || ""}
      </div>

      {list.length === 0 && (
        <div style={R.empty}>아직 주문 내역이 없어요. 첫 주문이 펫의 첫 끼니가 돼요.</div>
      )}

      <div style={{ padding: "0 12px 40px" }}>
        {list.map((o) => {
          const shop = o.shopId ? shopsById.get(o.shopId) : null;
          return (
            <div key={o.id} style={R.card}>
              <div style={R.head}>
                <span style={YG.grayBadge}>🛵 가게배달</span>
                <span style={YG.dim}>{o.date}</span>
                <span style={{ marginLeft: "auto", fontSize: 12.5, fontWeight: 800, color: T.success }}>배달완료(시연)</span>
              </div>
              <div style={R.body}>
                <div style={YG.tile(shop?.tint, 52)}>{shop?.thumb || "🍱"}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>{o.shop || shop?.name || "푸드펫 시연 주문"}</div>
                  <div style={{ fontSize: 13.5, color: T.body, marginTop: 2 }}>
                    {o.name} · {won(o.price)}원 · {o.kcal}kcal
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button style={{ ...YG.neutralBtn, flex: 1, padding: "10px 12px", fontSize: 13.5 }}>주문상세</button>
                <button style={{ ...YG.outlineBtn, flex: 1, padding: "10px 12px", fontSize: 13.5 }} onClick={() => onReorder(o)}>
                  다시 주문
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const R = {
  petBox: { margin: "10px 12px", background: "#FFF1F5", border: "1px solid #FBCFE8", borderRadius: 12, padding: "11px 14px", fontSize: 13, color: T.heading, lineHeight: 1.5 },
  empty: { padding: "48px 24px", textAlign: "center", color: T.secondary, fontSize: 14, lineHeight: 1.7 },
  card: { background: T.canvas, borderRadius: 16, padding: 14, marginTop: 10, boxShadow: T.shadow },
  head: { display: "flex", alignItems: "center", gap: 8 },
  body: { display: "flex", gap: 10, alignItems: "center", marginTop: 10 },
};
