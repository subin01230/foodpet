import React, { useState, useEffect, useRef, useCallback } from "react";
import { S } from "./styles.js";
import { drawWheel, winnerIndex } from "../engine/rouletteWheel.js";

/* ============================================================================
   RouletteModal — 캔버스 회전판 룰렛 (health-app 룰렛 추출·모듈화)
   ----------------------------------------------------------------------------
   pool: 추천 음식 배열 / onPick(food): 선택 확정 / onClose(): 닫기
   회전판 그리기·당첨 계산은 engine/rouletteWheel.js, 물리 회전은 여기서.
============================================================================ */
export default function RouletteModal({ pool, onPick, onClose }) {
  const canvasRef = useRef(null);
  const angleRef = useRef(Math.random() * 2 * Math.PI); // 시작 각도 랜덤
  const rafRef = useRef(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);

  // 초기/풀 변경 시 룰렛판 한 번 그려두기
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawWheel(ctx, pool, angleRef.current);
  }, [pool]);

  // 언마운트 시 애니메이션 정리
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const spin = useCallback(() => {
    if (spinning || !pool.length) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    setSpinning(true);
    setResult(null);

    // 물리 회전: 초기 각속도에서 마찰력으로 서서히 감속
    let velocity = 0.3 + Math.random() * 0.2;
    const friction = 0.985;

    const step = () => {
      if (velocity < 0.001) {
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
  }, [spinning, pool]);

  return (
    <div style={S.modalBg} onClick={() => !spinning && onClose()}>
      <div style={S.modal} onClick={(e) => e.stopPropagation()}>
        <div style={S.modalTitle}>
          {spinning ? "두구두구…" : result ? "오늘은 이거다! 🎉" : "룰렛을 돌려봐!"}
        </div>

        <div style={W.wrap}>
          <div style={W.pointer} />
          <div style={W.center}>🎯</div>
          <canvas ref={canvasRef} width={300} height={300} style={W.canvas} />
        </div>

        {!result && (
          <button style={{ ...S.modalPrimary, width: "100%", opacity: spinning ? 0.6 : 1 }} onClick={spin} disabled={spinning}>
            {spinning ? "돌리는 중…" : "돌리기! 🎡"}
          </button>
        )}

        {result && !spinning && (
          <>
            <div style={W.result}>
              <div style={W.resName}>{result.name}</div>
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
    </div>
  );
}

const W = {
  wrap: { position: "relative", width: 240, height: 240, margin: "4px auto 16px" },
  canvas: { width: 240, height: 240, display: "block" },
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
  result: { textAlign: "center", marginBottom: 14 },
  resName: { fontSize: 20, fontWeight: 800, color: "#1e293b", marginBottom: 8 },
  badges: { display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", marginBottom: 6 },
  kcal: { fontSize: 12, fontWeight: 700, color: "#FF5A5F", background: "#FFF1F1", border: "1px solid #fecaca", padding: "4px 9px", borderRadius: 12 },
  badge: { fontSize: 12, fontWeight: 600, color: "#475569", background: "#f1f5f9", padding: "4px 9px", borderRadius: 12 },
  cat: { fontSize: 11, color: "#94a3b8" },
};
