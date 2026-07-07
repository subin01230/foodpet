/* ============================================================================
   ociProvider — OCI Generative AI 두뇌 어댑터 (rule/gemini 와 동일 인터페이스)
   ----------------------------------------------------------------------------
   "판정은 코드, 표현은 모델" 경계에서 두뇌만 OCI 로 갈아끼운다.
     · 안전·후보 확정 = ruleProvider (결정론 — 이 파일은 관여 불가)
     · 재정렬 결과는 applyRerank 순열 게이트 통과 → 어떤 모델·어떤 (틀린) 출력이 와도
       안전셋 불변(환각 id 폐기·누락 보존). OCI 는 responseSchema 가 없어 JSON 을
       강제 못 하므로, 서명 프록시가 준 { text } 에서 JSON 을 파싱하되 게이트가 방어한다.
     · 어떤 실패든 base 반환/aiFallback → 규칙 엔진 폴백(데모 무중단).

   경로 3단:
     1) OCI.mock → 모의 재정렬(응답에 [모의] 라벨 — 실호출 아님을 정직 표시)
     2) OCI.proxyUrl 있음 → 서명 프록시(/api/oci-genai) 실호출 → { text } 파싱
        (프록시가 OCI 요청 서명·chat inference 를 담당. 서버 env 미설정이면 501 → 폴백)
     3) 둘 다 없음 → base + aiFallback (데모 패널 상태 배지가 폴백을 표시)
============================================================================ */
import { ruleProvider } from "./ruleProvider.js";
import { buildRerankPayload, applyRerank, RERANK_SYSTEM, PERSONA_SYSTEM } from "./geminiProvider.js";
import { OCI, ociAvailable } from "../config.js";

const TIMEOUT_MS = 8000; // geminiClient 와 동일 상한 — 초과 시 abort → 규칙 폴백

export const MOCK_RERANK_REASON =
  "[모의 응답] OCI GenAI 재정렬 자리 — 프록시 연결 후 실호출로 교체";

// OCI 는 구조화 출력(responseSchema)이 없어 프롬프트로 JSON 을 유도한다.
const RERANK_JSON_HINT =
  '\n\n[출력 형식] 다른 말 없이 아래 JSON 만 출력하라:\n{"rankedIds":[정수 id 를 순서대로],"reason":"한국어 한 줄 근거"}';

/* 모의 재정렬 순서 — 좌회전 1칸 + 환각 id(-1) 주입.
   환각 id 를 일부러 넣어 applyRerank 순열 게이트가 버리는 것까지 시연 대상으로 삼는다. */
export function mockRankedIds(pool) {
  const ids = (pool || []).map((f) => f.id);
  if (ids.length < 2) return ids;
  return [-1, ...ids.slice(1), ids[0]];
}

/* 프록시가 준 텍스트에서 { rankedIds, reason } 추출 — 순수·게이트가 최종 방어. */
export function parseRerankJson(text) {
  if (typeof text !== "string" || !text.trim()) return {};
  try { return JSON.parse(text); } catch { /* 코드펜스·서두 섞임 → 아래 폴백 */ }
  const m = text.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch { /* noop */ } }
  return {};
}

// 서명 프록시(/api/oci-genai) 호출 — { text } 반환. 실패 시 throw → 호출부가 폴백.
async function callOciProxy(task, { system, user }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const base = OCI.proxyUrl.replace(/\/$/, "");
    const res = await fetch(`${base}?task=${encodeURIComponent(task)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: OCI.models[task], system, user }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`OCI proxy HTTP ${res.status}`);
    return await res.json(); // { text }
  } finally {
    clearTimeout(timer);
  }
}

export const ociProvider = {
  id: "oci",
  label: "OCI GenAI (스왑 시연)",
  async respond(input) {
    // 1) 엔진 진실: 안전 후보 풀 + 기본 응답 (geminiProvider 와 동일한 1단계)
    const base = await ruleProvider.respond(input);

    // (A) 재정렬 — 후보 2개 이상일 때만 의미 있음
    if ((base.intent === "roulette" || base.intent === "recommend") && base.pool?.length > 1) {
      if (OCI.mock) {
        const pool = applyRerank(base.pool, mockRankedIds(base.pool));
        return { ...base, pool, rerankReason: MOCK_RERANK_REASON };
      }
      if (!ociAvailable()) return { ...base, aiFallback: true };
      try {
        const payload = buildRerankPayload(base.pool, input);
        const out = await callOciProxy("rerank", {
          system: RERANK_SYSTEM + RERANK_JSON_HINT,
          user: JSON.stringify(payload),
        });
        const parsed = parseRerankJson(out?.text);
        const pool = applyRerank(base.pool, parsed.rankedIds); // 게이트: 환각·누락 방어
        return { ...base, pool, rerankReason: typeof parsed.reason === "string" ? parsed.reason : null };
      } catch (e) {
        console.warn("[ai] OCI 실패 → 규칙 기반 폴백:", e.message);
        return { ...base, aiFallback: true };
      }
    }

    // (B) 공감 대사 — mock 모드에선 규칙 대사 유지(펫 대사에 모의 라벨을 섞지 않는다)
    if (base.intent === "empathy" && !OCI.mock && ociAvailable()) {
      try {
        const out = await callOciProxy("dialogue", {
          system: PERSONA_SYSTEM,
          user: JSON.stringify({
            userMessage: input?.text ?? null,
            emotion: base.emotion,
            baseline: base.reply,
          }),
        });
        const line = typeof out?.text === "string" && out.text.trim() ? out.text.trim() : null;
        if (line) return { ...base, reply: line };
      } catch (e) {
        console.warn("[ai] OCI 대사 실패 → 규칙 대사 유지:", e.message);
      }
    }
    return base;
  },
};
