/* 요기요 화면 위 펫 미리보기(yogiyo-preview.svg) 생성기.
   실제 앱(YogiyoDemo)을 정적 SVG로 근사 재현 — 더미 배경 + 펫 오버레이 모습. */
import { writeFileSync } from "node:fs";
import { avatarMarkup } from "./generate-preview.mjs";
import { MACRO_COLOR } from "../src/components/styles.js";

const W = 390, H = 780;
const c = MACRO_COLOR.balanced;

const cats = ["🍽️", "🍗", "🍔", "🍕"];
const catCols = cats.map((e, i) => `<text x="${150 + i * 60}" y="430" font-size="30" text-anchor="middle">${e}</text>`).join("");
const nav = ["🏠 홈", "％ 혜택", "📋 내역", "♡ 찜", "👤 MY"]
  .map((t, i) => `<text x="${39 + i * 78}" y="752" font-size="11" text-anchor="middle" fill="${i === 0 ? "#FF5A5F" : "#94a3b8"}">${t}</text>`).join("");

// 펫 (어른/밸런스) — 화면 중앙쯤에 떠 있는 모습
const petX = 120, petY = 470, petScale = 1.5;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui, 'Apple SD Gothic Neo', sans-serif">
  <defs><clipPath id="phone"><rect width="${W}" height="${H}" rx="28"/></clipPath></defs>
  <g clip-path="url(#phone)">
    <rect width="${W}" height="${H}" fill="#fff"/>

    <!-- 보라 헤더 -->
    <rect width="${W}" height="210" fill="#6D28D9"/>
    <text x="20" y="34" font-size="14" font-weight="700" fill="#fff">23:07</text>
    <text x="330" y="34" font-size="12" fill="#fff">LTE 🔋</text>
    <rect x="20" y="52" width="130" height="38" rx="19" fill="rgba(0,0,0,0.35)"/>
    <text x="36" y="77" font-size="16" font-weight="800" fill="#fff">제봉로 92 ▾</text>
    <circle cx="356" cy="71" r="20" fill="rgba(0,0,0,0.35)"/><text x="356" y="78" font-size="20" text-anchor="middle" fill="#fff">≡</text>
    <text x="22" y="128" font-size="21" font-weight="800" fill="#fff">한 번만 주문해도</text>
    <text x="22" y="156" font-size="21" font-weight="800" fill="#fff">1,000 포인트 더 적립</text>
    <text x="22" y="182" font-size="13" fill="#e9d5ff">지금 주문하러 가기 ›</text>
    <g transform="rotate(-4 320 150)"><rect x="280" y="120" width="86" height="56" rx="10" fill="#fff"/><text x="323" y="142" font-size="11" font-weight="700" fill="#7C3AED" text-anchor="middle">+Point</text><text x="323" y="164" font-size="20" font-weight="800" fill="#7C3AED" text-anchor="middle">1,000</text></g>

    <!-- 흰 시트 -->
    <rect x="0" y="196" width="${W}" height="${H - 196}" rx="24" fill="#fff"/>
    <rect x="16" y="224" width="358" height="50" rx="14" fill="#fff" stroke="#e2e8f0"/>
    <text x="30" y="255" font-size="15" fill="#334155"><tspan fill="#FF5A5F" font-weight="800">3</tspan>  닭똥집</text>
    <text x="350" y="255" font-size="16" text-anchor="middle">🔍</text>

    <!-- 혜택 칩 -->
    <rect x="16" y="290" width="112" height="58" rx="14" fill="#fff" stroke="#f1f5f9"/><text x="30" y="326" font-size="13" font-weight="700" fill="#1e293b">🅿️ 요기더적립</text>
    <rect x="139" y="290" width="112" height="58" rx="14" fill="#fff" stroke="#f1f5f9"/><text x="153" y="326" font-size="13" font-weight="700" fill="#1e293b">🥡 포장</text>
    <rect x="262" y="290" width="112" height="58" rx="14" fill="#fff" stroke="#f1f5f9"/><text x="276" y="326" font-size="12" font-weight="700" fill="#1e293b">💵 지원금</text>

    <!-- 메가 카드 + 카테고리 -->
    <rect x="16" y="372" width="100" height="118" rx="14" fill="#5B21B6"/><text x="28" y="404" font-size="12" font-weight="700" fill="#fff">이번 주 한정!</text><text x="28" y="428" font-size="16" font-weight="800" fill="#fff">메가적립</text><text x="40" y="470" font-size="22">⚽🎆</text>
    ${catCols}
    <text x="150" y="455" font-size="12" text-anchor="middle" fill="#334155">전체</text>
    <text x="210" y="455" font-size="12" text-anchor="middle" fill="#334155">치킨</text>
    <text x="270" y="455" font-size="12" text-anchor="middle" fill="#334155">버거</text>
    <text x="330" y="455" font-size="12" text-anchor="middle" fill="#334155">피자</text>

    <!-- 편의점 행 -->
    <g transform="translate(0,520)">
      ${["🧺", "🎟️", "🏪", "🟣", "7️⃣"].map((e, i) => `<circle cx="${55 + i * 70}" cy="20" r="24" fill="#f1f5f9"/><text x="${55 + i * 70}" y="28" font-size="22" text-anchor="middle">${e}</text>`).join("")}
    </g>

    <!-- 타임특가 -->
    <rect x="16" y="582" width="358" height="52" rx="14" fill="#F8F5FF" stroke="#ede9fe"/><text x="30" y="613" font-size="13" font-weight="600" fill="#334155">🔥 최대 1만원 할인, 지금 단 15분</text><text x="356" y="614" font-size="16" font-weight="800" fill="#FF5A5F" text-anchor="end">14:55 ›</text>

    <!-- 시연 컨트롤 바 (반투명) -->
    <rect x="8" y="700" width="374" height="36" rx="14" fill="rgba(15,23,42,0.82)"/>
    <rect x="16" y="709" width="40" height="18" rx="5" fill="#FF5A5F"/><text x="36" y="722" font-size="9" font-weight="800" fill="#fff" text-anchor="middle">DEMO</text>
    <text x="66" y="722" font-size="11" font-weight="700" fill="#fff">＋주문(성장)</text>
    <text x="158" y="722" font-size="11" fill="#cbd5e1">우울해 · 룰렛 · 펫에게 말 걸기…</text>

    <!-- 하단 탭바 -->
    <rect x="0" y="730" width="${W}" height="50" fill="#fff" stroke="#f1f5f9"/>
    ${["🏠", "％", "📋", "♡", "👤"].map((e, i) => `<text x="${39 + i * 78}" y="752" font-size="18" text-anchor="middle">${e}</text>`).join("")}
    ${nav}

    <!-- 대시보드로 돌려보내기 드롭존 (드래그 중 표시) -->
    <rect x="14" y="44" width="96" height="96" rx="22" fill="rgba(255,241,241,0.94)" stroke="#FF5A5F" stroke-width="2" stroke-dasharray="6 5"/>
    <text x="62" y="92" font-size="26" text-anchor="middle">🏠</text>
    <text x="62" y="112" font-size="10" font-weight="800" fill="#FF5A5F" text-anchor="middle">대시보드로</text>
    <text x="62" y="125" font-size="10" font-weight="800" fill="#FF5A5F" text-anchor="middle">돌려보내기</text>

    <!-- 펫 오버레이 + 말풍선 -->
    <g transform="translate(225,395)"><rect x="-78" y="0" width="180" height="56" rx="14" fill="#fff" stroke="#eee"/><text x="12" y="32" font-size="12" fill="#334155" text-anchor="middle">탭하면 반응 · 길게 눌러 이동</text><path d="M4 56 l8 0 l-4 8 z" fill="#fff"/></g>
    <ellipse cx="${petX}" cy="${petY + 70}" rx="46" ry="11" fill="rgba(0,0,0,0.18)"/>
    <g transform="translate(${petX - 50 * petScale}, ${petY - 50 * petScale}) scale(${petScale})">${avatarMarkup("adult", c)}</g>
  </g>
  <rect width="${W}" height="${H}" rx="28" fill="none" stroke="#1f2937" stroke-width="2"/>
</svg>`;

writeFileSync(new URL("./yogiyo-preview.svg", import.meta.url), svg);
console.log("yogiyo-preview.svg 생성 완료");
