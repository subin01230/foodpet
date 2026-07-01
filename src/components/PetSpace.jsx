import React, { useState, useRef } from "react";
import PetCharacter from "./PetCharacter.jsx";
import PetGrowthModal, { petStageLabel } from "./PetGrowthModal.jsx";
import RouletteModal from "./RouletteModal.jsx";
import HealthcareModal from "./HealthcareModal.jsx";
import { ContextChip, MacroBar, Stat } from "./ui.jsx";
import { S, MACRO_KO, DEF_KO } from "./styles.js";
import { macroRatios, analyzeDeficiency } from "../engine/petEngine.js";
import { USING_SUPABASE } from "../data/dataSource.js";
import { voiceOn } from "../hooks/usePetBrain.js";
import { getAIProvider } from "../ai/index.js";
import { FEATURES } from "../config.js";
import BadgeShelf from "../features/badges/BadgeShelf.jsx";
import { getRoomTheme, roomBackgroundStyle } from "../features/roomDecor/roomThemes.js";
import CaptureButton from "../features/capture/CaptureButton.jsx";
import UserProfilePanel from "../features/userProfile/UserProfilePanel.jsx";
import CouponWallet from "../features/coupons/CouponWallet.jsx";

export default function PetSpace({ pet, decor, onOpenDecor, onSendOut }) {
  const { stats } = pet;
  const [textInput, setTextInput] = useState("");
  const [healthOpen, setHealthOpen] = useState(false);
  const [growthOpen, setGrowthOpen] = useState(false);
  const ai = getAIProvider();
  const spaceRef = useRef(null);
  const roomTheme = getRoomTheme(decor.roomTheme);

  const xpPct = Math.round((stats.xpIntoLevel / stats.xpForNext) * 100);
  const r = macroRatios(stats.totals);
  const flags = stats.health.flags;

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
            <span style={S.xpNum}>{stats.xpIntoLevel.toLocaleString("ko-KR")} / {stats.xpForNext.toLocaleString("ko-KR")}P</span>
          </div>

          <div style={S.macroGrid}>
            <MacroBar label="탄수" pct={r.carbs} color="#FBBF24" />
            <MacroBar label="단백" pct={r.protein} color="#F87171" />
            <MacroBar label="지방" pct={r.fat} color="#818CF8" />
          </div>

          <div style={S.statsRow}>
            <Stat k="누적 주문" v={`${stats.orderCount}회`} />
            <Stat k="총 칼로리" v={`${stats.totals.kcal.toLocaleString()}kcal`} />
            <Stat k="식습관" v={MACRO_KO[stats.personality]} />
            <Stat k="균형도" v={`${Math.round(stats.avgBalance * 100)}%`} />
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
            부족: <b style={{ color: "#FF5A5F" }}>{DEF_KO[analyzeDeficiency(stats.totals)]}</b> · 펫을 탭하면 말을 걸어요
          </div>
        </div>
      )}

      <UserProfilePanel />

      <div style={S.devBar}>
        <span style={S.devTag}>DEMO</span>
        <button style={S.devBtn} onClick={() => pet.simulateOrder()}>＋ 주문 추가</button>
        <button style={S.devBtnGhost} onClick={() => setHealthOpen(true)}>헬스케어</button>
        <CaptureButton targetRef={spaceRef} />
        <button style={S.devBtnGhost} onClick={onSendOut}>요기요로 보내기</button>
        <button style={S.devBtnGhost} onClick={pet.resetOrders}>초기화</button>
        <span style={S.srNote}>
          {USING_SUPABASE ? "Supabase 연결" : "mock 데이터"} · AI: {ai.label}
          {!voiceOn && " · 음성 OFF"}
        </span>
      </div>

      <div style={S.fallback}>
        <input
          style={S.input}
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && textInput.trim()) {
              pet.handleUtterance(textInput);
              setTextInput("");
            }
          }}
          placeholder="입력: 오늘 너무 우울해 / 룰렛 돌려줘"
        />
        <button
          style={S.sendBtn}
          onClick={() => {
            if (textInput.trim()) {
              pet.handleUtterance(textInput);
              setTextInput("");
            }
          }}
        >
          전송
        </button>
      </div>
      <div style={S.chips}>
        {["오늘 너무 우울해", "스트레스 받았어", "룰렛 돌려줘", "메뉴 추천해줘"].map((c) => (
          <button key={c} style={S.chip} onClick={() => pet.handleUtterance(c)}>{c}</button>
        ))}
      </div>

      {FEATURES.roulette && pet.roulettePool && (
        <RouletteModal
          pool={pet.roulettePool.pool}
          intro={pet.roulettePool.intro}
          reason={pet.roulettePool.reason}
          stats={pet.stats}
          onClose={() => pet.setRoulettePool(null)}
          onPick={(food) => {
            pet.simulateOrder(food);
            pet.setRoulettePool(null);
            pet.setBubble({ text: `${food.name} 좋은 선택! 잘 먹고 와` });
          }}
        />
      )}

      {healthOpen && (
        <HealthcareModal
          allergens={pet.ALLERGENS}
          selected={pet.allergies}
          onToggle={pet.toggleAllergy}
          onClose={() => setHealthOpen(false)}
        />
      )}

      {growthOpen && (
        <PetGrowthModal
          currentStageKey={stats.stage.key}
          onClose={() => setGrowthOpen(false)}
        />
      )}
    </div>
  );
}
