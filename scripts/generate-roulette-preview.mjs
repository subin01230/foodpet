/* 새 캔버스 룰렛(RouletteModal)을 SVG로 근사 재현한 미리보기.
   펫이 룰렛 가장자리에 자리잡고 공감 멘트를 띄우는 모습 포함. */
import { writeFileSync } from "node:fs";
import { WHEEL_THEME as T, /* 안쓰는 export 무시 */ } from "../src/engine/rouletteWheel.js";
import { MACRO_COLOR } from "../src/components/styles.js";
import { avatarMarkup } from "./generate-preview.mjs";

const foods = ["비빔밥", "연어 포케", "콩국수", "그릭요거트볼", "닭가슴살 샐러드", "수제비"];
const cx = 150, cy = 150, r = 130, n = foods.length, arc = (2 * Math.PI) / n;
const P = (a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

let slices = "";
foods.forEach((name, i) => {
  const a0 = -Math.PI / 2 + i * arc, a1 = a0 + arc;
  const [x0, y0] = P(a0), [x1, y1] = P(a1);
  slices += `<path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${i % 2 ? T.slotB : T.slotA}" stroke="${T.divider}" stroke-width="2"/>`;
  const mid = a0 + arc / 2, tr = r - 16;
  const tx = cx + tr * Math.cos(mid), ty = cy + tr * Math.sin(mid);
  const deg = (mid * 180) / Math.PI;
  slices += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="13" font-weight="700" fill="${T.text}" text-anchor="end" dominant-baseline="middle" transform="rotate(${deg.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${name}</text>`;
});

// 펫 (밸런스/어른) — 룰렛 우상단 가장자리에 자리잡은 모습
const petColor = MACRO_COLOR.balanced;
const petX = 60 + 240 - 24, petY = 70 - 22; // wrap right top 근처
const petScale = 0.6;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="490" viewBox="0 0 380 490" font-family="system-ui, 'Apple SD Gothic Neo', sans-serif">
  <rect x="40" y="10" width="300" height="470" rx="20" fill="#fff" stroke="#e2e8f0"/>
  <text x="190" y="46" font-size="17" font-weight="800" fill="#1e293b" text-anchor="middle">두구두구… 🎯</text>
  <g transform="translate(40,60)">
    ${slices}
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${T.ring}" stroke-width="4"/>
    <polygon points="${cx - 10},58 ${cx + 10},58 ${cx},78" fill="#FF5A5F"/>
    <circle cx="${cx}" cy="${cy}" r="21" fill="#fff" stroke="#eee"/><text x="${cx}" y="${cy + 7}" font-size="20" text-anchor="middle">🎯</text>
  </g>

  <!-- 펫 말풍선 (룰렛 우상단 옆) -->
  <g>
    <rect x="170" y="36" width="130" height="42" rx="10" fill="#fff" stroke="#eee"/>
    <text x="180" y="56" font-size="11" font-weight="700" fill="#334155">비 오니 따뜻한 쪽으로~</text>
    <text x="180" y="71" font-size="11" font-weight="700" fill="#334155">두구두구!</text>
    <polygon points="300,52 308,58 300,64" fill="#fff"/>
  </g>

  <!-- 펫 본체 (룰렛 가장자리에 살짝 걸친 위치) -->
  <ellipse cx="320" cy="92" rx="22" ry="6" fill="rgba(0,0,0,0.18)"/>
  <g transform="translate(${320 - 50 * petScale}, ${82 - 50 * petScale}) scale(${petScale})">${avatarMarkup("adult", petColor)}</g>
  <text x="190" y="402" font-size="20" font-weight="800" fill="#1e293b" text-anchor="middle">비빔밥</text>
  <g transform="translate(20,418)" font-size="12" font-weight="700">
    <rect x="44" y="0" width="74" height="24" rx="12" fill="#FFF1F1" stroke="#fecaca"/><text x="81" y="16" fill="#FF5A5F" text-anchor="middle">🔥 560kcal</text>
    <rect x="124" y="0" width="44" height="24" rx="12" fill="#f1f5f9"/><text x="146" y="16" fill="#475569" text-anchor="middle">탄 70g</text>
    <rect x="174" y="0" width="44" height="24" rx="12" fill="#f1f5f9"/><text x="196" y="16" fill="#475569" text-anchor="middle">단 20g</text>
    <rect x="224" y="0" width="44" height="24" rx="12" fill="#f1f5f9"/><text x="246" y="16" fill="#475569" text-anchor="middle">지 14g</text>
  </g>
</svg>`;

writeFileSync(new URL("./roulette-preview.svg", import.meta.url), svg);
console.log("roulette-preview.svg 생성 완료");
