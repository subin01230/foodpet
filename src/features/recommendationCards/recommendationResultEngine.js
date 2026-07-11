import { isUnsafe } from "../../engine/petEngine.js";

export const MAX_RECOMMENDATION_CARDS = 3;
const MEDICAL_OR_PRESSURE = /치료|진단|우울증|불안장애|정신건강|반드시|먹어야|기분.{0,8}(낫|좋아)|주문.{0,8}(해야|하세요)|펫.{0,8}(배고프|아프)/;
const EMOTION_WORDS = /슬프|우울|불안|화가|분노|스트레스|행복|평온|기분|감정/;

export function isValidRecommendationReason(reason, { emotionConsent = false, candidateNames = [] } = {}) {
  if (typeof reason !== "string") return false;
  const text = reason.trim();
  if (!text || text.length > 120 || MEDICAL_OR_PRESSURE.test(text)) return false;
  if (!emotionConsent && EMOTION_WORDS.test(text)) return false;
  const mentioned = [...text.matchAll(/«([^»]+)»/g)].map((match) => match[1]);
  if (mentioned.some((name) => !candidateNames.includes(name))) return false;
  return true;
}

function weatherReason(context, food) {
  const w = context?.weather;
  if (!w || w.loading) return null;
  if (w.rainy || w.cold) return food?.warm ? ["오늘은 쌀쌀하거나 비가 와서 따뜻하게 먹기 좋은 메뉴를 골랐어요.", "날씨", "따뜻한 메뉴"] : ["오늘 날씨와 함께 편하게 즐길 수 있는 후보예요.", "오늘 날씨", "편한 메뉴"];
  if (w.hot || w.muggy) return !food?.warm ? ["더운 날씨에 비교적 가볍고 시원하게 즐기기 좋은 후보예요.", "더운 날씨", "가벼운 메뉴"] : null;
  return null;
}

export function buildRuleRecommendationReason(food, { context = null, emotionConsent = false, emotion = null } = {}) {
  const weather = weatherReason(context, food);
  if (weather) return { reason: weather[0], tags: weather.slice(1) };
  const meal = context?.time?.meal;
  if (meal === "dinner" || meal === "lunch") return { reason: `${meal === "dinner" ? "저녁" : "점심"} 시간에 든든하게 먹기 좋은 후보예요.`, tags: [meal === "dinner" ? "저녁 시간" : "점심 시간", "든든한 메뉴"] };
  if (emotionConsent && emotion) return { reason: "오늘 직접 선택한 분위기를 참고해 맛과 온도가 잘 어울리는 후보를 골랐어요.", tags: ["선택한 분위기", food?.warm ? "따뜻한 메뉴" : "편한 메뉴"] };
  if ((food?._contrib?.nutrition ?? 0) > 0) return { reason: "최근 주문 이력과 음식 균형을 참고해 골랐어요.", tags: ["주문 이력", "음식 균형"] };
  return { reason: "현재 시간과 최근 주문 취향을 참고해 고른 메뉴예요.", tags: ["현재 시간", "최근 취향"] };
}

export function normalizeRecommendationResults(candidates, { maxResults = MAX_RECOMMENDATION_CARDS, allergies = [], context = null, emotionConsent = false, emotion = null, aiReason = null, source = "rule", safeCandidateIds = null } = {}) {
  if (!Array.isArray(candidates)) return [];
  const allowed = safeCandidateIds ? new Set(safeCandidateIds.map(String)) : null;
  const seenIds = new Set(); const seenFacts = new Set(); const results = [];
  for (const food of candidates) {
    const id = food?.id != null ? String(food.id) : null;
    const shopId = food?.shopId != null ? String(food.shopId) : null;
    if (!id || !shopId || seenIds.has(id) || isUnsafe(food, allergies) || (allowed && !allowed.has(id))) continue;
    const factKey = `${shopId}:${String(food.name || "").trim()}`;
    if (!food.name || seenFacts.has(factKey)) continue;
    const fallback = buildRuleRecommendationReason(food, { context, emotionConsent, emotion });
    const reason = isValidRecommendationReason(aiReason, { emotionConsent, candidateNames: candidates.map((candidate) => candidate?.name).filter(Boolean) }) ? aiReason.trim() : fallback.reason;
    seenIds.add(id); seenFacts.add(factKey);
    results.push({ menuId: id, shopId, menuName: food.name, shopName: food.shop || "음식점 정보 없음", imageUrl: food.imageUrl || food.image || null, imageFallback: food.thumb || "🍽️", price: Number.isFinite(food.price) ? food.price : null, reason, reasonTags: fallback.tags.slice(0, 3), source, scoreSummary: { ...food._contrib } });
    if (results.length >= Math.max(0, Math.min(MAX_RECOMMENDATION_CARDS, maxResults))) break;
  }
  return results;
}
