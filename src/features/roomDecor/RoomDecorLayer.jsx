import React, { useRef, useState } from "react";
import { FEATURES } from "../../config.js";
import { DECOR_CATALOG } from "./decorCatalog.js";
import DecorSprite from "./DecorSprite.jsx";

/* ============================================================================
   RoomDecorLayer (Track P / 룸 꾸미기) — 보유 데코를 무대에 배치 + 꾹 눌러 이동
   ----------------------------------------------------------------------------
   입력: owned(보유 키[]), positions(키→{x,y} 사용자 배치), onMove(key,{x,y}).
   각 데코는 길게 누르면(롱프레스) 드래그로 위치 이동, 놓으면 onMove 로 영속.
   비주얼은 DecorSprite 가 그림(디자인 교체 지점). FEATURES.roomDecor=false → null.
============================================================================ */
export default function RoomDecorLayer({ owned = [], positions = {}, onMove }) {
  if (!FEATURES.roomDecor || !owned.length) return null;
  const items = DECOR_CATALOG.filter((d) => owned.includes(d.key));
  return (
    <>
      {items.map((d) => (
        <DraggableDecor key={d.key} item={d} pos={positions[d.key] || d.pos} onMove={(p) => onMove && onMove(d.key, p)} />
      ))}
    </>
  );
}

function clampN(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

/* 데코 1개 — 롱프레스(320ms) → 드래그 이동. 펫의 드래그 패턴과 동일 방식. */
function DraggableDecor({ item, pos, onMove }) {
  const ref = useRef(null);
  const pressT = useRef(null);
  const dragging = useRef(false);
  const [drag, setDrag] = useState(false);

  const down = (e) => {
    e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
    pressT.current = setTimeout(() => {
      dragging.current = true;
      setDrag(true);
      navigator.vibrate && navigator.vibrate(15);
    }, 320);
  };
  const move = (e) => {
    if (!dragging.current) return;
    const box = ref.current && ref.current.parentElement && ref.current.parentElement.getBoundingClientRect();
    if (!box) return;
    onMove({
      x: clampN(((e.clientX - box.left) / box.width) * 100, 4, 96),
      y: clampN(((e.clientY - box.top) / box.height) * 100, 6, 94),
    });
  };
  const up = () => {
    clearTimeout(pressT.current);
    if (dragging.current) {
      dragging.current = false;
      setDrag(false);
    }
  };

  return (
    <div
      ref={ref}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      title={`${item.label} · 꾹 눌러 이동`}
      style={{
        position: "absolute",
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        transform: "translate(-50%, -50%)",
        zIndex: drag ? 5 : 2,
        pointerEvents: "auto",
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
        cursor: drag ? "grabbing" : "grab",
        transition: drag ? "none" : "left 0.15s ease, top 0.15s ease",
        filter: drag ? "drop-shadow(0 8px 8px rgba(0,0,0,0.3))" : "drop-shadow(0 3px 3px rgba(0,0,0,0.18))",
      }}
    >
      <DecorSprite item={item} size={item.size || 32} />
    </div>
  );
}
