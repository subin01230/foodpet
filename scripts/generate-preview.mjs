/* 정적 미리보기 생성기 — PetAvatar.jsx 의 외형 로직을 SVG 문자열로 재현해
   "성장 5단계 × 식습관 4색" 스펙시트(preview.svg)를 만든다.
   색상/단계 정의는 실제 소스에서 import 해 일치시킨다. */
import { writeFileSync } from "node:fs";
import { MACRO_COLOR, MACRO_KO } from "../src/components/styles.js";
import { STAGES } from "../src/engine/petEngine.js";

// PetAvatar.jsx 의 그리기 로직을 문자열로 재현 (viewBox 0 0 100 100)
export function avatarMarkup(stageKey, c) {
  if (stageKey === "egg") {
    return `
      <ellipse cx="50" cy="58" rx="30" ry="36" fill="${c.body}"/>
      <path d="M22 56 l8 -7 l7 7 l8 -8 l7 8 l8 -7 l7 7" fill="none" stroke="${c.shade}" stroke-width="3"/>
      <ellipse cx="42" cy="52" rx="3.5" ry="4.5" fill="#1f2937"/>
      <ellipse cx="58" cy="52" rx="3.5" ry="4.5" fill="#1f2937"/>`;
  }
  const size = STAGES.find((s) => s.key === stageKey).size;
  const rx = 26 + (size - 78) * 0.12;
  const ry = 28 + (size - 78) * 0.12;
  const antenna = (stageKey === "teen" || stageKey === "adult")
    ? `<line x1="50" y1="30" x2="50" y2="18" stroke="${c.shade}" stroke-width="3"/><circle cx="50" cy="15" r="4" fill="${c.cheek}"/>`
    : "";
  const crown = stageKey === "adult"
    ? `<path d="M38 30 l4 -8 l8 5 l8 -5 l4 8 z" fill="${c.cheek}" stroke="${c.shade}" stroke-width="1.5"/>`
    : "";
  return `
    <ellipse cx="50" cy="56" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${c.body}"/>
    <ellipse cx="50" cy="70" rx="22" ry="14" fill="${c.shade}" opacity="0.5"/>
    ${antenna}${crown}
    <ellipse cx="24" cy="58" rx="6" ry="9" fill="${c.body}"/>
    <ellipse cx="76" cy="58" rx="6" ry="9" fill="${c.body}"/>
    <circle cx="36" cy="56" r="5" fill="${c.cheek}" opacity="0.8"/>
    <circle cx="64" cy="56" r="5" fill="${c.cheek}" opacity="0.8"/>
    <ellipse cx="43" cy="42" rx="3.6" ry="4.8" fill="#1f2937"/>
    <ellipse cx="57" cy="42" rx="3.6" ry="4.8" fill="#1f2937"/>
    <circle cx="44.2" cy="40.5" r="1.2" fill="#fff"/>
    <circle cx="58.2" cy="40.5" r="1.2" fill="#fff"/>
    <path d="M45 59 q5 5 10 0" stroke="#9f1239" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
}

const macros = ["balanced", "protein", "carbs", "fat"];
const CELL = 150;
const PAD_TOP = 92;
const PAD_LEFT = 132;
const W = PAD_LEFT + STAGES.length * CELL + 24;
const H = PAD_TOP + macros.length * CELL + 24;

let cells = "";
// 컬럼 헤더 (성장 단계)
STAGES.forEach((st, ci) => {
  const x = PAD_LEFT + ci * CELL + CELL / 2;
  cells += `<text x="${x}" y="50" text-anchor="middle" font-size="20" font-weight="700" fill="#e2e8f0">${st.label}</text>`;
  cells += `<text x="${x}" y="72" text-anchor="middle" font-size="12" fill="#64748b">Lv.${st.minLevel}+</text>`;
});
// 로우 헤더 (식습관 색) + 셀
macros.forEach((m, ri) => {
  const c = MACRO_COLOR[m];
  const y = PAD_TOP + ri * CELL + CELL / 2;
  cells += `<rect x="26" y="${y - 24}" width="14" height="48" rx="4" fill="${c.body}"/>`;
  cells += `<text x="50" y="${y - 4}" font-size="16" font-weight="700" fill="#e2e8f0">${MACRO_KO[m]}</text>`;
  cells += `<text x="50" y="${y + 16}" font-size="11" fill="#64748b">${c.body}</text>`;
  STAGES.forEach((st, ci) => {
    const x = PAD_LEFT + ci * CELL;
    const yy = PAD_TOP + ri * CELL;
    cells += `<g transform="translate(${x + (CELL - 110) / 2}, ${yy + (CELL - 110) / 2}) scale(1.1)">${avatarMarkup(st.key, c)}</g>`;
  });
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui, sans-serif">
  <rect width="${W}" height="${H}" rx="24" fill="#0f172a"/>
  <text x="26" y="32" font-size="15" font-weight="800" fill="#fff">마이 푸드펫 · 캐릭터 외형 스펙 (성장 5단계 × 식습관 4색)</text>
  ${cells}
</svg>`;

// 직접 실행할 때만 파일 생성 (다른 스크립트가 avatarMarkup 만 import 할 때는 생략)
if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(new URL("./preview.svg", import.meta.url), svg);
  console.log("preview.svg 생성 완료:", W + "x" + H);
}
