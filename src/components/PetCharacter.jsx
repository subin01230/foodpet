import React, { useState, useEffect, useRef } from "react";
import PetAvatar from "./PetAvatar.jsx";
import { MicIcon } from "./ui.jsx";
import { S, clamp } from "./styles.js";

/* ============================================================================
   PetCharacter — 배경 위에 떠 있는 펫 오버레이 (로밍/탭/드래그/음성 트리거)
   ----------------------------------------------------------------------------
   "물리적 행동"만 담당합니다(위치/이동/제스처). 무엇을 말할지(대화 로직)는
   상위가 결정해 bubble/onTap/onStartVoice 로 주입합니다.

   배경은 부모가 제공합니다. 이 컴포넌트는 부모를 가득 채우는 투명 레이어로,
   포인터 이벤트는 펫(과 말풍선)에만 살아있어 아래 화면(요기요 등)은 그대로
   스크롤·터치됩니다. → 그래서 같은 펫을 "코지룸"이든 "요기요 화면"이든 그 위에 띄움.

   props:
     stats        : computeStats 결과 (외형/말풍선 위치 계산용)
     flash        : 'level' | 'evolve' | null (레벨업/진화 연출)
     bubble       : { text } | null
     listening    : 음성 인식 중 여부
     roaming      : 자유 로밍 on/off
     voiceEnabled : 말하기(마이크) 버튼 노출 여부
     onTap()      : 탭 제스처 발생
     onStartVoice(): 말풍선의 마이크 버튼 클릭
     onDragStart(): 드래그(롱프레스) 시작 — 드롭존 표시용
     onDragMove({x,y}) : 드래그 중 포인터 화면좌표 — 드롭존 호버 판정용
     onDragEnd({x,y}|null) : 드래그 종료 — 드롭 위치 판정용
============================================================================ */
export default function PetCharacter({ stats, flash, bubble, listening, roaming = true, voiceEnabled = true, onTap, onStartVoice, onDragStart, onDragMove, onDragEnd }) {
  const areaRef = useRef(null);
  const [pos, setPos] = useState({ x: 50, y: 60 }); // % 기준 (부모 영역 대비)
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
      const nx = 14 + Math.random() * 72;
      const ny = 28 + Math.random() * 48;
      setFacing(nx > pos.x ? 1 : -1);
      setMode("walking");
      setPos({ x: nx, y: ny });
      setTimeout(() => setMode((m) => (m === "walking" ? "idle" : m)), 2200);
    }, 3200);
    return () => clearInterval(id);
  }, [mode, pos.x, talking, roaming]);

  const getRelPos = (e) => {
    const r = areaRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };

  /* ---- 포인터: 탭 vs 롱프레스(드래그). 펫 위에서만 발생, 포인터 캡처로 추적 ---- */
  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = getRelPos(e);
    downInfo.current = { ...p, t: Date.now(), moved: false };
    pressTimer.current = setTimeout(() => {
      draggingRef.current = true;
      setMode("dragging");
      navigator.vibrate && navigator.vibrate(15);
      onDragStart && onDragStart();
    }, 420);
  };

  const onPointerMove = (e) => {
    if (!downInfo.current) return;
    const p = getRelPos(e);
    const dist = Math.hypot(p.x - downInfo.current.x, p.y - downInfo.current.y);
    if (dist > 4) downInfo.current.moved = true;
    if (draggingRef.current) {
      setFacing(p.x > pos.x ? 1 : -1);
      setPos({ x: clamp(p.x, 6, 94), y: clamp(p.y, 8, 92) });
      onDragMove && onDragMove({ x: e.clientX, y: e.clientY });
    } else if (downInfo.current.moved && Date.now() - downInfo.current.t < 420) {
      clearTimeout(pressTimer.current); // 드래그 전 움직임 → 롱프레스 취소
    }
  };

  const onPointerUp = (e) => {
    clearTimeout(pressTimer.current);
    const info = downInfo.current;
    downInfo.current = null;
    if (draggingRef.current) {
      draggingRef.current = false;
      setMode("idle");
      onDragEnd && onDragEnd(e ? { x: e.clientX, y: e.clientY } : null);
      return;
    }
    if (info && !info.moved && Date.now() - info.t < 400) onTap(); // 탭
  };

  const avatarMood = mode === "dragging" ? "idle" : talking ? "talking" : mode;

  return (
    <div ref={areaRef} style={S.petOverlay}>
      {flash && (
        <div style={{ ...S.flash, background: flash === "evolve" ? "rgba(110,231,183,0.35)" : "rgba(252,211,77,0.3)" }} />
      )}

      {/* 캐릭터 (포인터 이벤트는 여기만 살아있음) */}
      <div
        style={{
          ...S.pet,
          left: `${pos.x}%`,
          top: `${pos.y}%`,
          transition: mode === "dragging" ? "none" : "left 2s ease-in-out, top 2s ease-in-out",
          cursor: mode === "dragging" ? "grabbing" : "pointer",
          transform: `translate(-50%, -50%) scaleX(${facing})`,
          filter: mode === "dragging" ? "drop-shadow(0 12px 12px rgba(0,0,0,0.3))" : "drop-shadow(0 6px 6px rgba(0,0,0,0.22))",
          pointerEvents: "auto",
          touchAction: "none",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <PetAvatar stage={stats.stage} macro={stats.macro} mood={avatarMood} />
      </div>

      {/* 말풍선 + 음성 버튼 — 펫 크기만큼 픽셀로 위에 띄워 펫을 가리지 않게 */}
      {bubble && (
        <div style={{ ...S.bubble, left: `${clamp(pos.x, 24, 76)}%`, top: `${clamp(pos.y, 8, 94)}%`, transform: `translate(-50%, calc(-100% - ${Math.round(stats.stage.size / 2 + 16)}px))`, pointerEvents: "auto" }}>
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
