/* ============================================================================
   geminiClient — Gemini REST 호출 + 모델 폴백 체인 + JSON 스키마 + 캐싱
   ----------------------------------------------------------------------------
   provider(역할별 오케스트레이션)와 분리된 "얇은 통신 계층"입니다.
   - 모델 ID 는 config.GEMINI 상수에서만 온다(앱은 모델명을 직접 알 필요 없음).
   - 한 모델이 404(단종)/오류면 같은 역할의 다음 폴백 모델로 자동 재시도.
   - schema 가 주어지면 responseSchema 로 "구조화 출력"을 강제 → 포맷 위반 ≈0.
   - 같은 (model+system+user+schema) 요청은 인메모리 캐시로 재호출을 줄인다.

   네트워크/키가 없으면 throw → 상위 provider 가 규칙 기반으로 폴백.
============================================================================ */
import { GEMINI } from "../config.js";

// ── 인메모리 캐시 (간단 LRU 흉내: 상한 초과 시 가장 오래된 것 제거) ───────────
const _cache = new Map();
const CACHE_MAX = 200;
function cacheGet(key) {
  if (!GEMINI.cache) return undefined;
  if (!_cache.has(key)) return undefined;
  const v = _cache.get(key);
  _cache.delete(key); _cache.set(key, v); // 최근 사용으로 갱신
  return v;
}
function cacheSet(key, val) {
  if (!GEMINI.cache) return;
  _cache.set(key, val);
  if (_cache.size > CACHE_MAX) _cache.delete(_cache.keys().next().value);
}
export function clearGeminiCache() { _cache.clear(); }

// ── 실측 로깅(P2) — API 왕복 편차(0.93~4.31초 관측)의 관리 근거 확보용 로컬 계측.
//    성공 지연의 p50/p95, 실패율, 캐시 적중률을 인메모리로만 집계한다(외부 전송 없음).
//    데모/디버깅 중 콘솔에서 window.__foodpetGeminiMetrics() 로 확인.
const _metrics = { calls: 0, ok: 0, fail: 0, cacheHits: 0, durations: [] };
const DURATIONS_MAX = 200; // 최근 표본만 유지(메모리 상한)
function recordCall(ok, ms) {
  _metrics.calls += 1;
  if (ok) {
    _metrics.ok += 1;
    _metrics.durations.push(ms);
    if (_metrics.durations.length > DURATIONS_MAX) _metrics.durations.shift();
  } else {
    _metrics.fail += 1;
  }
}
function percentile(sorted, p) {
  if (!sorted.length) return null;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Math.round(sorted[Math.max(0, idx)]);
}
export function geminiMetrics() {
  const d = [..._metrics.durations].sort((a, b) => a - b);
  const attempts = _metrics.ok + _metrics.fail;
  const lookups = attempts + _metrics.cacheHits;
  return {
    calls: _metrics.calls,
    ok: _metrics.ok,
    fail: _metrics.fail,
    cacheHits: _metrics.cacheHits,
    failRate: attempts ? Math.round((_metrics.fail / attempts) * 1000) / 10 : null,     // %
    cacheHitRate: lookups ? Math.round((_metrics.cacheHits / lookups) * 1000) / 10 : null, // %
    p50: percentile(d, 50), // ms (성공 호출 기준)
    p95: percentile(d, 95), // ms
  };
}
if (typeof window !== "undefined") window.__foodpetGeminiMetrics = geminiMetrics;

// ── 요청 URL: 프록시가 있으면 프록시, 없으면 공식 엔드포인트 + 키 ─────────────
function endpointFor(model) {
  if (GEMINI.proxyUrl) {
    // 프록시(서버리스 함수): 키는 서버측에만. model 은 쿼리로 전달(경로 콜론 회피).
    const base = GEMINI.proxyUrl.replace(/\/$/, "");
    return `${base}?model=${encodeURIComponent(model)}`;
  }
  return `${GEMINI.endpoint}/models/${model}:generateContent?key=${GEMINI.apiKey}`;
}

// 1회 호출당 상한(ms). 느린 Gemini 가 '에러'가 아니라 'hang' 이어도 이 시간에 abort →
// 상위 provider 의 catch 로 넘어가 규칙 기반으로 폴백된다(룰렛/추천/채팅 무한대기 제거).
const TIMEOUT_MS = 8000;

// 단일 모델 1회 호출. 실패 시 throw(상태코드 포함).
async function callOnce({ model, system, user, schema, signal }) {
  const body = {
    contents: [{ role: "user", parts: [{ text: user }] }],
    generationConfig: schema
      ? { responseMimeType: "application/json", responseSchema: schema, temperature: 0.7 }
      : { temperature: 0.9 },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  // 자체 타임아웃 컨트롤러 + (있으면) 외부 signal 결합 — 어느 쪽이든 abort 시 중단.
  const ctrl = new AbortController();
  const onExternalAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener("abort", onExternalAbort);
  }
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(endpointFor(model), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const err = new Error(`Gemini ${res.status} (${model})`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ?? "";
    if (!text) throw new Error(`Gemini 빈 응답 (${model})`);
    return schema ? JSON.parse(text) : text.trim();
  } catch (e) {
    // 타임아웃/취소는 status 를 안 붙여 chain 재시도 대상에서 제외 → 즉시 룰 폴백 유도.
    if (e.name === "AbortError") throw new Error(`Gemini 타임아웃 ${TIMEOUT_MS}ms (${model})`);
    throw e;
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", onExternalAbort);
  }
}

/* role: 'dialogue' | 'rerank' | 'special'
   → config.GEMINI.fallback[role] 의 모델들을 앞에서부터 시도.
   404(단종) 또는 5xx 면 다음 모델로 폴백, 그 외 오류(4xx)는 즉시 throw.
   반환: schema 있으면 파싱된 객체, 없으면 텍스트. 모두 실패하면 throw. */
export async function callGemini(role, { system, user, schema, signal } = {}) {
  if (!GEMINI.apiKey && !GEMINI.proxyUrl) {
    throw new Error("Gemini 키/프록시 미설정");
  }
  const chain = GEMINI.fallback?.[role] || [GEMINI.models?.[role]].filter(Boolean);
  if (!chain.length) throw new Error(`알 수 없는 역할: ${role}`);

  const cacheKey = JSON.stringify({ role, system, user, schema });
  const hit = cacheGet(cacheKey);
  if (hit !== undefined) { _metrics.cacheHits += 1; return hit; }

  let lastErr;
  for (const model of chain) {
    const t0 = (typeof performance !== "undefined" ? performance : Date).now();
    try {
      const out = await callOnce({ model, system, user, schema, signal });
      recordCall(true, (typeof performance !== "undefined" ? performance : Date).now() - t0);
      cacheSet(cacheKey, out);
      return out;
    } catch (e) {
      recordCall(false, (typeof performance !== "undefined" ? performance : Date).now() - t0);
      lastErr = e;
      // 단종(404)/서버오류(5xx)면 다음 모델로. 그 외(키오류 401/요청오류 400)는 중단.
      const retriable = e.status === 404 || (e.status >= 500 && e.status < 600);
      if (!retriable) break;
      console.warn(`[gemini] ${model} 폴백:`, e.message);
    }
  }
  throw lastErr || new Error("Gemini 호출 실패");
}
