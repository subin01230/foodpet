/* ============================================================================
   ruleProvider — AI "두뇌"의 기본 구현 (규칙 기반)
   ----------------------------------------------------------------------------
   LLM 없이도 돌아가는 데모용 흉내. classifyIntent/추천 풀/고정 응답을 묶어
   공통 인터페이스 respond() 로 노출합니다.
   (geminiProvider 가 같은 인터페이스를 구현하며, 키/실패 시 이 규칙으로 폴백합니다.)

   인터페이스:
     respond({ text, stats, foods, context, allergies }) => Promise<{
       intent, emotion, reply, pool?, suggestion?
     }>
   - context  : 자동 시간·날씨 (useAutoContext)
   - allergies: 알레르기 키 배열 → 추천/룰렛에서 위험 음식 제외 (안전 가드레일)
============================================================================ */
import { classifyIntent, buildRecommendedPool, EMOTION_REPLY } from "../engine/rouletteEngine.js";
import { ALLERGENS } from "../data/foods.js";

// 추천 메뉴 라벨 — "메뉴(동네 가게)" 형태로 지역 가맹점을 실시간으로 노출
function menuLabel(f) {
  return f.shop ? `${f.name}(${f.area} ${f.shop})` : f.name;
}

// 알레르기 가드레일이 켜져 있으면 덧붙일 한마디
function guardNote(allergies) {
  if (!allergies?.length) return "";
  const labels = allergies.map((k) => ALLERGENS[k]).filter(Boolean).join("·");
  return ` (🛡️ ${labels}는 빼고 골랐어!)`;
}

// 자동 날씨 한마디 — 미세먼지(외출 억제 서사) > 단기기상(비) > 한랭 > 무더위 > 더위
function weatherNote(context) {
  const w = context?.weather;
  if (!w || w.loading) return "";
  if (w.air?.pmRank >= 2) return " 미세먼지가 나쁘니까 나가지 말고 배달로 시켜먹자~";
  if (w.rainy) return " 비도 오니까 따뜻한 쪽으로~";
  if (w.cold) return " 날이 추워서 뜨끈한 걸로~";
  if (w.muggy) return " 후텁지근하니까 시원하고 산뜻한 걸로~";
  if (w.hot) return " 더우니까 시원한 쪽으로~";
  return "";
}

export const ruleProvider = {
  id: "rule",
  label: "규칙 기반 (기본)",
  async respond({ text, stats, foods, context = null, allergies = [], mood = null, allowEmotion = true }) {
    const intent = classifyIntent(text);
    const emotion = allowEmotion ? (mood || intent.emotion) : null; // 미동의 시 감정 축·추론 전달 차단
    const opts = { context, allergies, emotion };

    if (intent.type === "roulette") {
      const pool = buildRecommendedPool(foods, stats, opts);
      if (!pool.length) {
        return { intent: "recommend", emotion, pool: [],
          reply: "앗, 알레르기를 빼니 안전한 메뉴가 없어… 헬스케어에서 조정해줄래? 🛡️" };
      }
      // 알레르기 가드레일 문구는 룰렛 모달의 "🛡️ …뺐어요" 박스가 담당 →
      // 대사에서 중복 제거(guardNote 미부착). 추천 대사(아래)는 별도 박스가 없어 유지.
      return { intent: "roulette", emotion, pool,
        reply: `좋아, 광주 동명동 근처 가게로 룰렛 돌려서 정해줄게!${weatherNote(context)}` };
    }

    if (intent.type === "recommend") {
      const pool = buildRecommendedPool(foods, stats, opts).slice(0, 3);
      if (!pool.length) {
        return { intent: "recommend", emotion, pool: [],
          reply: "알레르기 때문에 추천할 안전한 메뉴가 없어… 헬스케어에서 조정해줘! 🛡️" };
      }
      return { intent: "recommend", emotion, pool,
        reply: `지금 광주 가게들 둘러봤어! ${pool.map((f) => menuLabel(f)).join(" · ")}${weatherNote(context)}${guardNote(allergies)}` };
    }

    const reply = (emotion && EMOTION_REPLY[emotion])
      ? EMOTION_REPLY[emotion]
      : "응응, 듣고 있어. 그럴 땐 뭐라도 든든하게 먹는 게 좋아.";
    const suggestion = buildRecommendedPool(foods, stats, opts)[0] || null;
    return { intent: "empathy", emotion, reply, suggestion };
  },
};
