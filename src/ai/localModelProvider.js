/* ============================================================================
   localModelProvider — 로컬 소형 모델 연동 자리 (추후 구현)
   ----------------------------------------------------------------------------
   계획: 로컬에서 학습/파인튜닝한 소형 모델을 Ollama 등으로 띄우고 HTTP로 호출.
   지금은 "콘센트만" 만들어 둔 상태로, 호출에 실패하면 규칙 기반으로 폴백합니다.
   모델이 준비되면 아래 fetch 블록을 채우고 config.AI_PROVIDER 를 'local' 로.

   입력 직렬화는 학습과 **동일 정본**(`petState.serializeState`)을 사용 — P0-2 해결.
   출력은 reply 텍스트 단일(D2); mood·wants_food 는 엔진이 도출.
   엔드포인트는 .env 의 VITE_AI_ENDPOINT 로 주입 (없으면 Ollama 기본 포트).
============================================================================ */
import { ruleProvider } from "./ruleProvider.js";
import { serializeState, wantsFood, deriveMood } from "./petState.js";
import { classifyIntent } from "../engine/rouletteEngine.js";
import { STAGES } from "../engine/petEngine.js";

const ENDPOINT = import.meta.env?.VITE_AI_ENDPOINT || "http://localhost:11434/api/generate";

const stageNum = (stage) => (stage ? STAGES.findIndex((s) => s.key === stage.key) + 1 : null);
function weatherKey(context) {
  const w = context?.weather;
  if (!w || w.loading) return null;
  if (w.rainy) return "rain";
  if (w.cold) return "cold";
  if (w.hot) return "hot";
  return "clear";
}
const triggerOf = (t) => (t === "roulette" ? "roulette_intro" : t === "recommend" ? "food_suggest" : "empathy");

// 추론 입력 → 정본 토큰라인(petState.serializeState). 학습 데이터와 동일 형식.
function buildPrompt({ text, stats, context }) {
  const intent = classifyIntent(text);
  const state = {
    stage: stageNum(stats?.stage),
    type: stats?.personality ?? "neutral",
    trigger: triggerOf(intent.type),
    emotion: intent.emotion ?? null,
    context: { meal: context?.time?.meal ?? null, weather: weatherKey(context) },
    nutrition_flag: stats?.health?.flags?.[0]?.label ?? null,
    memory: {}, // TODO: 앱 상태(함께일수·지난음식·공백) 연결 시 주입
    food_slot: intent.type === "empathy" ? null : "{음식}",
  };
  return { prompt: serializeState(state), state };
}

export const localModelProvider = {
  id: "local",
  label: "로컬 모델 (Ollama)",
  async respond(input) {
    const { prompt, state } = buildPrompt(input);
    try {
      // TODO: 모델 준비되면 활성화. 모델은 reply 텍스트 1줄만 생성한다.
      // const res = await fetch(ENDPOINT, {
      //   method: "POST", headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify({ model: "foodpet", prompt, stream: false }),
      // });
      // const reply = (await res.json()).response.trim();
      // mood·wants_food 는 엔진이 도출(D1/D2):
      //   const mood = deriveMood(state.type, state.trigger);
      //   const wf = wantsFood(reply);
      // 이후 ruleProvider 와 동일한 형태({intent,reply,pool?,suggestion?})로 정규화.
      void prompt; void state; void ENDPOINT; void wantsFood; void deriveMood;
      throw new Error("localModelProvider 미구현");
    } catch (e) {
      console.warn("[ai] 로컬 모델 호출 실패 → 규칙 기반으로 폴백:", e.message);
      return ruleProvider.respond(input);
    }
  },
};
