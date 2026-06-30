import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { S } from "./styles.js";
import PetAvatar from "./PetAvatar.jsx";
import { drawWheel, winnerIndex } from "../engine/rouletteWheel.js";

/* ============================================================================
   RouletteModal — 캔버스 회전판 룰렛 + 펫이 룰렛 가장자리에서 공감
   ----------------------------------------------------------------------------
   props:
     pool       : 추천 음식 배열
     stats      : 펫 스탯(stage/macro) → 모달 안 펫 아바타가 됨
     intro      : 처음 띄울 공감 멘트 (없으면 기본 문구)
     onPick(f)  : 결과 확정 / onClose() : 모달 닫기
   회전판 그리기·당첨 계산은 engine/rouletteWheel.js, 물리 회전은 여기서.
============================================================================ */

// 회전 단계별 응원 멘트 (랜덤 풀)
const SPIN_LINES = ["두구두구…!", "뭐가 나올까~", "긴장된다…", "잘 골라줄게!"];
function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export default function RouletteModal({ pool, stats, intro, reason, onPick, onClose }) {
  const canvasRef = useRef(null);
  const angleRef = useRef(Math.random() * 2 * Math.PI);
  const rafRef = useRef(0);
  const spinningRef = useRef(false); // state 업데이트 지연과 무관한 즉시 가드
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [spinLine, setSpinLine] = useState(SPIN_LINES[0]);

  // 단계별 펫 멘트
  const petLine = useMemo(() => {
    if (result) return `«${result.name}» 어때? 오늘 기분에 딱일 것 같아! 🎯`;
    if (spinning) return spinLine;
    return intro || "어디 보자… 뭐가 나올까? 👀";
  }, [result, spinning, spinLine, intro]);

  // 펫의 mood (idle | talking)
  const petMood = spinning || result ? "talking" : "idle";

  // 초기/풀 변경 시 룰렛판 한 번 그려두기
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawWheel(ctx, pool, angleRef.current);
  }, [pool]);

  // 언마운트 시 애니메이션 정리
  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    spinningRef.current = false;
  }, []);

  // 회전 중 응원 멘트 주기적 갱신 (단조롭지 않게)
  useEffect(() => {
    if (!spinning) return;
    setSpinLine(rand(SPIN_LINES));
    const id = setInterval(() => setSpinLine(rand(SPIN_LINES)), 900);
    return () => clearInterval(id);
  }, [spinning]);

  // useCallback 의존성을 [pool] 로 줄이고, 가드는 ref 로. setSpinning 의 비동기
  // 업데이트 사이에 두 번째 spin 이 들어와도 안전하게 동작한다.
  const spin = useCallback(() => {
    if (spinningRef.current || !pool.length) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    // 이전 회전의 rAF 가 남아있다면 명시적으로 정리 (다시 돌리기 안전망)
    cancelAnimationFrame(rafRef.current);

    spinningRef.current = true;
    setSpinning(true);
    setResult(null);

    // 물리 회전: 초기 각속도 → 마찰력으로 서서히 감속
    let velocity = 0.3 + Math.random() * 0.2;
    const friction = 0.985;

    const step = () => {
      if (velocity < 0.001) {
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
        <button style={W.close} onClick={onClose} aria-label="닫기" title="닫기">✕</button>
        <div style={S.modalTitle}>
          {spinning ? "두구두구…" : result ? "오늘은 이거다! 🎉" : "룰렛을 돌려봐!"}
        </div>

        <div style={W.wrap}>
          <div style={W.pointer} />
          <div style={W.center}>🎯</div>
          <canvas ref={canvasRef} width={300} height={300} style={W.canvas} />

          {/* 펫 — 룰렛 가장자리(1시 방향)에 살짝 걸쳐 자리잡음 + 공감 말풍선 */}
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

        {/* Gemini 재정렬 근거 — "왜 이 순서인지"(감정 반영). 설명가능 추천을 화면에 노출. */}
        {reason && <div style={W.reason}>🤖 {reason}</div>}

        {!result && (
          <button style={{ ...S.modalPrimary, width: "100%", opacity: spinning ? 0.6 : 1 }} onClick={spin} disabled={spinning}>
            {spinning ? "돌리는 중…" : "돌리기! 🎡"}
          </button>
        )}

        {result && !spinning && (
          <>
            <div style={W.result}>
              <div style={W.resName}>{result.name}</div>
              {result.shop && (
                <div style={W.shopLine}>
                  📍 {result.area} · {result.shop}
                  {result.rating != null && <span style={W.shopMeta}> · ⭐{result.rating}</span>}
                  {result.eta && <span style={W.shopMeta}> · 🛵 {result.eta}분</span>}
                </div>
              )}
              <div style={W.badges}>
                <span style={W.kcal}>🔥 {result.kcal}kcal</span>
                <span style={W.badge}>탄 {result.carbs}g</span>
                <span style={W.badge}>단 {result.protein}g</span>
                <span style={W.badge}>지 {result.fat}g</span>
              </div>
              {result.cat && <div style={W.cat}>{result.cat}</div>}
            </div>
            <div style={S.modalActions}>
              <button style={S.modalPrimary} onClick={() => onPick(result)}>이거 먹을래!</button>
              <button style={S.modalGhost} onClick={spin}>다시 돌리기</button>
            </div>
          </>
        )}
      </div>

      {/* 룰렛 전용 키프레임 (모달 안에서만 필요) */}
      <style>{`
        @keyframes petCheer { 0%,100%{transform:translateY(0) rotate(-4deg)} 50%{transform:translateY(-6px) rotate(4deg)} }
        @keyframes bubbleNudge { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-2px)} }
      `}</style>
    </div>
  );
}

const W = {
  wrap: { position: "relative", width: 240, height: 240, margin: "4px auto 16px" },
  canvas: { width: 240, height: 240, display: "block" },
  close: { position: "absolute", top: 10, left: 10, zIndex: 5, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, border: "none", borderRadius: "50%", background: "#f1f5f9", color: "#64748b", fontSize: 15, fontWeight: 700, lineHeight: 1, cursor: "pointer" },
  pointer: {
    position: "absolute", top: -2, left: "50%", transform: "translateX(-50%)", zIndex: 2,
    width: 0, height: 0, borderLeft: "10px solid transparent", borderRight: "10px solid transparent",
    borderTop: "18px solid #FF5A5F", filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.25))",
  },
  center: {
    position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", zIndex: 2,
    width: 42, height: 42, borderRadius: 21, background: "#fff", boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20,
  },

  // 펫이 룰렛 가장자리(우상단)에 자리잡음 — 회전판 글씨를 안 가리도록 살짝 바깥쪽으로
  petPerch: {
    position: "absolute", top: -22, right: -36, zIndex: 4,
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

  result: { textAlign: "center", marginBottom: 14 },
  resName: { fontSize: 20, fontWeight: 800, color: "#1e293b", marginBottom: 4 },
  shopLine: { fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 8 },
  shopMeta: { color: "#f59e0b" },
  badges: { display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", marginBottom: 6 },
  kcal: { fontSize: 12, fontWeight: 700, color: "#FF5A5F", background: "#FFF1F1", border: "1px solid #fecaca", padding: "4px 9px", borderRadius: 12 },
  badge: { fontSize: 12, fontWeight: 600, color: "#475569", background: "#f1f5f9", padding: "4px 9px", borderRadius: 12 },
  cat: { fontSize: 11, color: "#94a3b8" },
};
