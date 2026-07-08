/* ============================================================================
   geminiProvider — Gemini "두뇌" (재정렬 + 대사). ruleProvider 와 동일 인터페이스.
   ----------------------------------------------------------------------------
   역할 경계(합의 DE-5, 협의문서 §2):
     · 안전·하드필터·점수·prior·축 기여도 = 결정론 엔진(ruleProvider 가 이미 수행)
     · Gemini = "안전 후보" 위에서 (A) 재정렬+1줄 근거, (B) 펫 감정 대사 만 담당
     · Gemini 는 후보 외 메뉴 창작·안전 판정 금지 → 실패/위반 시 규칙 기반 폴백

   동작:
     1) 먼저 ruleProvider.respond() 로 "안전 후보 풀 + 기본 응답"(엔진 진실)을 얻고
     2) 키/프록시가 있으면 그 위에서만 재정렬(또는 대사)을 시도
     3) 어떤 실패든(키 없음·네트워크·포맷·환각) base 를 그대로 반환 → 데모 무중단

   재정렬은 §8 페이로드(축 기여도 _contrib + 감정 근거 _emotionWhy)를 그대로 전달해
   "점수"가 아니라 "왜"를 주고, Gemini 는 순서만 개인화한다.
============================================================================ */
import { ruleProvider } from "./ruleProvider.js";
import { callGemini } from "./geminiClient.js";
import { geminiAvailable } from "../config.js";

// ── 시스템 프롬프트 ─────────────────────────────────────────────────────────
// 재정렬: 후보 외 창작·드롭·안전판정 금지. 순서 + 1줄 근거만.
export const RERANK_SYSTEM = [
  "너는 음식 추천 '재정렬기'다. 입력 candidates 의 순서만 사용자 감정·상황에 맞게 재배열한다.",
  "규칙(반드시 준수):",
  "1) rankedIds 에는 입력 candidates 의 id 만 쓴다. 새 음식/새 id 창작 금지.",
  "2) 안전 판정·메뉴 추가/삭제 금지(안전은 코드가 이미 끝냄). 순서만 바꾼다.",
  "3) reason 은 한국어 1줄(40자 내외)로 '왜 이 순서인지' 따뜻하게 설명. 알레르기·죄책감 언급 금지.",
  "4) reason 은 입력 emotion 에 반드시 맞춘다 — 분노→시원/매콤·기분전환, 슬픔·피곤→따뜻·위로, 불안→익숙·순함, 스트레스→매콤·해소, 행복→풍성·보상, 평온→담백·균형. emotion 과 어긋난 위로 표현 금지.",
  "5) 매운맛 단계처럼 사용자가 '옵션으로 바꿀 수 있는 속성'은 단정하지 말 것. '맵다'고 단정하는 대신 '맵게 즐겨봐'·'얼큰하게' 같은 제안형으로 쓰거나, 옵션과 무관한 속성(따뜻한 국물·든든함·시원함)으로 설명한다.",
  "6) weather/air 컨텍스트가 있으면 자연스럽게 녹여라 — rain/cold→따뜻·국물, humid/hot→시원·산뜻, air=bad→'미세먼지 나쁘니 배달로'. 단 미세먼지가 특정 음식에 '몸에 좋다'는 식의 의학적 단정은 금지(상관일 뿐).",
].join("\n");

// 대사: 펫 페르소나(자유 대화 + 공감). ※ PERSONA.md → 시스템프롬프트 전면 전환은 MS-5(별도).
//    지금은 합의된 컨셉을 담은 간이 프롬프트(키 발급 후 PERSONA.md 사양으로 교체).
//    userMessage(사용자가 실제로 한 말)에 자연스럽게 대화하도록 한다(음성 핸즈프리 대화 지원).
export const PERSONA_SYSTEM = [
  "너는 사용자의 주문 영양으로 자라는 다정한 음식펫이다. 사용자의 말(userMessage)에 자연스럽게 반응하며 짧게 대화한다.",
  "규칙: 한국어 1~2문장, 다정한 반말. userMessage 에 실제로 반응하고(가벼운 질문엔 답) 공감한다.",
  "금지: 잔소리·죄책감 유발·의학적 단정·알레르기 언급. 음식 추천이나 안전 판정은 하지 않는다(그건 앱이 담당).",
  "가끔 자연스러울 때만 끝에 음식으로 가볍게 응원해도 좋다(매번은 금지).",
].join("\n");

// 재정렬 구조화 출력 스키마 (Gemini responseSchema)
export const RERANK_SCHEMA = {
  type: "object",
  properties: {
    rankedIds: { type: "array", items: { type: "integer" } },
    reason: { type: "string" },
  },
  required: ["rankedIds", "reason"],
};

function weatherKey(context) {
  const w = context?.weather;
  if (!w || w.loading) return null;
  if (w.rainy) return "rain";
  if (w.cold) return "cold";
  if (w.muggy) return "humid";   // 무덥고 습함 → 시원·산뜻 서사
  if (w.hot) return "hot";
  return "clear";
}

// 미세먼지 '나쁨'(pmRank≥2) 여부 → Gemini 가 "나가지 말고 배달" 서사에 활용(점수 가점 아님, B2)
function airKey(context) {
  return context?.weather?.air?.pmRank >= 2 ? "bad" : null;
}

const round1 = (n) => (typeof n === "number" ? Math.round(n * 10) / 10 : n);
function roundContrib(c) {
  if (!c || typeof c !== "object") return null;
  const out = {};
  for (const k of Object.keys(c)) out[k] = round1(c[k]);
  return out;
}

/* ----------------------------------------------------------------------------
   buildRerankPayload — 안전 후보 풀 → Gemini 재정렬 입력(§8 형태).
   점수 자체가 아니라 축 기여도 + 감정 근거를 전달한다.
---------------------------------------------------------------------------- */
export function buildRerankPayload(pool, { emotion = null, context = null } = {}) {
  return {
    emotion,
    meal: context?.time?.meal ?? null,
    weather: weatherKey(context),
    air: airKey(context),
    candidates: (pool || []).map((f) => ({
      id: f.id,
      name: f.name,
      contrib: roundContrib(f._contrib),
      emotionWhy: f._emotionWhy ?? null,
    })),
  };
}

/* ----------------------------------------------------------------------------
   applyRerank — Gemini 가 준 순서를 "안전셋 보존" 규칙으로 적용(검증 게이트).
     · 후보 외(환각) id → 무시(창작 차단)
     · 중복 id → 1회만
     · Gemini 가 누락한 안전 후보 → 원래 순서로 뒤에 보존(드롭 금지)
   따라서 결과는 항상 입력 pool 의 '순열'이며, 안전셋은 절대 줄지 않는다.
---------------------------------------------------------------------------- */
export function applyRerank(pool, rankedIds) {
  if (!Array.isArray(pool) || !Array.isArray(rankedIds)) return pool;
  // id 는 문자열로 정규화해 비교한다 — mock 은 숫자 id, ADB(ociDbSource)는 varchar2
  // 문자열 id 인데 모델은 '정수 id'로 답하므로, 타입 엄격 비교면 재정렬이 전부
  // 빗나가(환각 취급) 순서가 원본 그대로가 된다(검증 지적 반영).
  const key = (id) => String(id);
  const byId = new Map(pool.map((f) => [key(f.id), f]));
  const ordered = [];
  const used = new Set();
  for (const id of rankedIds) {
    const k = key(id);
    const f = byId.get(k);
    if (f && !used.has(k)) { ordered.push(f); used.add(k); }
  }
  for (const f of pool) if (!used.has(key(f.id))) ordered.push(f);
  return ordered;
}

// 펫 감정 대사 1줄 (실패 시 null → 호출부가 규칙 대사 유지)
async function generateDialogue(input, base) {
  const payload = {
    userMessage: input?.text ?? null, // 사용자가 실제로 한 말 — 자유 대화의 핵심
    emotion: base.emotion,
    meal: input?.context?.time?.meal ?? null,
    weather: weatherKey(input?.context),
    air: airKey(input?.context),
    baseline: base.reply, // 규칙 대사를 톤 참고용으로만 제공
  };
  const line = await callGemini("dialogue", {
    system: PERSONA_SYSTEM,
    user: JSON.stringify(payload),
  });
  return typeof line === "string" && line.trim() ? line.trim() : null;
}

export const geminiProvider = {
  id: "gemini",
  label: "Gemini (재정렬 + 대사)",
  async respond(input) {
    // 1) 엔진 진실: 안전 후보 풀 + 기본 응답
    const base = await ruleProvider.respond(input);
    // 2) 키/프록시 없으면 그대로(데모도 규칙 기반으로 정상 동작)
    if (!geminiAvailable()) return base;

    try {
      // (A) 재정렬 — 후보가 2개 이상일 때만 의미 있음
      if ((base.intent === "roulette" || base.intent === "recommend") && base.pool?.length > 1) {
        const payload = buildRerankPayload(base.pool, input);
        const out = await callGemini("rerank", {
          system: RERANK_SYSTEM,
          user: JSON.stringify(payload),
          schema: RERANK_SCHEMA,
        });
        const pool = applyRerank(base.pool, out?.rankedIds);
        return {
          ...base,
          pool,
          rerankReason: typeof out?.reason === "string" ? out.reason : null,
        };
      }
      // (B) 공감 대사 — 페르소나 한 줄
      if (base.intent === "empathy") {
        const line = await generateDialogue(input, base);
        if (line) return { ...base, reply: line };
      }
    } catch (e) {
      console.warn("[ai] Gemini 실패 → 규칙 기반 폴백:", e.message);
      // 사용자 안내(3차 P1): 폴백이 조용히 일어나면 사용자는 "AI가 골랐다"고 믿는다.
      // 플래그만 얹어 UI(usePetBrain)가 한 줄로 정직하게 알리게 한다.
      return { ...base, aiFallback: true };
    }
    return base;
  },
};

/* ----------------------------------------------------------------------------
   generateSpecial — 저빈도·고가치 특별 이벤트 대사(MODEL_SPECIAL=3.5 Flash).
   진화·기념일·배달지연 위로·장기 복귀 등에서 호출(트리거 로직은 MS-8 별도).
   실패 시 null → 호출부가 기존 규칙 대사(growthFx/proactiveTalk)를 유지.
---------------------------------------------------------------------------- */
export async function generateSpecial(event) {
  if (!geminiAvailable()) return null;
  try {
    const line = await callGemini("special", {
      system: PERSONA_SYSTEM,
      user: JSON.stringify(event || {}),
    });
    return typeof line === "string" && line.trim() ? line.trim() : null;
  } catch (e) {
    console.warn("[ai] special 대사 실패:", e.message);
    return null;
  }
}
