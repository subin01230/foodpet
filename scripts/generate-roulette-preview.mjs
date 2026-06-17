/* 새 캔버스 룰렛(RouletteModal)을 SVG로 근사 재현한 미리보기. */
import { writeFileSync } from "node:fs";
import { WHEEL_THEME as T } from "../src/engine/rouletteWheel.js";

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

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="470" viewBox="0 0 340 470" font-family="system-ui, 'Apple SD Gothic Neo', sans-serif">
  <rect x="20" y="10" width="300" height="450" rx="20" fill="#fff" stroke="#e2e8f0"/>
  <text x="170" y="46" font-size="17" font-weight="800" fill="#1e293b" text-anchor="middle">오늘은 이거다! 🎉</text>
  <g transform="translate(20,60)">
    ${slices}
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${T.ring}" stroke-width="4"/>
    <polygon points="${cx - 10},58 ${cx + 10},58 ${cx},78" fill="#FF5A5F"/>
    <circle cx="${cx}" cy="${cy}" r="21" fill="#fff" stroke="#eee"/><text x="${cx}" y="${cy + 7}" font-size="20" text-anchor="middle">🎯</text>
  </g>
  <text x="170" y="392" font-size="20" font-weight="800" fill="#1e293b" text-anchor="middle">비빔밥</text>
  <g transform="translate(0,408)" font-size="12" font-weight="700">
    <rect x="44" y="0" width="74" height="24" rx="12" fill="#FFF1F1" stroke="#fecaca"/><text x="81" y="16" fill="#FF5A5F" text-anchor="middle">🔥 560kcal</text>
    <rect x="124" y="0" width="44" height="24" rx="12" fill="#f1f5f9"/><text x="146" y="16" fill="#475569" text-anchor="middle">탄 70g</text>
    <rect x="174" y="0" width="44" height="24" rx="12" fill="#f1f5f9"/><text x="196" y="16" fill="#475569" text-anchor="middle">단 20g</text>
    <rect x="224" y="0" width="44" height="24" rx="12" fill="#f1f5f9"/><text x="246" y="16" fill="#475569" text-anchor="middle">지 14g</text>
  </g>
  <rect x="44" y="444" width="120" height="2" fill="none"/>
</svg>`;

writeFileSync(new URL("./roulette-preview.svg", import.meta.url), svg);
console.log("roulette-preview.svg 생성 완료");
