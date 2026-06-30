/* ============================================================================
   check-gemini — 발급된 키로 Gemini 연결을 실제로 검증한다.
   ----------------------------------------------------------------------------
   하는 일:
     1) .env 에서 VITE_GEMINI_API_KEY / VITE_GEMINI_PROXY 를 직접 읽는다
        (Vite 가 아닌 순수 node 라 import.meta.env 가 없으므로 수동 파싱).
     2) ListModels 로 "이 키로 실제 호출 가능한 모델" 목록을 가져온다.
     3) config.js 의 GEMINI.fallback 에 적힌 모델들을 그 목록과 대조한다
        → 존재하지 않으면 폴백체인이 전부 404 나고 규칙으로만 동작하므로,
          여기서 미리 잡는다(데모 직전 사고 방지).
     4) rerank 역할로 1회 실거래 호출(스키마 강제)을 해 본다.

   실행:  node scripts/check-gemini.mjs
   (키는 .env 에만 있고 콘솔/깃에 남지 않는다 — 출력 시 키는 마스킹.)
============================================================================ */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ── .env 수동 파싱 (KEY=VALUE, # 주석/빈줄 무시) ──────────────────────────────
function readEnv() {
  let raw = "";
  try { raw = readFileSync(join(ROOT, ".env"), "utf8"); }
  catch { console.error("✖ .env 파일이 없습니다."); process.exit(1); }
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

const env = readEnv();
const KEY = env.VITE_GEMINI_API_KEY || "";
const PROXY = env.VITE_GEMINI_PROXY || "";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta";
const mask = (k) => (k ? `${k.slice(0, 6)}…${k.slice(-4)} (len ${k.length})` : "(비어있음)");

console.log("▶ .env 키 상태:", mask(KEY), PROXY ? `| proxy=${PROXY}` : "");
if (!KEY && !PROXY) {
  console.error("\n✖ VITE_GEMINI_API_KEY 가 비어 있습니다. .env 에 발급키를 붙여넣고 다시 실행하세요.");
  process.exit(1);
}

// config.js 에서 GEMINI.fallback 의 모델만 정규식으로 뽑아온다(파일 import 없이).
function configuredModels() {
  const src = readFileSync(join(ROOT, "src/config.js"), "utf8");
  const ids = new Set();
  for (const m of src.matchAll(/"(gemini-[\w.-]+)"/g)) ids.add(m[1]);
  return [...ids];
}

const base = PROXY ? PROXY.replace(/\/$/, "") : ENDPOINT;
const auth = PROXY ? {} : { key: KEY };
const q = (params) => new URLSearchParams(params).toString();

async function listModels() {
  const url = `${base}/models?${q({ ...auth, pageSize: 200 })}`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`\n✖ ListModels 실패: HTTP ${res.status}`);
    console.error(await res.text());
    process.exit(1);
  }
  const data = await res.json();
  return (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""));
}

async function smokeRerank(model) {
  const url = `${base}/models/${model}:generateContent?${q(auth)}`;
  const body = {
    contents: [{ role: "user", parts: [{ text: JSON.stringify({
      emotion: "tired",
      candidates: [{ id: 1, name: "국밥" }, { id: 2, name: "샐러드" }, { id: 3, name: "마라탕" }],
    }) }] }],
    systemInstruction: { parts: [{ text: "입력 candidates의 id만으로 순서를 재배열해 rankedIds와 reason(한국어 1줄)을 반환." }] },
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "object",
        properties: { rankedIds: { type: "array", items: { type: "integer" } }, reason: { type: "string" } },
        required: ["rankedIds", "reason"],
      },
      temperature: 0.7,
    },
  };
  const t0 = Date.now();
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const ms = Date.now() - t0;
  if (!res.ok) return { ok: false, status: res.status, ms, text: await res.text() };
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ?? "";
  return { ok: true, ms, parsed: JSON.parse(text) };
}

// ── 실행 ─────────────────────────────────────────────────────────────────────
console.log("\n▶ ListModels (이 키로 generateContent 가능한 모델)…");
const available = await listModels();
const wanted = configuredModels();
console.log(`  사용 가능: ${available.length}개`);

console.log("\n▶ config.js 에 설정된 모델 대조:");
let firstOk = null;
for (const id of wanted) {
  const ok = available.includes(id);
  if (ok && !firstOk) firstOk = id;
  console.log(`  ${ok ? "✓" : "✖"} ${id}${ok ? "" : "  ← 이 키에서 호출 불가(폴백 대상)"}`);
}

const missing = wanted.filter((m) => !available.includes(m));
if (missing.length) {
  console.log("\n  ⚠ 호출 불가 모델 후보(실제 사용 가능한 flash-lite 계열):");
  console.log("   ", available.filter((m) => /flash/.test(m)).join("\n    "));
}

console.log("\n▶ 실거래 rerank 1회 호출 (구조화 출력 강제)…");
const probe = firstOk || available.find((m) => /flash-lite/.test(m)) || available.find((m) => /flash/.test(m));
if (!probe) { console.error("  ✖ 시도할 flash 모델이 없습니다."); process.exit(1); }
const r = await smokeRerank(probe);
if (r.ok) {
  console.log(`  ✓ ${probe} OK (${r.ms}ms) →`, JSON.stringify(r.parsed));
  console.log("\n✅ Gemini 연결 정상. dev 서버 재시작 후 'gemini' 두뇌가 활성화됩니다.");
} else {
  console.error(`  ✖ ${probe} 호출 실패 HTTP ${r.status} (${r.ms}ms)`);
  console.error(r.text);
  process.exit(1);
}
