import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { S } from "./styles.js";
import PetAvatar from "./PetAvatar.jsx";
import HealthcareModal from "./HealthcareModal.jsx";
import { drawWheel, winnerIndex } from "../engine/rouletteWheel.js";

const SPIN_LINES = ["빙글빙글", "뭐가 나올까?", "긴장된다", "잘 골라줄게!"];

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function RouletteModal({
  pool,
  stats,
  intro,
  reason,
  allergyExcluded = 0,
  allergyDetail = [],
  allergies = [],
  allergens = {},
  onToggleAllergy,
  onPick,
  onClose,
}) {
  const canvasRef = useRef(null);
  const angleRef = useRef(Math.random() * 2 * Math.PI);
  const rafRef = useRef(0);
  const spinningRef = useRef(false);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [spinLine, setSpinLine] = useState(SPIN_LINES[0]);
  const [healthOpen, setHealthOpen] = useState(false);
  const [allergyOpen, setAllergyOpen] = useState(false); // 제외 내역 [자세히] 토글(P1-5)

  const petLine = useMemo(() => {
    if (result) return `${result.name} 어때? 오늘 기분에 잘 맞을 것 같아!`;
    if (spinning) return spinLine;
    return intro || "어디 보자, 뭐가 나올까?";
  }, [result, spinning, spinLine, intro]);

  // 근거 정합(P0-2): 당첨 확정 후엔 당첨 메뉴 기준 근거(_emotionWhy)로 교체해
  // "결과=베이글인데 근거는 파닭" 불일치를 없앤다. 당첨 근거가 없으면 풀 기준 근거를
  // "후보군 근거"로 라벨링해 오독 방지(스핀 전에도 근거는 후보군 기준이므로 동일 라벨).
  const shownReason = useMemo(() => {
    if (result?._emotionWhy) return { label: `«${result.name}» 추천 근거`, text: result._emotionWhy };
    if (reason) return { label: "후보군 근거", text: reason };
    return null;
  }, [result, reason]);

  const petMood = spinning || result ? "talking" : "idle";

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawWheel(ctx, pool, angleRef.current);
  }, [pool]);

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    spinningRef.current = false;
  }, []);

  // ESC 로 닫기(P2 접근성) — 스핀 중엔 결과 확정 전이므로 배경 클릭과 동일하게 무시.
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !spinningRef.current) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!spinning) return undefined;
    setSpinLine(rand(SPIN_LINES));
    const id = setInterval(() => setSpinLine(rand(SPIN_LINES)), 900);
    return () => clearInterval(id);
  }, [spinning]);

  const spin = useCallback(() => {
    if (spinningRef.current || !pool.length) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    cancelAnimationFrame(rafRef.current);
    spinningRef.current = true;
    setSpinning(true);
    setResult(null);

    // 스핀 물리: 마찰 0.96 으로 ~2.5초에 감속(기존 0.985 는 ~7초라 "멈춘 듯" 보였음).
    // MAX_MS 는 탭이 백그라운드로 가 rAF 가 멈췄다 돌아왔을 때 즉시 결과를 확정하는
    // 안전망(정상 스핀은 그전에 끝남).
    let velocity = 0.45 + Math.random() * 0.25;
    const friction = 0.96;
    const start = performance.now();
    const MAX_MS = 3500;

    const step = () => {
      if (velocity < 0.001 || performance.now() - start > MAX_MS) {
        spinningRef.current = false;
        setSpinning(false);
        setResult(pool[winnerIndex(pool.length, angleRef.current)]);
        return;
      }
      angleRef.current += velocity;
      velocity *= friction;
      drawWheel(ctx, pool, angleRef.current);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [pool]);

  return (
    <div style={S.modalBg} onClick={() => !spinning && onClose()}>
      <div style={{ ...S.modal, width: 320, position: "relative", overflow: "visible" }} onClick={(e) => e.stopPropagation()}>
        <button style={W.close} onClick={onClose} aria-label="닫기" title="닫기">×</button>
        <div style={S.modalTitle}>
          {spinning ? "빙글빙글" : result ? "오늘은 이거!" : "룰렛을 돌려봐"}
        </div>

        <div style={W.wrap}>
          <div style={W.pointer} />
          <div style={W.center}>🍽️</div>
          <canvas ref={canvasRef} width={300} height={300} style={W.canvas} />

          {stats && (
            <div style={W.petPerch}>
              <div style={{ ...W.petBubble, animation: spinning ? "bubbleNudge 0.9s ease-in-out infinite" : "none" }}>
                {petLine}
                <div style={W.petBubbleTail} />
              </div>
              <div style={{ animation: spinning ? "petCheer 0.6s ease-in-out infinite" : "none", transformOrigin: "center bottom" }}>
                <PetAvatar stage={stats.stage} macro={stats.personality} mood={petMood} size={62} />
              </div>
            </div>
          )}
        </div>

        {shownReason && <div style={W.reason}>{shownReason.label}: {shownReason.text}</div>}
        {allergyExcluded > 0 && (
          <div style={{ fontSize: 11.5, fontWeight: 700, color: "#0f766e", background: "#f0fdfa", border: "1px solid #99f6e4", borderRadius: 10, padding: "7px 11px", marginBottom: 10, textAlign: "center" }}>
            🛡️ 알레르기 포함 메뉴 {allergyExcluded}개를 뺐어요
            {/* "뺐어요자세히" 붙어 읽힘(Codex §4) → " · " 구분자 + 독립 aria-label */}
            {allergyDetail.length > 0 && (
              <>
                {" · "}
                <button
                  type="button"
                  style={W.detailBtn}
                  onClick={() => setAllergyOpen((o) => !o)}
                  aria-label={allergyOpen ? "알레르기 제외 메뉴 접기" : "알레르기 제외 메뉴 자세히 보기"}
                >
                  {allergyOpen ? "접기" : "자세히"}
                </button>
              </>
            )}
            {allergyOpen && allergyDetail.map((d) => (
              <div key={d.key} style={W.detailRow}>
                🚫 {d.label} 포함 {d.names.length}개 — {d.names.slice(0, 6).join(", ")}
                {d.names.length > 6 ? ` 외 ${d.names.length - 6}개` : ""}
              </div>
            ))}
          </div>
        )}

        {onToggleAllergy && (
          <button
            type="button"
            style={{ ...W.healthBtn, opacity: spinning ? 0.55 : 1 }}
            onClick={() => setHealthOpen(true)}
            disabled={spinning}
          >
            헬스케어 · 알레르기
            {allergies.length ? <span style={W.healthCount}>{allergies.length}</span> : null}
          </button>
        )}

        {!result && (
          <button style={{ ...S.modalPrimary, width: "100%", opacity: spinning ? 0.6 : 1 }} onClick={spin} disabled={spinning}>
            {spinning ? "돌리는 중" : "돌리기"}
          </button>
        )}

        {result && !spinning && (
          <>
            <div style={W.result}>
              <div style={W.resName}>{result.name}</div>
              {result.shop && (
                <div style={W.shopLine}>
                  {result.area} · {result.shop}
                  {result.rating != null && <span style={W.shopMeta}> · ★ {result.rating}</span>}
                  {result.eta && <span style={W.shopMeta}> · {result.eta}분</span>}
                </div>
              )}
              <div style={W.badges}>
                <span style={W.kcal}>{result.kcal}kcal</span>
                <span style={W.badge}>탄수 {result.carbs}g</span>
                <span style={W.badge}>단백 {result.protein}g</span>
                <span style={W.badge}>지방 {result.fat}g</span>
              </div>
              <div style={{ fontSize: 10.5, color: "#94a3b8", marginTop: 6, textAlign: "center" }}>
                식약처 DB 기준 추정 영양 · 1인분
              </div>
              {result.cat && <div style={W.cat}>{result.cat}</div>}
            </div>
            <div style={S.modalActions}>
              <button style={S.modalPrimary} onClick={() => onPick(result)}>이거 먹을래</button>
              <button style={S.modalGhost} onClick={spin}>다시 돌리기</button>
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes petCheer { 0%,100%{transform:translateY(0) rotate(-4deg)} 50%{transform:translateY(-6px) rotate(4deg)} }
        @keyframes bubbleNudge { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-2px)} }
      `}</style>

      {healthOpen && (
        <HealthcareModal
          allergens={allergens}
          selected={allergies}
          onToggle={onToggleAllergy}
          onClose={() => setHealthOpen(false)}
        />
      )}
    </div>
  );
}

const W = {
  wrap: { position: "relative", width: 240, height: 240, margin: "108px auto 16px" },
  canvas: { width: 240, height: 240, display: "block" },
  close: { position: "absolute", top: 10, left: 10, zIndex: 5, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, border: "none", borderRadius: "50%", background: "#f1f5f9", color: "#64748b", fontSize: 18, fontWeight: 700, lineHeight: 1, cursor: "pointer" },
  pointer: {
    position: "absolute", top: -2, left: "50%", transform: "translateX(-50%)", zIndex: 2,
    width: 0, height: 0, borderLeft: "10px solid transparent", borderRight: "10px solid transparent",
    borderTop: "18px solid #FA0050", filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.25))",
  },
  center: {
    position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", zIndex: 2,
    width: 42, height: 42, borderRadius: 21, background: "#fff", boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20,
  },
  petPerch: {
    position: "absolute", top: -100, right: -36, zIndex: 4,
    display: "flex", alignItems: "flex-end", gap: 4,
    pointerEvents: "none",
    filter: "drop-shadow(0 6px 6px rgba(0,0,0,0.18))",
  },
  petBubble: {
    background: "#fff", color: "#334155", fontSize: 11.5, fontWeight: 600, lineHeight: 1.35,
    padding: "7px 10px", borderRadius: 12, boxShadow: "0 6px 16px rgba(0,0,0,0.12)",
    maxWidth: 140, position: "relative", marginBottom: 18,
  },
  petBubbleTail: {
    position: "absolute", right: -6, bottom: 10,
    width: 0, height: 0, borderTop: "6px solid transparent", borderBottom: "6px solid transparent",
    borderLeft: "8px solid #fff",
  },
  reason: { fontSize: 11.5, fontWeight: 600, color: "#475569", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "8px 11px", marginBottom: 12, lineHeight: 1.4, textAlign: "center" },
  detailBtn: { border: "none", background: "transparent", color: "#0d9488", fontSize: 11, fontWeight: 800, cursor: "pointer", textDecoration: "underline", padding: 0, fontFamily: "inherit" },
  detailRow: { marginTop: 6, fontSize: 10.5, fontWeight: 600, color: "#115e59", textAlign: "left", lineHeight: 1.45 },
  healthBtn: { width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, border: "1px solid #ddd6fe", background: "#faf5ff", color: "#6d28d9", borderRadius: 12, padding: "10px 12px", marginBottom: 12, fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" },
  healthCount: { minWidth: 18, height: 18, borderRadius: 9, background: "#7c3aed", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 900 },
  result: { textAlign: "center", marginBottom: 14 },
  resName: { fontSize: 20, fontWeight: 800, color: "#1e293b", marginBottom: 4 },
  shopLine: { fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 8 },
  shopMeta: { color: "#f59e0b" },
  badges: { display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", marginBottom: 6 },
  kcal: { fontSize: 12, fontWeight: 700, color: "#FA0050", background: "#FFF1F1", border: "1px solid #fecaca", padding: "4px 9px", borderRadius: 12 },
  badge: { fontSize: 12, fontWeight: 600, color: "#475569", background: "#f1f5f9", padding: "4px 9px", borderRadius: 12 },
  cat: { fontSize: 11, color: "#94a3b8" },
};
