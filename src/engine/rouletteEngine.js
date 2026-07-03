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
import { emotionAxisScore } from "./emotionPrior.js";
import { deriveSensory } from "./foodFeatures.js";

/* 발화 속 '부정 조건'(예: "매운 건 싫어", "속 편한 걸로")을 추출해 해당 속성의 음식을
   후보에서 하드 제외한다. 알레르기 가드와 같은 계층의 '사용자 제약'(안전은 아니지만
   명시적 요청). 과도 제외로 후보가 0이 되면 원본을 유지해 추천 자체가 사라지지 않게 한다.
   반환: { foods, tags } — tags 는 "적용: 매운맛 제외"처럼 화면 노출용.
   정직 표시 가드(P0-1): 태그는 발화 감지가 아니라 **그 규칙이 실제로 후보를 제거했을 때만**
   부여한다. 0건 폴백(원본 유지) 시에도 태그 없음 — 제외를 표시하고 제외 안 하는 자기모순 방지. */
const NEG_RULES = [
  { key: "매운맛 제외", re: /매운.{0,10}(싫|말고|빼|별로|안\s|아니|못)|안\s*매운|맵지\s*않|덜\s*매운|순한\s*[걸거]/, drop: (s) => s.taste.spicy >= 2 },
  { key: "느끼함 제외", re: /(기름진|느끼).{0,10}(싫|말고|빼|별로|안\s|아니)|안\s*느끼|담백한?\s*[걸거]/, drop: (s) => s.heaviness >= 4 },
  { key: "속 편한", re: /부담\s*(없|안|덜)|속\s*(편|이\s*편)|가벼운\s*[걸거]|소화\s*(잘|편)/, drop: (s) => s.heaviness >= 4 },
];

export function filterByNegation(foods, text) {
  const t = (text || "").toLowerCase();
  const active = NEG_RULES.filter((r) => r.re.test(t));
  if (!active.length) return { foods, tags: [] };
  const applied = new Set(); // 실제로 후보를 제거한 규칙만 기록
  const kept = (foods || []).filter((f) => {
    const s = deriveSensory(f);
    let dropped = false;
    for (const r of active) {
      if (r.drop(s)) { applied.add(r.key); dropped = true; }
    }
    return !dropped;
  });
  if (!kept.length) return { foods, tags: [] }; // 완화 폴백 — 실제 제외 없음이므로 태그도 없음
  return { foods: kept, tags: active.filter((r) => applied.has(r.key)).map((r) => r.key) };
}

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
  // 의도(룰렛/추천)로 분류되더라도 발화 속 감정을 함께 추출해 반환(B6).
  //  "스트레스 받는데 추천해줘" → {type:"recommend", emotion:"스트레스"}.
  //  추측 가점이 아니라 실제 발화 신호이므로 거버넌스 §9와 충돌하지 않는다.
  let emotion = null;
  for (const key of Object.keys(EMOTION_LEXICON)) {
    if (t.includes(key)) { emotion = EMOTION_LEXICON[key]; break; }
  }
  if (/룰렛|돌려|골라|뭐\s*먹|메뉴\s*골/.test(t)) return { type: "roulette", emotion };
  if (/추천|메뉴|뭐\s*있|먹을\s*거/.test(t)) return { type: "recommend", emotion };
  return { type: "empathy", emotion };
}

/* ----------------------------------------------------------------------------
   컨텍스트 점수 — 음식 × (기분·날씨·시간) → 0~∞ 적합도
   "0이면 절대 안 뽑힘"이 되지 않도록 모든 음식에 작은 베이스 점수를 부여해
   매번 색다른 메뉴도 가끔 끼어들 수 있게 한다.
---------------------------------------------------------------------------- */
/* 유저-메뉴 익숙도(0~1) — 누적 재주문 3회+ 를 완전 익숙으로 본다.
   이력이 없으면(신규/cold-start) undefined → 불안 익숙함 가점 보류(추측 가점 금지, 거버넌스 §9). */
export function familiarityFor(food, stats) {
  const counts = stats?.reorderByName;
  if (!counts || !stats?.orderCount) return undefined;
  const n = counts[food?.name] || 0;
  return Math.min(1, n / 3);
}

/* 후보 점수 = 축별 기여도(base/weather/time/emotion/nutrition) + 합계 + 감정 근거.
   기여도 분해(기준 §5)는 설명가능성 + 추후 Gemini 재정렬 페이로드(§8)에 쓰인다.
   날씨·시간·영양 가중치는 기존과 동일. 감정 축만 'mood 태그(하위호환) + sensory 술어(근거)'로 격상. */
export function scoreCandidate(food, { emotion, context, stats } = {}) {
  const def = analyzeDeficiency(stats?.totals);
  const flags = stats?.health?.flags ?? [];
  const sodiumHigh = flags.some((f) => f.key === "sodium");
  const sugarHigh = flags.some((f) => f.key === "sugar");
  const c = { base: 1, weather: 0, time: 0, emotion: 0, nutrition: 0 };
  let emotionWhy = null;

  // 1) 감정 — mood 태그 보너스(하위호환) + sensory 술어(근거 기반, emotionPrior)
  if (emotion) {
    if (food.mood?.includes(emotion)) c.emotion += 8;
    else if (food.mood?.includes("위로")) c.emotion += 3;
    const familiarity = familiarityFor(food, stats); // 유저-메뉴 익숙도(불안 1순위 신호)
    const ax = emotionAxisScore(food, emotion, { familiarity });
    c.emotion += ax.score;
    emotionWhy = ax.why;
  }

  // 2) 날씨 — 변수 충돌 해소(P1-1): 단기 기상 이벤트(비/눈) > 기온/무더위 베이스.
  //    독립 가산이 아니라 "오늘의 모드"를 하나 골라(acute → muggy/hot → cold) 우열을
  //    설계로 고정한다. 무더위·미세먼지 감각 판정은 deriveSensory 파생으로 재태깅 없이 흡수.
  const w = context?.weather;
  if (w && !w.loading) {
    const tags = food.weather || ["any"];
    const s = deriveSensory(food);
    const acute = w.rainy || w.kind === "snow"; // 비/눈 = 단기 이벤트 우선

    if (acute) {
      // 비/눈 오는 날: '비 모드'가 더위 모드를 누른다 → 따뜻·국물 우선
      if (tags.includes("rain") || food.warm) c.weather += 7;
      if (s.temperature === "cold") c.weather -= 2;
    } else if (w.muggy || w.hot) {
      // 무덥고 습함(불쾌지수↑) → 수분감·시원·담백 (냉면류는 temperature:"cold"로 1순위 포착, B5)
      if (s.temperature === "cold" || tags.includes("hot")) c.weather += 5;
      if (s.textures.includes("fresh")) c.weather += 3;   // 샐러드·회·냉채(보너스)
      if (s.heaviness >= 4) c.weather -= 3;                // 기름지고 무거운 건 감점
      if (food.warm) c.weather -= 3;
    } else if (w.cold) {
      if (tags.includes("cold")) c.weather += 7;
      if (!food.warm) c.weather -= 2;
    }
    if (tags.includes("any")) c.weather += 1;
    // 미세먼지 '나쁨'(pmRank≥2): 데모 메뉴 전부가 배달이라 점수 차등 불가(B2) → 가점 없음.
    //   미세먼지 가치는 ruleProvider.weatherNote / Gemini 페이로드의 '설명 서사'로만 표현.
  }

  // 3) 시간(끼니대)
  const meal = context?.time?.meal;
  if (meal && food.meals?.includes(meal)) c.time += 6;
  if (meal === "late" && food.kcal > 700) c.time -= 7;
  if (meal === "breakfast" && food.kcal > 600) c.time -= 6;

  // 4) 영양 보정
  if (def === "protein") c.nutrition += (food.protein || 0) * 0.08;
  else if (def === "carbs") c.nutrition += (food.carbs || 0) * 0.04;
  else if (def === "fat") c.nutrition += (food.fat || 0) * 0.06;
  c.nutrition += (food.fiber || 0) * 0.2;
  if (sodiumHigh) c.nutrition -= (food.sodium || 0) / 600;
  if (sugarHigh) c.nutrition -= (food.sugar || 0) * 0.15;

  const total = Math.max(0.05, c.base + c.weather + c.time + c.emotion + c.nutrition);
  return { total, contributions: c, emotionWhy };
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

  // 2) 후보 점수 계산 (축 기여도 포함 — 설명가능성·추후 Gemini 재정렬용)
  const scored = safe.map((f) => {
    const r = scoreCandidate(f, { emotion, context, stats });
    return { ...f, _w: r.total, _contrib: r.contributions, _emotionWhy: r.emotionWhy };
  });

  // 3) 가중 랜덤 샘플링 (매번 다른 추천)
  const picked = weightedSampleWithoutReplacement(scored, size, rng);

  // _w(가중치)는 디버그용 — 결과에서 제거. _contrib/_emotionWhy 는 설명용으로 유지.
  return picked.map(({ _w, ...rest }) => rest);
}

export const EMOTION_REPLY = {
  우울: "오늘 좀 가라앉았구나… 옆에 있어줄게. 따뜻한 거 한 입이면 조금 나아질지도 몰라.",
  스트레스: "많이 답답했지. 매콤하고 든든한 걸로 확 풀어버리자!",
  피곤: "에너지가 바닥이네. 가볍지만 든든한 걸로 충전하자.",
  기쁨: "기분 좋은 날엔 맛있는 게 두 배로 맛있지! 같이 골라볼까?",
  심심: "심심하면 새로운 메뉴 모험 어때? 안 먹어본 걸로 골라줄게.",
};
