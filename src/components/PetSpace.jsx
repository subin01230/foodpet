import React, { useState, useRef, useEffect } from "react";
import PetCharacter from "./PetCharacter.jsx";
import PetGrowthModal, { petStageLabel } from "./PetGrowthModal.jsx";
import RouletteModal from "./RouletteModal.jsx";
import { ContextChip, MacroBar, Stat } from "./ui.jsx";
import { S, MACRO_KO, DEF_KO } from "./styles.js";
import { macroRatios, analyzeDeficiency } from "../engine/petEngine.js";
import { USING_REMOTE, USING_OCI_DB } from "../data/dataSource.js";
import { voiceOn } from "../hooks/usePetBrain.js";
import { getAIProvider, getAIProviderOptions } from "../ai/index.js";
import { FEATURES, resolveAIProvider, setAIProviderOverride, aiConfigStatus } from "../config.js";
import { getRoomTheme, roomBackgroundStyle } from "../features/roomDecor/roomThemes.js";
import CaptureButton from "../features/capture/CaptureButton.jsx";
import UserProfilePanel from "../features/userProfile/UserProfilePanel.jsx";
import CouponWallet from "../features/coupons/CouponWallet.jsx";
import AchievementPicker from "../features/achievements/AchievementPicker.jsx";
import PetDesignPicker from "../features/petDesigns/PetDesignPicker.jsx";

export default function PetSpace({ pet, decor, onOpenDecor, onGoToYogiyo, onSendOut }) {
  const { stats } = pet;
  const [textInput, setTextInput] = useState("");
  const [growthOpen, setGrowthOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [aiPickerOpen, setAiPickerOpen] = useState(false);
  const [orderToast, setOrderToast] = useState(null); // 주문 추가 요약(#13)

  const addOrder = () => {
    const o = pet.simulateOrder();
    if (o) setOrderToast(`+${o.name} · ${o.price.toLocaleString("ko-KR")}원 · ${o.kcal}kcal`);
  };
  const handleGoToYogiyo = () => {
    onGoToYogiyo?.();
  };

  useEffect(() => {
    if (!orderToast) return;
    const t = setTimeout(() => setOrderToast(null), 2600);
    return () => clearTimeout(t);
  }, [orderToast]);
  const activeAIId = resolveAIProvider();
  const ai = getAIProvider();
  const aiOptions = getAIProviderOptions();
  // 선택한 두뇌의 "현재 상태" — 설정 연결 여부(결정적) + 직전 호출 폴백(런타임)을 합쳐
  // "OCI 활성처럼 보이지만 실제로는 규칙으로 도는" 상태를 동적으로 드러낸다.
  const aiCfg = aiConfigStatus(activeAIId);
  const aiFellBack = activeAIId !== "rule" && (!aiCfg.connected || pet.lastAiFallback);
  const aiState =
    activeAIId === "rule"
      ? { tone: "rule", text: "규칙 엔진 사용 중" }
      : aiCfg.mode === "mock"
        ? { tone: "info", text: "모의 응답 모드 (시연)" }
        : aiFellBack
          ? { tone: "warn", text: aiCfg.connected ? "규칙 엔진으로 응답 중 (직전 호출 폴백)" : `규칙 엔진으로 응답 중 (${aiCfg.note})` }
          : { tone: "ok", text: "연결됨" };
  // [테스트 브랜치] 두뇌 스왑 시연 — provider 는 마운트 시 고정되므로 선택 후 새로고침.
  const selectAIProvider = (id) => {
    if (id === activeAIId) {
      setAiPickerOpen(false);
      return;
    }
    setAIProviderOverride(id);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("ai", id);
      window.location.assign(url.toString());
    } catch {
      window.location.reload();
    }
  };
  const spaceRef = useRef(null);
  const roomTheme = getRoomTheme(decor.roomTheme);

  const xpPct = Math.round((stats.xpIntoLevel / stats.xpForNext) * 100);
  const balancePct = Math.round(stats.avgBalance * 100);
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
        <div style={headerActions}>
          <PetDesignPicker />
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
      </div>

      <ContextChip
        context={pet.context}
        allergies={pet.allergies}
        allergens={pet.ALLERGENS}
        action={(
          <div style={topActions}>
            <button style={S.ctxAction} onClick={onOpenDecor}>방꾸미기</button>
            <AchievementPicker />
          </div>
        )}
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
          <div style={orderActionWrap}>
            <button style={S.devBtn} onClick={handleGoToYogiyo}>주문하러 가기</button>
          </div>
          {/* 단위 확정(3차, primary User 결정): 성장 포인트(P) + 환산 규칙 명시 — "원" 단독
              표기는 결제금액으로 오독(Codex §4), 규칙 없는 "P"는 2차에서 회귀 지적. 절충으로 병기. */}
          <div style={{ fontSize: 10, color: "#94a3b8", margin: "2px 0 8px", textAlign: "right" }}>
            성장 포인트는 주문 금액만큼 쌓여요 (1원 = 1P)
          </div>

          <HealthInfoAccordion balancePct={balancePct}>
            <div style={S.macroGrid}>
              <MacroBar label="탄수" pct={ratios.carbs} color="#FBBF24" />
              <MacroBar label="단백" pct={ratios.protein} color="#F87171" />
              <MacroBar label="지방" pct={ratios.fat} color="#818CF8" />
            </div>

            <div style={S.statsRow}>
              <Stat k="누적 주문" v={`${stats.orderCount}건`} />
              <Stat k="총 칼로리" v={`${stats.totals.kcal.toLocaleString("ko-KR")}kcal`} />
              <Stat k="식습관" v={MACRO_KO[stats.personality]} />
              <Stat k="균형도" v={`${balancePct}%`} />
            </div>

            <div style={{ fontSize: 10.5, color: "#94a3b8", marginTop: 6 }}>
              영양 수치는 식약처 DB 기준 1인분 추정치예요
            </div>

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

            <UserProfilePanel />
          </HealthInfoAccordion>

          {FEATURES.rewards && <CouponWallet coupons={pet.coupons} />}
        </div>
      )}

      <DemoAccordion
        aiLabel={ai.label}
        aiState={aiState}
        onOpenAI={() => setAiPickerOpen(true)}
        usingRemote={USING_REMOTE}
        usingOciDb={USING_OCI_DB}
        voiceEnabled={voiceOn}
        actions={{
          capture: <CaptureButton targetRef={spaceRef} />,
          sendOut: <button style={S.devBtnGhost} onClick={onSendOut}>요기요로 보내기</button>,
          reset: <button style={S.devBtnGhost} onClick={() => setResetOpen(true)}>초기화</button>,
        }}
      />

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

      {aiPickerOpen && (
        <div style={S.modalBg} onClick={() => setAiPickerOpen(false)}>
          <div
            style={{ ...S.modal, width: 330 }}
            role="dialog"
            aria-modal="true"
            aria-label="AI 선택"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={S.modalTitle}>AI 선택</div>
            <div style={aiPicker.list}>
              {aiOptions.map((option) => {
                const active = option.id === activeAIId;
                return (
                  <button
                    key={option.id}
                    type="button"
                    style={{ ...aiPicker.option, ...(active ? aiPicker.optionActive : null) }}
                    onClick={() => selectAIProvider(option.id)}
                    aria-current={active ? "true" : undefined}
                  >
                    <span style={aiPicker.optionText}>
                      <span style={aiPicker.optionLabel}>{option.label}</span>
                      <span style={aiPicker.optionId}>{option.id}</span>
                    </span>
                    <span style={active ? aiPicker.activeBadge : aiPicker.selectBadge}>
                      {active ? "사용 중" : "선택"}
                    </span>
                  </button>
                );
              })}
            </div>
            <div style={S.modalActions}>
              <button style={S.modalGhost} onClick={() => setAiPickerOpen(false)}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HealthInfoAccordion({ balancePct, children }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={healthAccordion.card}>
      <button
        type="button"
        style={healthAccordion.trigger}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span style={healthAccordion.left}>
          <span style={healthAccordion.icon}>👤</span>
          <span style={healthAccordion.title}>건강 정보 한눈에 보기</span>
        </span>
        <span style={healthAccordion.right}>
          <span style={healthAccordion.summary}>균형도 {balancePct}%</span>
          <span style={{ ...healthAccordion.arrow, transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>⌄</span>
        </span>
      </button>
      <div style={{ ...healthAccordion.body, maxHeight: open ? 900 : 0, opacity: open ? 1 : 0 }}>
        <div style={healthAccordion.inner}>{children}</div>
      </div>
    </div>
  );
}

function AiStatusPill({ state }) {
  const COLORS = { ok: "#21C17A", warn: "#F59E0B", info: "#2563EB", rule: "#64748b" };
  const c = COLORS[state.tone] || "#64748b";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 4, fontSize: 10.5, fontWeight: 700, color: c, background: c + "1A", borderRadius: 999, padding: "2px 9px" }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: c }} />
      {state.text}
    </span>
  );
}

function DemoAccordion({ aiLabel, aiState, onOpenAI, usingRemote, usingOciDb, voiceEnabled, actions }) {
  const [open, setOpen] = useState(false);
  const falling = aiState?.tone === "warn";

  return (
    <div style={demoAccordion.wrap}>
      <div style={demoAccordion.card}>
        <button
          type="button"
          style={demoAccordion.trigger}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <span style={demoAccordion.left}>
            <span style={demoAccordion.icon}>⚙️</span>
            <span style={demoAccordion.title}>데모 기능</span>
          </span>
          <span style={demoAccordion.right}>
            <span style={demoAccordion.badge}>발표용</span>
            <span style={{ ...demoAccordion.arrow, transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>⌄</span>
          </span>
        </button>
        <div style={{ ...demoAccordion.body, maxHeight: open ? 720 : 0, opacity: open ? 1 : 0 }}>
          <div style={demoAccordion.inner}>
            <DemoFeatureRow
              title="방 공유"
              desc="현재 펫 방을 이미지로 저장 및 공유"
              action={actions.capture}
            />
            <DemoFeatureRow
              title="요기요로 보내기"
              desc="추천 메뉴를 요기요 주문 화면으로 전달"
              action={actions.sendOut}
            />
            <DemoFeatureRow
              title="초기화"
              desc="현재 저장된 데이터를 초기화"
              action={actions.reset}
            />
            <DemoFeatureRow
              title="AI 전환"
              desc={
                <>
                  선택: {aiLabel}
                  {aiState && <div><AiStatusPill state={aiState} /></div>}
                </>
              }
              action={<button style={S.devBtnGhost} onClick={onOpenAI} title="AI 전환">AI 전환</button>}
            />
            <DemoFeatureRow
              title="AI 추천"
              desc={falling ? "규칙 엔진이 추천 중 (AI 미연결·폴백)" : `${aiLabel} 추천 사용`}
              meta={voiceEnabled ? null : "음성 OFF"}
            />
            <div style={demoAccordion.note}>
              {usingOciDb
                ? "OCI ADB 의미화 보강 경로가 설정되어 있습니다 — 검수 콘솔(APEX)이 승인한 감성 태그·영양이 시연용 카탈로그 위에 얹히며, 보강 실패 시 기본 데이터만으로 계속 동작합니다(목록은 절대 중단되지 않음)."
                : usingRemote
                  ? "원격 커머스 데이터 연결 상태입니다."
                  : "시연용 데이터입니다 (가상 가맹점 + 북구 공공데이터 실가게). 실서비스에선 요기요 주문 데이터가 연동됩니다."} AI는 키·프록시가 없거나 호출이 실패하면 규칙 엔진으로 자동 전환되며, 위 상태 배지가 실제 동작을 실시간으로 보여줍니다.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DemoFeatureRow({ title, desc, action, meta }) {
  return (
    <div style={demoAccordion.row}>
      <div style={demoAccordion.rowText}>
        <div style={demoAccordion.rowTitle}>{title}</div>
        <div style={demoAccordion.rowDesc}>{desc}</div>
      </div>
      {action ? <div style={demoAccordion.rowAction}>{action}</div> : <span style={demoAccordion.meta}>{meta || "사용 중"}</span>}
    </div>
  );
}

const healthAccordion = {
  card: {
    background: "#fff",
    border: "1px solid #eef2f7",
    borderRadius: 16,
    boxShadow: "0 8px 22px rgba(15,23,42,0.06)",
    marginBottom: 8,
    overflow: "hidden",
  },
  trigger: {
    width: "100%",
    minHeight: 52,
    border: "none",
    background: "#fff",
    padding: "12px 14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    cursor: "pointer",
    fontFamily: "inherit",
    textAlign: "left",
  },
  left: { display: "flex", alignItems: "center", gap: 8, minWidth: 0 },
  icon: {
    width: 26,
    height: 26,
    borderRadius: "50%",
    background: "#FFF1F1",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    flex: "0 0 auto",
  },
  title: { fontSize: 13, fontWeight: 800, color: "#1e293b", lineHeight: 1.25 },
  right: { display: "flex", alignItems: "center", gap: 8, flex: "0 0 auto" },
  summary: {
    fontSize: 11,
    fontWeight: 800,
    color: "#FA0050",
    background: "#FFF1F1",
    borderRadius: 12,
    padding: "4px 8px",
    whiteSpace: "nowrap",
  },
  arrow: {
    color: "#94a3b8",
    fontSize: 17,
    lineHeight: 1,
    transition: "transform 0.22s ease",
  },
  body: {
    overflow: "hidden",
    transition: "max-height 0.28s ease, opacity 0.2s ease",
  },
  inner: { padding: "0 14px 14px" },
};

const demoAccordion = {
  wrap: { padding: "0 18px 8px" },
  card: {
    background: "#fff",
    border: "1px solid #eef2f7",
    borderRadius: 16,
    boxShadow: "0 8px 22px rgba(15,23,42,0.06)",
    overflow: "hidden",
  },
  trigger: {
    width: "100%",
    minHeight: 52,
    border: "none",
    background: "#fff",
    padding: "12px 14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    cursor: "pointer",
    fontFamily: "inherit",
    textAlign: "left",
  },
  left: { display: "flex", alignItems: "center", gap: 8, minWidth: 0 },
  icon: {
    width: 26,
    height: 26,
    borderRadius: "50%",
    background: "#f8fafc",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    flex: "0 0 auto",
  },
  title: { fontSize: 13, fontWeight: 800, color: "#1e293b", lineHeight: 1.25 },
  right: { display: "flex", alignItems: "center", gap: 8, flex: "0 0 auto" },
  badge: {
    fontSize: 11,
    fontWeight: 800,
    color: "#64748b",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: "4px 8px",
    whiteSpace: "nowrap",
  },
  arrow: {
    color: "#94a3b8",
    fontSize: 17,
    lineHeight: 1,
    transition: "transform 0.22s ease",
  },
  body: {
    overflow: "hidden",
    transition: "max-height 0.28s ease, opacity 0.2s ease",
  },
  inner: { display: "flex", flexDirection: "column", gap: 8, padding: "0 14px 14px" },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: "11px 0",
    borderTop: "1px solid #f1f5f9",
  },
  rowText: { minWidth: 0, flex: 1 },
  rowTitle: { fontSize: 13, fontWeight: 800, color: "#1e293b", marginBottom: 3 },
  rowDesc: { fontSize: 10.5, fontWeight: 600, color: "#94a3b8", lineHeight: 1.35 },
  rowAction: { flex: "0 0 auto", display: "flex", alignItems: "center", justifyContent: "flex-end" },
  meta: {
    flex: "0 0 auto",
    fontSize: 11,
    fontWeight: 800,
    color: "#0f766e",
    background: "#f0fdfa",
    border: "1px solid #99f6e4",
    borderRadius: 12,
    padding: "5px 9px",
    whiteSpace: "nowrap",
  },
  note: {
    borderTop: "1px solid #f1f5f9",
    paddingTop: 10,
    fontSize: 10.5,
    fontWeight: 600,
    color: "#94a3b8",
    lineHeight: 1.45,
  },
};

const aiPicker = {
  list: { display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 },
  option: {
    width: "100%",
    minHeight: 58,
    border: "1px solid #e2e8f0",
    background: "#fff",
    borderRadius: 12,
    padding: "10px 12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    cursor: "pointer",
    fontFamily: "inherit",
    textAlign: "left",
  },
  optionActive: {
    borderColor: "#FA0050",
    background: "#FFF1F1",
    boxShadow: "0 8px 18px rgba(250,0,80,0.12)",
  },
  optionText: { minWidth: 0, display: "flex", flexDirection: "column", gap: 3 },
  optionLabel: { fontSize: 13, fontWeight: 800, color: "#1e293b", lineHeight: 1.25 },
  optionId: { fontSize: 11, fontWeight: 700, color: "#94a3b8", lineHeight: 1.2 },
  activeBadge: {
    flex: "0 0 auto",
    fontSize: 11,
    fontWeight: 800,
    color: "#FA0050",
    background: "#fff",
    border: "1px solid #fecaca",
    borderRadius: 12,
    padding: "5px 9px",
    whiteSpace: "nowrap",
  },
  selectBadge: {
    flex: "0 0 auto",
    fontSize: 11,
    fontWeight: 800,
    color: "#475569",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: "5px 9px",
    whiteSpace: "nowrap",
  },
};

const topActions = { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" };
const headerActions = { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" };
const orderActionWrap = { display: "flex", justifyContent: "flex-end", margin: "14px 0 6px" };
