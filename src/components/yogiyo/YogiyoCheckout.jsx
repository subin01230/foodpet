import React, { useState } from "react";
import { T, YG, won } from "./yogiyoStyles.js";
import { cartSummary, minOrderGap, unitPrice } from "./cartUtils.js";

/* ============================================================================
   YogiyoCheckout — 실앱 주문하기 (실캡처 6~8번 기준):
   도착 예정 → 배달 주소 → 장바구니 카드(수량/옵션변경/메뉴 추가) →
   가게 요청사항 → 결제수단 → 결제 금액 카드 → "N원 배달 결제하기" CTA.
   실제 결제는 없음 — 결제 시 주문이 펫 성장(XP·영양)으로 기록된다(시연).
============================================================================ */

export default function YogiyoCheckout({ cart, shop, onBack, onSetQty, onAddMore, onPay }) {
  const [request, setRequest] = useState("");
  const [noSpoon, setNoSpoon] = useState(true);
  const sum = cartSummary(cart, shop);
  const gap = minOrderGap(cart, shop);

  return (
    <div style={{ ...YG.screen, background: T.surface, paddingBottom: 150 }}>
      <div style={{ ...YG.header, background: T.canvas }}>
        <button style={YG.iconBtn} onClick={onBack} aria-label="뒤로">‹</button>
        <div style={YG.headerTitle}>주문하기</div>
        <span style={{ width: 32 }} />
      </div>

      {/* 도착 예정 + 주소 */}
      <div style={C.section}>
        <div style={{ fontSize: 15, fontWeight: 800 }}>
          🛵 가게배달 {shop?.eta ? `${shop.eta}분 후 도착` : <span style={{ color: T.secondary, fontWeight: 600 }}>도착시간 정보 없음(시연)</span>}
        </div>
        <div style={C.divider} />
        <div style={{ fontSize: 14.5, fontWeight: 700 }}>📍 제봉로 92(으)로 배달</div>
        <div style={{ ...YG.dim, marginTop: 3 }}>광주 동구 · 시연용 주소</div>
      </div>

      {/* 장바구니 */}
      <div style={C.section}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 16, fontWeight: 800 }}>{shop?.name}</span>
          <button style={C.txtBtn} onClick={() => cart.forEach((it) => onSetQty(it.key, 0))}>전체삭제</button>
        </div>
        {cart.map((it) => (
          <div key={it.key} style={C.itemRow}>
            <div style={YG.tile(shop?.tint, 56)}>{shop?.thumb}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700 }}>{it.food.name}</div>
              {it.options.length > 0 && (
                <div style={{ ...YG.dim, marginTop: 2 }}>{it.options.map((o) => o.name).join(" · ")}</div>
              )}
              <div style={{ fontSize: 14.5, fontWeight: 800, marginTop: 3 }}>{won(unitPrice(it))}원</div>
            </div>
            <div style={C.stepper}>
              <button style={C.stepBtn} onClick={() => onSetQty(it.key, it.qty - 1)} aria-label="수량 줄이기">−</button>
              <span style={{ fontSize: 14, fontWeight: 800, minWidth: 18, textAlign: "center" }}>{it.qty}</span>
              <button style={C.stepBtn} onClick={() => onSetQty(it.key, it.qty + 1)} aria-label="수량 늘리기">＋</button>
            </div>
          </div>
        ))}
        <button style={C.addMore} onClick={onAddMore}>＋ 메뉴 추가하기</button>
      </div>

      {/* 가게 요청사항 */}
      <div style={C.section}>
        <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>가게 요청사항</div>
        <input
          value={request}
          onChange={(e) => setRequest(e.target.value)}
          placeholder="예) 견과류 빼주세요"
          style={C.input}
        />
        <label style={C.checkRow}>
          <span style={{ ...C.checkbox, ...(noSpoon ? C.checkboxOn : {}) }}>{noSpoon ? "✓" : ""}</span>
          <input type="checkbox" checked={noSpoon} onChange={() => setNoSpoon(!noSpoon)} style={{ display: "none" }} />
          일회용 수저, 포크는 빼 주세요 🌱
        </label>
      </div>

      {/* 결제수단 */}
      <div style={C.section}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 15, fontWeight: 800 }}>결제수단</span>
          <span style={YG.dim}>요기서 결제 ›</span>
        </div>
        <div style={C.payBox}>💳 신용카드 (시연 — 실결제 없음)</div>
        <div style={C.benefitBox}>
          요기서 결제 혜택 · 주문할 때마다 <b>펫 XP {won(sum.total)}P 적립</b>
        </div>
      </div>

      {/* 결제 금액 */}
      <div style={C.section}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontSize: 17, fontWeight: 800 }}>결제 금액</span>
          <span style={{ fontSize: 20, fontWeight: 800 }}>{won(sum.total)}원</span>
        </div>
        <div style={C.divider} />
        <div style={C.amtRow}><span>상품금액</span><span>{won(sum.goods)}원</span></div>
        <div style={C.amtRow}>
          <span>배달비</span>
          <span>{sum.feeUnknown ? "정보 없음 → 시연 0원" : sum.fee === 0 ? "무료" : `${won(sum.fee)}원`}</span>
        </div>
        {sum.feeUnknown && (
          <div style={{ ...YG.dim, marginTop: 6 }}>공공데이터 실가게는 배달비 정보가 없어 만들어 붙이지 않았어요.</div>
        )}
      </div>

      <div style={{ padding: "0 16px 16px", fontSize: 11.5, color: T.secondary, lineHeight: 1.7 }}>
        · 본 화면은 해커톤 시연용으로 실제 결제·주문이 발생하지 않습니다.<br />
        · 결제 버튼을 누르면 주문이 <b>펫 성장(XP·영양)</b>에 기록됩니다.
      </div>

      {/* CTA */}
      <div style={YG.ctaBar}>
        {gap > 0 && <div style={YG.ctaNote}>{won(gap)}원 더 담으면 주문할 수 있어요</div>}
        <button
          style={{ ...YG.ctaBtn, ...(cart.length === 0 || gap > 0 ? C.ctaDisabled : {}) }}
          onClick={cart.length === 0 || gap > 0 ? undefined : () => onPay(sum)}
        >
          {won(sum.total)}원 배달 결제하기 <span style={C.ctaCount}>{sum.count}</span>
        </button>
      </div>
    </div>
  );
}

const C = {
  section: { background: T.canvas, borderRadius: 16, margin: "10px 12px", padding: 16, boxShadow: T.shadow },
  divider: { height: 1, background: T.divider, margin: "12px 0" },
  txtBtn: { border: "none", background: "transparent", fontSize: 13, color: T.secondary, cursor: "pointer", fontFamily: "inherit" },
  itemRow: { display: "flex", gap: 10, alignItems: "center", padding: "13px 0", borderBottom: `1px solid ${T.divider}` },
  stepper: { display: "flex", alignItems: "center", gap: 6, border: `1px solid ${T.divider}`, borderRadius: 10, padding: "6px 8px" },
  stepBtn: { border: "none", background: "transparent", fontSize: 15, fontWeight: 700, cursor: "pointer", color: T.textStrong, width: 18, fontFamily: "inherit" },
  addMore: { width: "100%", marginTop: 12, border: "none", background: "transparent", fontSize: 14.5, fontWeight: 700, color: T.heading, cursor: "pointer", padding: 6, fontFamily: "inherit" },
  input: { width: "100%", boxSizing: "border-box", background: T.canvas, border: `1px solid ${T.divider}`, borderRadius: 12, padding: "13px 14px", fontSize: 14.5, outline: "none", fontFamily: "inherit" },
  checkRow: { display: "flex", alignItems: "center", gap: 9, marginTop: 12, fontSize: 14, color: T.textStrong, cursor: "pointer", fontWeight: 600 },
  checkbox: { width: 21, height: 21, borderRadius: 6, border: `1.5px solid ${T.tertiary}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: "#fff", flexShrink: 0 },
  checkboxOn: { background: T.heading, border: `1.5px solid ${T.heading}` },
  payBox: { marginTop: 12, background: T.surface, borderRadius: 12, padding: "13px 14px", fontSize: 14.5, fontWeight: 700, color: T.textStrong },
  benefitBox: { marginTop: 8, background: T.surface, borderRadius: 12, padding: "12px 14px", fontSize: 12.5, color: T.body, lineHeight: 1.6 },
  amtRow: { display: "flex", justifyContent: "space-between", fontSize: 14, color: T.textStrong, marginTop: 7 },
  ctaDisabled: { background: "#F5F5F7", color: T.tertiary, cursor: "default" },
  ctaCount: { display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 20, height: 20, borderRadius: 10, background: "rgba(255,255,255,0.28)", fontSize: 12, fontWeight: 800, marginLeft: 6, padding: "0 6px" },
};
