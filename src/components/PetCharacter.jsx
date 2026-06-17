import React, { useState, useEffect, useRef } from "react";
import PetAvatar from "./PetAvatar.jsx";
import { MicIcon } from "./ui.jsx";
import { S, clamp } from "./styles.js";

/* ============================================================================
   PetCharacter — 펫 전용 공간(로밍 영역) + 탭/드래그/음성 트리거
   ----------------------------------------------------------------------------
   "물리적 행동"만 담당합니다(위치/이동/제스처). 무엇을 말할지(대화 로직)는
   상위(PetSpace)가 결정해 bubble/onTap/onStartVoice 로 주입합니다.

   props:
     stats        : computeStats 결과 (외형/말풍선 위치 계산용)
     flash        : 'level' | 'evolve' | null (레벨업/진화 연출)
     bubble       : { text } | null
     listening    : 음성 인식 중 여부
     roaming      : 자유 로밍 on/off
     voiceEnabled : 말하기(마이크) 버튼 노출 여부
     onTap()      : 탭 제스처 발생
     onStartVoice(): 말풍선의 마이크 버튼 클릭
============================================================================ */
export default function PetCharacter({ stats, flash, bubble, listening, roaming = true, voiceEnabled = true, onTap, onStartVoice }) {
  const areaRef = useRef(null);
  const [pos, setPos] = useState({ x: 50, y: 55 }); // % 기준
  const [facing, setFacing] = useState(1);
  const [mode, setMode] = useState("idle"); // idle | walking | dragging

  const pressTimer = useRef(null);
  const downInfo = useRef(null);
  const draggingRef = useRef(false);

  const talking = Boolean(bubble);

  /* ---- 자유 로밍: idle일 때 주기적으로 새 목표로 걷기 ---- */
  useEffect(() => {
    if (!roaming || mode === "dragging" || talking) return;
    const id = setInterval(() => {
      if (draggingRef.current) return;
      const nx = 12 + Math.random() * 76;
      const ny = 35 + Math.random() * 45;
      setFacing(nx > pos.x ? 1 : -1);
      setMode("walking");
      setPos({ x: nx, y: ny });
      setTimeout(() => setMode((m) => (m === "walking" ? "idle" : m)), 2200);
    }, 3200);
    return () => clearInterval(id);
  }, [mode, pos.x, talking, roaming]);

  const getRelPos = (e) => {
    const r = areaRef.current.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: ((cx - r.left) / r.width) * 100, y: ((cy - r.top) / r.height) * 100 };
  };

  /* ---- 포인터: 탭 vs 롱프레스(드래그) 구분 ---- */
  const onPointerDown = (e) => {
    e.preventDefault();
    const p = getRelPos(e);
    downInfo.current = { ...p, t: Date.now(), moved: false };
    pressTimer.current = setTimeout(() => {
      draggingRef.current = true;
      setMode("dragging");
      navigator.vibrate && navigator.vibrate(15);
    }, 420);
  };

  const onPointerMove = (e) => {
    if (!downInfo.current) return;
    const p = getRelPos(e);
    const dist = Math.hypot(p.x - downInfo.current.x, p.y - downInfo.current.y);
    if (dist > 4) downInfo.current.moved = true;
    if (draggingRef.current) {
      setFacing(p.x > pos.x ? 1 : -1);
      setPos({ x: clamp(p.x, 6, 94), y: clamp(p.y, 25, 88) });
    } else if (downInfo.current.moved && Date.now() - downInfo.current.t < 420) {
      clearTimeout(pressTimer.current); // 드래그 전 움직임 → 롱프레스 취소
    }
  };

  const onPointerUp = () => {
    clearTimeout(pressTimer.current);
    const info = downInfo.current;
    downInfo.current = null;
    if (draggingRef.current) {
      draggingRef.current = false;
      setMode("idle");
      return;
    }
    if (info && !info.moved && Date.now() - info.t < 400) onTap(); // 탭
  };

  const avatarMood = mode === "dragging" ? "idle" : talking ? "talking" : mode;

  return (
    <div
      ref={areaRef}
      style={S.space}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <div style={S.floor} />
      <div style={S.windowDeco} />

      {flash && (
        <div style={{ ...S.flash, background: flash === "evolve" ? "rgba(110,231,183,0.35)" : "rgba(252,211,77,0.3)" }} />
      )}

      {/* 캐릭터 */}
      <div
        style={{
          ...S.pet,
          left: `${pos.x}%`,
          top: `${pos.y}%`,
          transition: mode === "dragging" ? "none" : "left 2s ease-in-out, top 2s ease-in-out",
          cursor: mode === "dragging" ? "grabbing" : "pointer",
          transform: `translate(-50%, -50%) scaleX(${facing})`,
          filter: mode === "dragging" ? "drop-shadow(0 12px 10px rgba(0,0,0,0.25))" : "drop-shadow(0 6px 5px rgba(0,0,0,0.15))",
        }}
      >
        <PetAvatar stage={stats.stage} macro={stats.macro} mood={avatarMood} />
      </div>

      {/* 말풍선 + 음성 버튼 */}
      {bubble && (
        <div style={{ ...S.bubble, left: `${clamp(pos.x, 22, 78)}%`, top: `${clamp(pos.y - (stats.stage.size / 4 + 14), 6, 70)}%`, transform: "translateX(-50%)" }}>
          <div style={S.bubbleText}>{bubble.text}</div>
          {voiceEnabled && (
            <button
              style={{ ...S.micBtn, background: listening ? "#EF4444" : "#FF5A5F" }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onStartVoice}
            >
              <MicIcon listening={listening} />
              {listening ? "듣는 중" : "말하기"}
            </button>
          )}
          <div style={S.bubbleTail} />
        </div>
      )}
    </div>
  );
}
