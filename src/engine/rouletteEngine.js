/* ============================================================================
   rouletteEngine — 음성/텍스트 의도 분류 + 감정·부족영양 기반 추천 풀
   ----------------------------------------------------------------------------
   AI 방향(단계적 접근)의 1단계 자리: 규칙 기반 라이트 분류기.
   추후 ② 음식 DB/RAG, ③ LoRA 톤 고정으로 교체 가능하도록 입력/출력 형태를
   단순하게 유지했습니다. (text 입력 → intent 출력 / stats+emotion → 음식 풀)
============================================================================ */

import { analyzeDeficiency, isUnsafe } from "./petEngine.js";

// 음성/텍스트 → 감정 어휘
export const EMOTION_LEXICON = {
  우울: "우울", 슬프: "우울", 울적: "우울", 외로: "우울",
  스트레스: "스트레스", 빡: "스트레스", 짜증: "스트레스", 화나: "스트레스",
  피곤: "피곤", 지쳐: "피곤", 졸려: "피곤", 힘들: "피곤",
  기뻐: "기쁨", 행복: "기쁨", 신나: "기쁨", 좋아: "기쁨",
  심심: "심심", 지루: "심심",
};

export function classifyIntent(text) {
  const t = (text || "").toLowerCase();
  if (/룰렛|돌려|골라|뭐\s*먹|메뉴\s*골/.test(t)) return { type: "roulette" };
  if (/추천|메뉴|뭐\s*있|먹을\s*거/.test(t)) return { type: "recommend" };
  for (const key of Object.keys(EMOTION_LEXICON)) {
    if (t.includes(key)) return { type: "empathy", emotion: EMOTION_LEXICON[key] };
  }
  return { type: "empathy", emotion: null };
}

// 감정/부족영양 + (자동) 날씨·시간 + 알레르기 가드레일 기반 추천 풀.
// foods: 음식 DB. stats: computeStats 결과.
// opts: { emotion, context, allergies }
//   - context: useAutoContext 결과 { weather:{cold,hot,rainy}, time:{meal} }
//   - allergies: 위험 성분 키 배열 → 해당 음식 전면 제외 (안전 가드레일)
export function buildRecommendedPool(foods, stats, opts = {}) {
  const { emotion = null, context = null, allergies = [] } = opts;
  const def = analyzeDeficiency(stats.totals);
  const flags = stats.health?.flags ?? [];
  const sodiumHigh = flags.some((f) => f.key === "sodium");
  const sugarHigh = flags.some((f) => f.key === "sugar");

  // 1) 안전 가드레일: 알레르기 위험 음식 제외 (전부 걸리면 상위에서 경고하도록 빈 배열 허용)
  const safe = foods.filter((f) => !isUnsafe(f, allergies));

  // 2) 감정 필터
  let pool = safe.slice();
  if (emotion) pool = pool.filter((f) => f.mood.includes(emotion) || f.mood.includes("위로"));
  if (pool.length < 3) pool = safe.slice();

  // 3) 점수화 (부족영양 + 식이섬유 + 나트륨/당류 패널티 + 날씨/시간 자동 가중)
  const cold = Boolean(context?.weather?.cold || context?.weather?.rainy);
  const hot = Boolean(context?.weather?.hot);
  const meal = context?.time?.meal; // 'breakfast' | 'lunch' | 'dinner' | 'late'
  pool = pool
    .map((f) => {
      let fit = def === "protein" ? f.protein : def === "carbs" ? f.carbs : def === "fat" ? f.fat : f.protein;
      fit += (f.fiber || 0) * 0.5;
      if (sodiumHigh) fit -= (f.sodium || 0) / 200;
      if (sugarHigh) fit -= (f.sugar || 0) * 0.4;
      if (cold && f.warm) fit += 12; // 춥거나 비 → 따뜻한 음식
      if (hot && !f.warm) fit += 12; // 더움 → 시원한 음식
      if (meal === "breakfast" && f.mood.includes("아침")) fit += 10;
      if (meal === "late" && f.kcal <= 450) fit += 8; // 야식은 가벼운 쪽
      return { ...f, fit };
    })
    .sort((a, b) => b.fit - a.fit);

  return pool.slice(0, 6);
}

export const EMOTION_REPLY = {
  우울: "오늘 좀 가라앉았구나… 옆에 있어줄게. 따뜻한 거 한 입이면 조금 나아질지도 몰라.",
  스트레스: "많이 답답했지. 매콤하고 든든한 걸로 확 풀어버리자!",
  피곤: "에너지가 바닥이네. 가볍지만 든든한 걸로 충전하자.",
  기쁨: "기분 좋은 날엔 맛있는 게 두 배로 맛있지! 같이 골라볼까?",
  심심: "심심하면 새로운 메뉴 모험 어때? 안 먹어본 걸로 골라줄게.",
};
