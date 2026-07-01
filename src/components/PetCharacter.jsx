import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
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
export default function PetCharacter({ stats, flash, bubble, listening, roaming = true, voiceEnabled = true, onTap, onStartVoice, onDragStart, onDragMove, onDragEnd, onSettle }) {
  const areaRef = useRef(null);
  const onSettleRef = useRef(onSettle);
  onSettleRef.current = onSettle; // 최신 콜백 유지(로밍 effect 의존성 churn 방지)
  const [pos, setPos] = useState({ x: 50, y: 60 }); // % 기준 (부모 영역 대비)
  const [facing, setFacing] = useState(1);
  const [mode, setMode] = useState("idle"); // idle | walking | dragging
  const bubbleRef = useRef(null);
  const [bub, setBub] = useState(null); // 측정 후 산출한 말풍선 배치 { left, top, side, tailLeft }

  const pressTimer = useRef(null);
  const downInfo = useRef(null);
  const draggingRef = useRef(false);

  const talking = Boolean(bubble);

  /* ---- 말풍선 적응형 배치: 펫 위치 + 말풍선 "실측 크기"로 프레임 안에 둠 ----
     위가 기본, 위로 넘치면 아래, 둘 다 빠듯하면 공간 큰 쪽. 가로는 프레임 안으로 클램프.
     visibility:hidden 상태에서도 offset 크기는 측정되므로 깜빡임 없이 1프레임 내 확정. */
  useLayoutEffect(() => {
    if (!bubble) { setBub(null); return; }
    const el = bubbleRef.current, area = areaRef.current;
    if (!el || !area) return;
    const aw = area.clientWidth, ah = area.clientHeight;
    const bw = el.offsetWidth, bh = el.offsetHeight;
    const gap = Math.round(stats.stage.size / 2 + 14);
    const petCX = (pos.x / 100) * aw;
    const petCY = (pos.y / 100) * ah;

    const fitsTop = petCY - gap - bh >= 2;
    const fitsBottom = petCY + gap + bh <= ah - 2;
    const side = fitsTop ? "top" : fitsBottom ? "bottom" : petCY > ah / 2 ? "top" : "bottom";
    let top = side === "top" ? petCY - gap - bh : petCY + gap;
    top = Math.max(2, Math.min(top, ah - bh - 2)); // 세로 최종 클램프

    let left = petCX - bw / 2;
    left = Math.max(2, Math.min(left, aw - bw - 2)); // 가로 클램프
    const tailLeft = Math.max(12, Math.min(petCX - left, bw - 12)); // 꼬리는 펫을 가리킴

    setBub({ left, top, side, tailLeft });
  }, [bubble, pos.x, pos.y, stats.stage.size]);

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
      setTimeout(() => {
        setMode((m) => (m === "walking" ? "idle" : m));
        if (onSettleRef.current) onSettleRef.current({ x: nx, y: ny }); // 도착 → 데코 상호작용 판정
      }, 2200);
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

  // 최초 1회 드래그 힌트(#10) — 펫이 옮길 수 있다는 걸 알려 발견성↑ + 정보 가림 회피 유도.
  const [showHint, setShowHint] = useState(() => {
    try { return roaming && !localStorage.getItem("pet_drag_hint_seen"); } catch { return false; }
  });
  const dismissHint = () => {
    setShowHint(false);
    try { localStorage.setItem("pet_drag_hint_seen", "1"); } catch { /* noop */ }
  };
  useEffect(() => {
    if (!showHint) return;
    const t = setTimeout(dismissHint, 5000);
    return () => clearTimeout(t);
  }, [showHint]);
  useEffect(() => {
    if (mode === "dragging" && showHint) dismissHint(); // 옮기기 시작하면 즉시 종료
  }, [mode, showHint]);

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
          WebkitUserSelect: "none",
          userSelect: "none",
          WebkitTouchCallout: "none",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <PetAvatar stage={stats.stage} macro={stats.personality} mood={avatarMood} />
      </div>

      {/* 말풍선 — 실측 크기 기반 적응형 배치(위/아래/좌우 클램프). 마이크는 아이콘만 우측 하단 */}
      {bubble && (
        <div
          ref={bubbleRef}
          style={{
            ...S.bubble,
            left: bub ? bub.left : 0,
            top: bub ? bub.top : 0,
            transform: "none",
            visibility: bub ? "visible" : "hidden", // 측정 전엔 숨겨 깜빡임 방지
            pointerEvents: "auto",
          }}
        >
          <div style={S.bubbleText}>{bubble.text}</div>
          {voiceEnabled && (
            <div style={S.micRow}>
              <button
                style={{ ...S.micMini, background: listening ? "#EF4444" : "#FF5A5F" }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onStartVoice}
                title={listening ? "듣는 중" : "말하기"}
                aria-label={listening ? "듣는 중" : "말하기"}
              >
                <MicIcon listening={listening} />
              </button>
            </div>
          )}
          <div
            style={{
              ...(bub && bub.side === "bottom" ? S.bubbleTailUp : S.bubbleTail),
              left: bub ? bub.tailLeft : "50%",
            }}
          />
        </div>
      )}

      {/* 최초 드래그 힌트 — 펫 아래에(말풍선은 위/옆이라 겹치지 않음) (#10) */}
      {showHint && (
        <div
          style={{
            position: "absolute",
            left: `${pos.x}%`,
            top: `${pos.y}%`,
            transform: "translate(-50%, 46px)",
            background: "rgba(15,23,42,0.9)",
            color: "#fff",
            fontSize: 11.5,
            fontWeight: 700,
            padding: "6px 11px",
            borderRadius: 12,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            zIndex: 6,
            boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
          }}
        >
          꾹 눌러서 나를 옮겨봐 🐾
        </div>
      )}
    </div>
  );
}
