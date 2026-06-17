/* ============================================================================
   ruleProvider — AI "두뇌"의 기본 구현 (규칙 기반)
   ----------------------------------------------------------------------------
   LLM 없이도 돌아가는 데모용 흉내. classifyIntent/추천 풀/고정 응답을 묶어
   공통 인터페이스 respond() 로 노출합니다.
   (나중에 localModelProvider 가 같은 인터페이스를 구현해 교체됩니다.)

   인터페이스:
     respond({ text, stats, foods }) => Promise<{
       intent: 'roulette' | 'recommend' | 'empathy',
       emotion: string | null,
       reply: string,            // 펫이 할 말
       pool?: Food[],            // 추천/룰렛용 음식 목록
       suggestion?: Food | null, // 공감 시 가볍게 덧붙일 한 가지
     }>
============================================================================ */
import { classifyIntent, buildRecommendedPool, EMOTION_REPLY } from "../engine/rouletteEngine.js";

export const ruleProvider = {
  id: "rule",
  label: "규칙 기반 (기본)",
  async respond({ text, stats, foods }) {
    const intent = classifyIntent(text);

    if (intent.type === "roulette") {
      return {
        intent: "roulette",
        emotion: null,
        reply: "좋아, 룰렛 돌려서 정해줄게!",
        pool: buildRecommendedPool(foods, stats, null),
      };
    }

    if (intent.type === "recommend") {
      const pool = buildRecommendedPool(foods, stats, null).slice(0, 3);
      return {
        intent: "recommend",
        emotion: null,
        reply: `이건 어때? ${pool.map((f) => f.name).join(" · ")}`,
        pool,
      };
    }

    const reply = intent.emotion
      ? EMOTION_REPLY[intent.emotion]
      : "응응, 듣고 있어. 그럴 땐 뭐라도 든든하게 먹는 게 좋아.";
    const suggestion = intent.emotion ? buildRecommendedPool(foods, stats, intent.emotion)[0] : null;
    return { intent: "empathy", emotion: intent.emotion, reply, suggestion };
  },
};
