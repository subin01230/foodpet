import React from "react";
import { MACRO_COLOR } from "./styles.js";

/* ============================================================================
   PetAvatar — 외형 (팀 아트로 교체할 자리)
   ----------------------------------------------------------------------------
   외형 스펙 결정(#1): 구현 빌드의 "알→어른 5단계 + 매크로 색" 방향을 채택했습니다.
   - stage  : 성장 단계(알/아기/어린이/청소년/어른) → 크기·디테일
   - macro  : 누적 식습관 우세 영양소 → 색(균형/단백질/탄수/지방)
   - mood   : idle | walking | talking | sleeping → 표정/애니메이션
   팀 아트로 교체 시 이 컴포넌트만 같은 props 시그니처로 바꾸면 됩니다.
============================================================================ */
export default function PetAvatar({ stage, macro, mood = "idle", size }) {
  const c = MACRO_COLOR[macro] || MACRO_COLOR.balanced;
  const s = size || stage.size;
  const eyeY = mood === "talking" ? 40 : 42;
  const blink = mood === "sleeping";
  const wobble = mood === "walking" ? "petWalk" : mood === "talking" ? "petTalk" : "petBreath";

  return (
    <svg width={s} height={s} viewBox="0 0 100 100" style={{ animation: `${wobble} 1.6s ease-in-out infinite`, overflow: "visible" }}>
      {stage.key === "egg" ? (
        <>
          <ellipse cx="50" cy="58" rx="30" ry="36" fill={c.body} />
          <path d="M22 56 l8 -7 l7 7 l8 -8 l7 8 l8 -7 l7 7" fill="none" stroke={c.shade} strokeWidth="3" />
          <ellipse cx="42" cy="52" rx="3.5" ry="4.5" fill="#1f2937" />
          <ellipse cx="58" cy="52" rx="3.5" ry="4.5" fill="#1f2937" />
        </>
      ) : (
        <>
          {/* 몸 */}
          <ellipse cx="50" cy="56" rx={26 + (s - 78) * 0.12} ry={28 + (s - 78) * 0.12} fill={c.body} />
          <ellipse cx="50" cy="70" rx="22" ry="14" fill={c.shade} opacity="0.5" />
          {/* 청소년+ 안테나 */}
          {(stage.key === "teen" || stage.key === "adult") && (
            <>
              <line x1="50" y1="30" x2="50" y2="18" stroke={c.shade} strokeWidth="3" />
              <circle cx="50" cy="15" r="4" fill={c.cheek} />
            </>
          )}
          {/* 어른 왕관 느낌 디테일 */}
          {stage.key === "adult" && (
            <path d="M38 30 l4 -8 l8 5 l8 -5 l4 8 z" fill={c.cheek} stroke={c.shade} strokeWidth="1.5" />
          )}
          {/* 팔 (아기+) */}
          <ellipse cx="24" cy="58" rx="6" ry="9" fill={c.body} />
          <ellipse cx="76" cy="58" rx="6" ry="9" fill={c.body} />
          {/* 볼 */}
          <circle cx="36" cy="56" r="5" fill={c.cheek} opacity="0.8" />
          <circle cx="64" cy="56" r="5" fill={c.cheek} opacity="0.8" />
          {/* 눈 */}
          {blink ? (
            <>
              <path d="M40 47 q3 3 6 0" stroke="#1f2937" strokeWidth="2.5" fill="none" />
              <path d="M54 47 q3 3 6 0" stroke="#1f2937" strokeWidth="2.5" fill="none" />
            </>
          ) : (
            <>
              <ellipse cx="43" cy={eyeY} rx="3.6" ry="4.8" fill="#1f2937" />
              <ellipse cx="57" cy={eyeY} rx="3.6" ry="4.8" fill="#1f2937" />
              <circle cx="44.2" cy={eyeY - 1.5} r="1.2" fill="#fff" />
              <circle cx="58.2" cy={eyeY - 1.5} r="1.2" fill="#fff" />
            </>
          )}
          {/* 입 */}
          {mood === "talking" ? (
            <ellipse cx="50" cy="60" rx="4" ry="5" fill="#9f1239" />
          ) : (
            <path d="M45 59 q5 5 10 0" stroke="#9f1239" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          )}
        </>
      )}
    </svg>
  );
}
