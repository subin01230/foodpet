/* ============================================================================
   ociProvider — OCI Generative AI 두뇌 어댑터 (테스트 브랜치 test/oci-swap-demo)
   ----------------------------------------------------------------------------
   목적: "판정은 코드, 표현은 모델" 경계에서 두뇌만 OCI 로 갈아끼울 수 있음을
   시연(발표 C안). geminiProvider 와 동일 인터페이스·동일 안전 계약:
     · 안전·후보 확정 = ruleProvider (결정론 — 이 파일은 관여 불가)
     · 재정렬 결과는 applyRerank 순열 게이트 통과 → 어떤 모델이 와도 안전셋 불변
     · 어떤 실패든 base 반환(데모 무중단)
   시스템 프롬프트·스키마는 geminiProvider 의 것을 그대로 재사용 — 두 provider 가
   같은 계약을 지켜야 무중단 스왑이 성립한다(협의 D16, 서버 검토 10-2).

   경로 3단:
     1) OCI.proxyUrl 있음 → 서명 프록시 실호출 (OCI 는 요청 서명 인증이라
        브라우저 직접 호출 불가 — 프록시가 서명·포워딩) [프록시 응답 스키마 미확정]
     2) OCI.mock → 모의 재정렬(응답에 [모의] 라벨 명시 — 실호출 아님을 정직 표시)
     3) 둘 다 없음 → base + aiFallback (UI 가 기본 추천 안내 노출)
============================================================================ */
import { ruleProvider } from "./ruleProvider.js";
import {
  buildRerankPayload,
  applyRerank,
  RERANK_SYSTEM,
  RERANK_SCHEMA,
  PERSONA_SYSTEM,
} from "./geminiProvider.js";
import { OCI, ociAvailable } from "../config.js";

const TIMEOUT_MS = 8000; // geminiClient 와 동일 상한 — 초과 시 abort → 규칙 폴백

export const MOCK_RERANK_REASON =
  "[모의 응답] OCI GenAI 재정렬 자리 — 프록시 연결 후 실호출로 교체";

/* 모의 재정렬 순서 — 좌회전 1칸 + 환각 id(-1) 주입.
   환각 id 를 일부러 넣어 applyRerank 순열 게이트가 버리는 것까지 시연 대상으로 삼는다. */
export function mockRankedIds(pool) {
  const ids = (pool || []).map((f) => f.id);
  if (ids.length < 2) return ids;
  return [-1, ...ids.slice(1), ids[0]];
}

async function callOciProxy(task, { system, user, schema }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const base = OCI.proxyUrl.replace(/\/$/, "");
    const res = await fetch(`${base}?task=${encodeURIComponent(task)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: OCI.models[task], system, user, schema: schema || null }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`OCI proxy HTTP ${res.status}`);
    return await res.json(); // 기대 형식: schema 있으면 해당 JSON, 없으면 { text }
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
          system: RERANK_SYSTEM,
          user: JSON.stringify(payload),
          schema: RERANK_SCHEMA,
        });
        const pool = applyRerank(base.pool, out?.rankedIds);
        return { ...base, pool, rerankReason: typeof out?.reason === "string" ? out.reason : null };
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
