/* ============================================================================
   apply-nutrition.mjs — 검증된 공식 영양값을 데모 카탈로그에 반영 (실행: node scripts/apply-nutrition.mjs)
   ----------------------------------------------------------------------------
   입력: scripts/nutrition-verified.json (verify-nutrition.mjs 산출, 식약처 검증값)
   대상: src/data/gwangjuShops.js  (데모 카탈로그)
   동작: 각 음식 객체(라인)에서 name 이 검증맵에 있으면 carbs/protein/fat/kcal/
         sodium/sugar/fiber 7필드를 검증된 1인분 값으로 치환.
   - 미해결(perServing 없음) 메뉴는 건드리지 않음(수기값 유지).
   - 검증값이 null 인 필드는 원본 유지(결측 안전).
   - shop 헤더 라인엔 carbs 가 없으므로 음식 라인만 자동 식별.
   안전: git 추적 파일이라 되돌리기는 git 으로. 적용 후 npm test/build 로 검증.
============================================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TARGET = path.join(ROOT, "src", "data", "gwangjuShops.js");
const FIELDS = ["carbs", "protein", "fat", "kcal", "sodium", "sugar", "fiber"];

const verified = JSON.parse(fs.readFileSync(path.join(__dirname, "nutrition-verified.json"), "utf-8"));
const map = new Map();
for (const r of verified) if (r.perServing) map.set(r.menu, r.perServing);

let src = fs.readFileSync(TARGET, "utf-8");
const lines = src.split(/\r?\n/);
const changed = [];
const skippedNull = [];

for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  if (!/\bcarbs:\s*\d/.test(line)) continue;           // 음식 라인만(헤더 제외)
  const m = line.match(/name:\s*"([^"]+)"/);
  if (!m) continue;
  const ns = map.get(m[1]);
  if (!ns) continue;                                    // 미해결/대상아님 → 유지
  let before = {};
  for (const f of FIELDS) {
    const v = ns[f];
    const re = new RegExp(`(\\b${f}:\\s*)\\d+(?:\\.\\d+)?`);
    const cur = line.match(re);
    if (cur) before[f] = cur[0].split(":")[1].trim();
    if (v == null) { skippedNull.push(`${m[1]}.${f}`); continue; } // 결측 → 원본 유지
    line = line.replace(re, `$1${v}`);
  }
  lines[i] = line;
  changed.push({ menu: m[1], before, after: Object.fromEntries(FIELDS.map((f) => [f, ns[f] ?? "(유지)"])) });
}

fs.writeFileSync(TARGET, lines.join("\n"), "utf-8");

console.log(`반영: ${changed.length}개 메뉴 (대상 ${map.size}개)`);
console.log("─".repeat(70));
for (const c of changed) {
  console.log(`${c.menu}: kcal ${c.before.kcal}→${c.after.kcal}, 나트륨 ${c.before.sodium}→${c.after.sodium}`);
}
if (skippedNull.length) console.log(`\n결측으로 원본 유지: ${skippedNull.join(", ")}`);
const notApplied = [...map.keys()].filter((k) => !changed.find((c) => c.menu === k));
if (notApplied.length) console.log(`\n⚠ 맵에 있으나 카탈로그에서 못 찾음: ${notApplied.join(", ")}`);
