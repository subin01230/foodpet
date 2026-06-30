import React, { useState, useRef } from "react";
import PetCharacter from "./PetCharacter.jsx";
import RouletteModal from "./RouletteModal.jsx";
import HealthcareModal from "./HealthcareModal.jsx";
import { ContextChip } from "./ui.jsx";
import { MacroBar, Stat } from "./ui.jsx";
import { S, MACRO_KO, DEF_KO } from "./styles.js";
import { macroRatios, analyzeDeficiency } from "../engine/petEngine.js";
import { USING_SUPABASE } from "../data/dataSource.js";
import { voiceOn } from "../hooks/usePetBrain.js";
import { getAIProvider } from "../ai/index.js";
import { FEATURES } from "../config.js";
import RoomScene from "../features/roomScene/RoomScene.jsx";
import BadgeShelf from "../features/badges/BadgeShelf.jsx";
import RoomDecorLayer from "../features/roomDecor/RoomDecorLayer.jsx";
import DecorShopButton from "../features/roomDecor/DecorShopButton.jsx";
import { useRoomDecor } from "../features/roomDecor/useRoomDecor.js";
import { useDecoInteraction } from "../features/decoInteract/useDecoInteraction.js";
import CaptureButton from "../features/capture/CaptureButton.jsx";
import UserProfilePanel from "../features/userProfile/UserProfilePanel.jsx";
import CouponWallet from "../features/coupons/CouponWallet.jsx";

/* 펫 대시보드 화면 — 코지룸 배경 위에 펫 + 영양 대시보드 */
export default function PetSpace({ pet, onSendOut }) {
  const { stats } = pet;
  const [textInput, setTextInput] = useState("");
  const [healthOpen, setHealthOpen] = useState(false);
  const ai = getAIProvider();
  const decor = useRoomDecor(stats.orderCount); // 주문 포인트 → 룸 꾸미기
  const spaceRef = useRef(null); // 캡쳐 대상: 펫 전용 무대(UI 없는 영역)
  const decoInteract = useDecoInteraction({ pet, decor }); // 로밍 중 데코 상호작용

  const xpPct = Math.round((stats.xpIntoLevel / stats.xpForNext) * 100);
  const r = macroRatios(stats.totals);
  const flags = stats.health.flags;

  return (
    <div style={S.phone}>
      {/* 상단 헤더 */}
      <div style={S.header}>
        <div style={S.brandRow}>
          <span style={S.brandDot} />
          <span style={S.brandName}>마이 푸드펫</span>
        </div>
        {FEATURES.dashboard && (
          <div style={S.levelChip}>Lv.{stats.level} · {stats.stage.label}</div>
        )}
      </div>

      {/* 자동 컨텍스트(시간·날씨) + 알레르기 가드레일 표시 */}
      <ContextChip context={pet.context} allergies={pet.allergies} allergens={pet.ALLERGENS} />

      {/* 코지룸 무대 + 펫 오버레이 (캡쳐 대상) */}
      <div style={S.space} ref={spaceRef}>
        <div style={S.floor} />
        <RoomScene context={pet.context} fallbackStyle={S.windowDeco} />
        <RoomDecorLayer owned={decor.owned} positions={decor.positions} onMove={decor.move} />
        <PetCharacter
          stats={stats}
          flash={pet.flash}
          bubble={pet.bubble}
          listening={pet.listening || pet.voiceChat}
          roaming={FEATURES.roaming}
          voiceEnabled={voiceOn}
          onTap={pet.handleTap}
          onStartVoice={pet.startVoice}
          onSettle={decoInteract.onPetSettle}
        />
      </div>

      {/* 영양 대시보드 */}
      {FEATURES.dashboard && (
        <div style={S.panel}>
          <div style={S.xpRow}>
            <span style={S.xpLabel}>다음 레벨까지(주문액)</span>
            <div style={S.xpBarOuter}>
              <div style={{ ...S.xpBarInner, width: `${xpPct}%` }} />
            </div>
            <span style={S.xpNum}>{stats.xpIntoLevel.toLocaleString("ko-KR")} / {stats.xpForNext.toLocaleString("ko-KR")}원</span>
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
                flags.map((f) => <span key={f.key} style={S.flagChip}>⚠ {f.label}</span>)
              ) : (
                <span style={S.flagOk}>✓ 나트륨·당류·식이섬유 균형 좋아요</span>
              )}
            </div>
          )}

          <div style={S.hint}>
            부족: <b style={{ color: "#FF5A5F" }}>{DEF_KO[analyzeDeficiency(stats.totals)]}</b> · 펫을 탭하면 말을 걸어요
          </div>
        </div>
      )}

      {/* 내 건강 기준 (사용자가 원할 때만 켜는 참고 패널) */}
      <UserProfilePanel />

      {/* 데모 컨트롤 */}
      <div style={S.devBar}>
        <span style={S.devTag}>DEMO</span>
        <button style={S.devBtn} onClick={() => pet.simulateOrder()}>＋ 주문 추가 (성장)</button>
        <button style={S.devBtnGhost} onClick={() => setHealthOpen(true)}>🏥 헬스케어</button>
        <DecorShopButton decor={decor} />
        <CaptureButton targetRef={spaceRef} />
        <button style={S.devBtnGhost} onClick={onSendOut}>🍔 요기요로 내보내기</button>
        <button style={S.devBtnGhost} onClick={pet.resetOrders}>초기화</button>
        <span style={S.srNote}>
          {USING_SUPABASE ? "Supabase 연결됨" : "mock 데이터"} · AI: {ai.label}
          {!voiceOn && " · 음성 OFF → 텍스트로 시연"}
        </span>
      </div>

      {/* 발화 입력 */}
      <div style={S.fallback}>
        <input
          style={S.input}
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && textInput.trim()) { pet.handleUtterance(textInput); setTextInput(""); } }}
          placeholder="입력: 예) 오늘 너무 피곤해 / 룰렛 돌려줘"
        />
        <button style={S.sendBtn} onClick={() => { if (textInput.trim()) { pet.handleUtterance(textInput); setTextInput(""); } }}>전송</button>
      </div>
      <div style={S.chips}>
        {["오늘 너무 우울해", "스트레스 받아", "룰렛 돌려줘", "메뉴 추천해줘"].map((c) => (
          <button key={c} style={S.chip} onClick={() => pet.handleUtterance(c)}>{c}</button>
        ))}
      </div>

      {/* 룰렛 모달 — 펫이 룰렛 가장자리에서 공감 */}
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
            pet.setBubble({ text: `${food.name} 좋은 선택! 잘 먹고 와 😋` });
          }}
        />
      )}

      {/* 헬스케어(알레르기) 모달 */}
      {healthOpen && (
        <HealthcareModal
          allergens={pet.ALLERGENS}
          selected={pet.allergies}
          onToggle={pet.toggleAllergy}
          onClose={() => setHealthOpen(false)}
        />
      )}
    </div>
  );
}
