import React, { useState, useRef, useEffect } from "react";
import PetCharacter from "./PetCharacter.jsx";
import PetGrowthModal, { petStageLabel } from "./PetGrowthModal.jsx";
import RouletteModal from "./RouletteModal.jsx";
import { ContextChip, MacroBar, Stat } from "./ui.jsx";
import { S, MACRO_KO, DEF_KO } from "./styles.js";
import { macroRatios, analyzeDeficiency } from "../engine/petEngine.js";
import { USING_SUPABASE } from "../data/dataSource.js";
import { voiceOn } from "../hooks/usePetBrain.js";
import { getAIProvider } from "../ai/index.js";
import { FEATURES, AI_PROVIDER_IDS, resolveAIProvider, setAIProviderOverride } from "../config.js";
import BadgeShelf from "../features/badges/BadgeShelf.jsx";
import { getRoomTheme, roomBackgroundStyle } from "../features/roomDecor/roomThemes.js";
import CaptureButton from "../features/capture/CaptureButton.jsx";
import UserProfilePanel from "../features/userProfile/UserProfilePanel.jsx";
import CouponWallet from "../features/coupons/CouponWallet.jsx";

export default function PetSpace({ pet, decor, onOpenDecor, onSendOut }) {
  const { stats } = pet;
  const [textInput, setTextInput] = useState("");
  const [growthOpen, setGrowthOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [orderToast, setOrderToast] = useState(null); // 주문 추가 요약(#13)

  const addOrder = () => {
    const o = pet.simulateOrder();
    if (o) setOrderToast(`+${o.name} · ${o.price.toLocaleString("ko-KR")}원 · ${o.kcal}kcal`);
  };
  useEffect(() => {
    if (!orderToast) return;
    const t = setTimeout(() => setOrderToast(null), 2600);
    return () => clearTimeout(t);
  }, [orderToast]);
  const ai = getAIProvider();
  // [테스트 브랜치] 두뇌 스왑 시연 — 다음 provider 로 순환 저장 후 새로고침 적용
  const onCycleAI = () => {
    const cur = resolveAIProvider();
    const next = AI_PROVIDER_IDS[(AI_PROVIDER_IDS.indexOf(cur) + 1) % AI_PROVIDER_IDS.length];
    setAIProviderOverride(next);
    window.location.reload();
  };
  const spaceRef = useRef(null);
  const roomTheme = getRoomTheme(decor.roomTheme);

  const xpPct = Math.round((stats.xpIntoLevel / stats.xpForNext) * 100);
  const ratios = macroRatios(stats.totals);
  const flags = stats.health.flags;

  const sendText = () => {
    if (!textInput.trim()) return;
    pet.handleUtterance(textInput);
    setTextInput("");
  };

  return (
    <div style={S.phone}>
      <div style={S.header}>
        <div style={S.brandRow}>
          <span style={S.brandDot} />
          <span style={S.brandName}>마이 푸드펫</span>
        </div>
        {FEATURES.dashboard && (
          <button
            type="button"
            style={S.levelChip}
            onClick={() => setGrowthOpen(true)}
            aria-label="펫 성장 단계 보기"
          >
            Lv.{stats.level} · {petStageLabel(stats.stage)}
          </button>
        )}
      </div>

      <ContextChip
        context={pet.context}
        allergies={pet.allergies}
        allergens={pet.ALLERGENS}
        action={<button style={S.ctxAction} onClick={onOpenDecor}>방꾸미기</button>}
      />

      <div style={{ ...S.space, ...roomBackgroundStyle(roomTheme) }} ref={spaceRef}>
        <PetCharacter
          stats={stats}
          flash={pet.flash}
          bubble={pet.bubble}
          listening={pet.listening || pet.voiceChat}
          roaming={FEATURES.roaming}
          voiceEnabled={voiceOn}
          onTap={pet.handleTap}
          onStartVoice={pet.startVoice}
        />
      </div>

      {FEATURES.dashboard && (
        <div style={S.panel}>
          <div style={S.xpRow}>
            <span style={S.xpLabel}>다음 레벨까지</span>
            <div style={S.xpBarOuter}>
              <div style={{ ...S.xpBarInner, width: `${xpPct}%` }} />
            </div>
            <span style={S.xpNum} title="주문 금액 1원 = 1P">
              {stats.xpIntoLevel.toLocaleString("ko-KR")} / {stats.xpForNext.toLocaleString("ko-KR")}P
            </span>
          </div>
          {/* 단위 확정(3차, primary User 결정): 성장 포인트(P) + 환산 규칙 명시 — "원" 단독
              표기는 결제금액으로 오독(Codex §4), 규칙 없는 "P"는 2차에서 회귀 지적. 절충으로 병기. */}
          <div style={{ fontSize: 10, color: "#94a3b8", margin: "2px 0 8px", textAlign: "right" }}>
            성장 포인트는 주문 금액만큼 쌓여요 (1원 = 1P)
          </div>

          <div style={S.macroGrid}>
            <MacroBar label="탄수" pct={ratios.carbs} color="#FBBF24" />
            <MacroBar label="단백" pct={ratios.protein} color="#F87171" />
            <MacroBar label="지방" pct={ratios.fat} color="#818CF8" />
          </div>

          <div style={S.statsRow}>
            <Stat k="누적 주문" v={`${stats.orderCount}건`} />
            <Stat k="총 칼로리" v={`${stats.totals.kcal.toLocaleString("ko-KR")}kcal`} />
            <Stat k="식습관" v={MACRO_KO[stats.personality]} />
            <Stat k="균형도" v={`${Math.round(stats.avgBalance * 100)}%`} />
          </div>

          <div style={{ fontSize: 10.5, color: "#94a3b8", marginTop: 6 }}>
            영양 수치는 식약처 DB 기준 1인분 추정치예요
          </div>

          <BadgeShelf stats={stats} />

          {FEATURES.rewards && <CouponWallet coupons={pet.coupons} />}

          {FEATURES.healthFlags && (
            <div style={S.flagRow}>
              {flags.length ? (
                flags.map((f) => <span key={f.key} style={S.flagChip}>주의 {f.label}</span>)
              ) : (
                <span style={S.flagOk}>최근 식사 균형이 좋아요</span>
              )}
            </div>
          )}

          <div style={S.hint}>
            부족: <b style={{ color: "#FA0050" }}>{DEF_KO[analyzeDeficiency(stats.totals)]}</b> · 펫을 탭하면 말을 걸어요
          </div>
        </div>
      )}

      <UserProfilePanel />

      <div style={S.devBar}>
        <span style={S.devTag}>DEMO</span>
        <button style={S.devBtn} onClick={addOrder}>+ 주문 추가</button>
        <CaptureButton targetRef={spaceRef} />
        <button style={S.devBtnGhost} onClick={onSendOut}>요기요로 보내기</button>
        <button style={S.devBtnGhost} onClick={() => setResetOpen(true)}>초기화</button>
        <button style={S.devBtnGhost} onClick={onCycleAI} title="두뇌 전환(스왑 시연) — 새로고침 적용">AI 전환</button>
        <span style={S.srNote}>
          {USING_SUPABASE ? "Supabase 연결" : "시연용 가상 데이터"} · AI: {ai.label}
          {!voiceOn && " · 음성 OFF"}
        </span>
      </div>

      {orderToast && (
        <div style={{ position: "fixed", left: "50%", bottom: 150, transform: "translateX(-50%)", background: "rgba(15,23,42,0.92)", color: "#fff", fontSize: 13, fontWeight: 700, padding: "10px 16px", borderRadius: 12, zIndex: 70, boxShadow: "0 8px 24px rgba(0,0,0,0.3)", whiteSpace: "nowrap" }}>
          🍽️ {orderToast}
        </div>
      )}

      <div style={S.fallback}>
        <input
          style={S.input}
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") sendText();
          }}
          placeholder="입력: 오늘 너무 우울해 / 룰렛 돌려줘"
        />
        <button style={S.sendBtn} onClick={sendText}>전송</button>
      </div>
      <div style={S.chips}>
        {["오늘 너무 우울해", "스트레스 받았어", "룰렛 돌려줘", "메뉴 추천해줘"].map((text) => (
          <button key={text} style={S.chip} onClick={() => pet.handleUtterance(text)}>{text}</button>
        ))}
      </div>

      {FEATURES.roulette && pet.roulettePool && (
        <RouletteModal
          pool={pet.roulettePool.pool}
          intro={pet.roulettePool.intro}
          reason={pet.roulettePool.reason}
          allergyExcluded={pet.roulettePool.allergyExcluded}
          allergyDetail={pet.roulettePool.allergyDetail}
          stats={pet.stats}
          allergies={pet.allergies}
          allergens={pet.ALLERGENS}
          onToggleAllergy={pet.toggleAllergy}
          onClose={() => pet.setRoulettePool(null)}
          onPick={(food) => {
            pet.simulateOrder(food);
            pet.setRoulettePool(null);
            pet.setBubble({ text: `${food.name} 좋아! 선택했어. 맛있게 먹고 와` });
          }}
        />
      )}

      {growthOpen && (
        <PetGrowthModal
          currentStageKey={stats.stage.key}
          onClose={() => setGrowthOpen(false)}
        />
      )}

      {resetOpen && (
        <div style={S.modalBg} onClick={() => setResetOpen(false)}>
          <div style={{ ...S.modal, width: 320 }} onClick={(e) => e.stopPropagation()}>
            <div style={S.modalTitle}>전체 초기화</div>
            <p style={{ margin: "0 0 16px", color: "#475569", fontSize: 14, fontWeight: 700, lineHeight: 1.5, textAlign: "center" }}>
              주문(레벨)·알레르기·꾸미기·건강 기준·쿠폰을<br />모두 처음 상태로 되돌릴까요?
            </p>
            <div style={S.modalActions}>
              <button
                style={S.modalPrimary}
                onClick={() => {
                  setResetOpen(false);
                  pet.resetAll();
                }}
              >
                예, 초기화
              </button>
              <button style={S.modalGhost} onClick={() => setResetOpen(false)}>
                아니오
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
