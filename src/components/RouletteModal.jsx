import React, { useState, useEffect, useCallback } from "react";
import { S } from "./styles.js";

/* ============================================================================
   RouletteModal — 추천 풀에서 한 끼를 골라주는 슬롯머신 룰렛
   pool: 음식 배열 / onPick(food): 선택 확정 / onClose(): 닫기
============================================================================ */
export default function RouletteModal({ pool, onPick, onClose }) {
  const [idx, setIdx] = useState(0);
  const [spinning, setSpinning] = useState(true);
  const [result, setResult] = useState(null);
  const [spinId, setSpinId] = useState(0); // 다시 돌리기 트리거

  const respin = useCallback(() => {
    setResult(null);
    setSpinning(true);
    setSpinId((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!spinning || !pool.length) return;
    let i = 0;
    let delay = 70;
    let timer;
    const total = 18 + Math.floor(Math.random() * pool.length);
    const step = () => {
      i += 1;
      setIdx(i % pool.length);
      if (i >= total) {
        setSpinning(false);
        setResult(pool[i % pool.length]);
        return;
      }
      delay += i > total - 6 ? 60 : 4; // 끝에서 감속
      timer = setTimeout(step, delay);
    };
    timer = setTimeout(step, delay);
    return () => clearTimeout(timer);
  }, [spinning, spinId, pool]);

  return (
    <div style={S.modalBg} onClick={() => !spinning && onClose()}>
      <div style={S.modal} onClick={(e) => e.stopPropagation()}>
        <div style={S.modalTitle}>{spinning ? "두구두구…" : "오늘은 이거다!"}</div>
        <div style={S.wheel}>
          {pool.map((f, i) => (
            <div key={f.id} style={{ ...S.wheelItem, ...(i === idx ? S.wheelActive : {}) }}>
              {f.name}
            </div>
          ))}
        </div>
        {!spinning && result && (
          <div style={S.modalActions}>
            <button style={S.modalPrimary} onClick={() => onPick(result)}>
              이거 먹을래!
            </button>
            <button style={S.modalGhost} onClick={respin}>다시 돌리기</button>
          </div>
        )}
      </div>
    </div>
  );
}
