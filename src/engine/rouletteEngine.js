/* ============================================================================
   rouletteEngine — 의도 분류 + 컨텍스트(기분·날씨·시간) 기반 추천 풀
   ----------------------------------------------------------------------------
   AI 방향(단계적 접근)의 1단계 자리: 규칙 기반 라이트 분류기.
   추후 ② 음식 DB/RAG, ③ LoRA 톤 고정으로 교체 가능하도록 입력/출력 형태를
   단순하게 유지했습니다.

   핵심: 항상 같은 목록이 아닌, **컨텍스트 점수 + 가중 랜덤 샘플링**으로
   매번 다른(그러나 상황에 어울리는) 추천 풀을 만듭니다.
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

/* ----------------------------------------------------------------------------
   컨텍스트 점수 — 음식 × (기분·날씨·시간) → 0~∞ 적합도
   "0이면 절대 안 뽑힘"이 되지 않도록 모든 음식에 작은 베이스 점수를 부여해
   매번 색다른 메뉴도 가끔 끼어들 수 있게 한다.
---------------------------------------------------------------------------- */
function contextScore(food, { emotion, context, stats }) {
  let s = 1; // 베이스 (모든 음식에 작은 기회)
  const def = analyzeDeficiency(stats?.totals);
  const flags = stats?.health?.flags ?? [];
  const sodiumHigh = flags.some((f) => f.key === "sodium");
  const sugarHigh = flags.some((f) => f.key === "sugar");

  // 1) 기분
  if (emotion && food.mood?.includes(emotion)) s += 8;
  else if (emotion && food.mood?.includes("위로")) s += 3;

  // 2) 날씨
  const w = context?.weather;
  if (w && !w.loading) {
    const tags = food.weather || ["any"];
    if (w.rainy && tags.includes("rain")) s += 7;
    if (w.cold && tags.includes("cold")) s += 7;
    if (w.hot && tags.includes("hot")) s += 7;
    if (tags.includes("any")) s += 1;
    // 모순(더운 날 펄펄 끓는 거 / 추운 날 차가운 거)에 약한 패널티
    if (w.hot && food.warm) s -= 3;
    if (w.cold && !food.warm) s -= 2;
  }

  // 3) 시간(끼니대)
  const meal = context?.time?.meal;
  if (meal && food.meals?.includes(meal)) s += 6;
  if (meal === "late" && food.kcal > 700) s -= 7;       // 야식엔 너무 무거운 건 후순위 (가볍게)
  if (meal === "breakfast" && food.kcal > 600) s -= 6;  // 아침엔 너무 무거운 건 후순위

  // 4) 영양 보정 (부족 채우기 + 식이섬유 + 나트륨/당류 패널티)
  if (def === "protein") s += (food.protein || 0) * 0.08;
  else if (def === "carbs") s += (food.carbs || 0) * 0.04;
  else if (def === "fat") s += (food.fat || 0) * 0.06;
  s += (food.fiber || 0) * 0.2;
  if (sodiumHigh) s -= (food.sodium || 0) / 600;
  if (sugarHigh) s -= (food.sugar || 0) * 0.15;

  return Math.max(0.05, s); // 0 미만 방지 (가중 샘플링 안정성)
}

/* ----------------------------------------------------------------------------
   가중 랜덤 샘플링 (비복원) — 점수가 높을수록 뽑힐 확률↑,
   그래도 매번 결과가 달라져 "같은 목록 고정" 문제를 푼다.
---------------------------------------------------------------------------- */
function weightedSampleWithoutReplacement(items, k, rng = Math.random) {
  const pool = items.slice();
  const out = [];
  const n = Math.min(k, pool.length);
  for (let i = 0; i < n; i++) {
    const total = pool.reduce((a, x) => a + x._w, 0);
    if (total <= 0) break;
    let r = rng() * total;
    let idx = 0;
    for (; idx < pool.length; idx++) {
      r -= pool[idx]._w;
      if (r <= 0) break;
    }
    if (idx >= pool.length) idx = pool.length - 1;
    out.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return out;
}

/* ----------------------------------------------------------------------------
   추천 풀 만들기 — 컨텍스트 점수 + 가중 랜덤으로 매번 다른 6개 추천
   foods : 음식 DB. stats : computeStats 결과.
   opts  : { emotion, context, allergies, size=6, rng=Math.random }
   - allergies : 안전 가드레일 (위험 음식 전면 제외)
---------------------------------------------------------------------------- */
export function buildRecommendedPool(foods, stats, opts = {}) {
  const { emotion = null, context = null, allergies = [], size = 6, rng } = opts;

  // 1) 안전 가드레일
  const safe = foods.filter((f) => !isUnsafe(f, allergies));
  if (!safe.length) return [];

  // 2) 컨텍스트 점수 계산
  const scored = safe.map((f) => ({ ...f, _w: contextScore(f, { emotion, context, stats }) }));

  // 3) 가중 랜덤 샘플링 (매번 다른 추천)
  const picked = weightedSampleWithoutReplacement(scored, size, rng);

  // _w 는 디버그용 — 결과에서 제거
  return picked.map(({ _w, ...rest }) => rest);
}

export const EMOTION_REPLY = {
  우울: "오늘 좀 가라앉았구나… 옆에 있어줄게. 따뜻한 거 한 입이면 조금 나아질지도 몰라.",
  스트레스: "많이 답답했지. 매콤하고 든든한 걸로 확 풀어버리자!",
  피곤: "에너지가 바닥이네. 가볍지만 든든한 걸로 충전하자.",
  기쁨: "기분 좋은 날엔 맛있는 게 두 배로 맛있지! 같이 골라볼까?",
  심심: "심심하면 새로운 메뉴 모험 어때? 안 먹어본 걸로 골라줄게.",
};
