/* ============================================================================
   foodFeatures — 음식 sensory 자동초안(정적) + 파생 지표(런타임). 순수·테스트 가능.
   ----------------------------------------------------------------------------
   협의 정본 FS-1~12(음식 Feature Schema)의 코드화 v1.
   - 정적 sensory 는 기존 필드(name/cat/warm/kcal/sugar/sodium)에서 **자동 초안**(앞단=Codex 규칙).
   - 파생 지표(valence/arousal/comfort/reward/intensity/kcal_band)는 **런타임 계산·미저장**(뒷단=Claude 산식).
   - food.sensory 가 이미 있으면(사람 검수) 그대로 존중. 결측은 중립 처리(거버넌스).
   ※ v1 자동초안. 핵심 메뉴는 추후 사람 검수(tagging_source=human)로 덮어쓸 수 있다.
============================================================================ */
export const TEXTURE_VOCAB = ["soup", "soft", "chewy", "crispy", "creamy", "fresh", "rice", "noodle", "fried", "saucy"];
const has = (s, re) => re.test(s || "");
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// 정적 sensory 초안 (모든 유저 공통, 메뉴 고정)
export function deriveSensory(food = {}) {
  if (food.sensory) return food.sensory; // 사람 검수 우선
  const name = `${food.name || ""} ${food.cat || ""}`;
  const sugar = food.sugar || 0, sodium = food.sodium || 0, kcal = food.kcal || 0;

  const sweet = sugar >= 18 ? 4 : sugar >= 10 ? 3 : sugar >= 5 ? 2 : sugar > 0 ? 1 : 0;
  const salty = sodium >= 1800 ? 5 : sodium >= 1200 ? 4 : sodium >= 800 ? 3 : sodium >= 400 ? 2 : 1;
  const spicy = has(name, /마라|짬뽕|불|매운|매콤|떡볶|라볶|닭볶|마파|제육|부대|닭발|아귀|낙지|쭈꾸|화끈|불닭/) ? 4
    : has(name, /김치찌|김치|고추|청양|얼큰|매/) ? 2 : 0;
  const sour = has(name, /냉면|비빔|초무침|새콤|회무침|물회|초밥/) ? 2 : 0;
  const caffeine = has(name, /커피|아메리카노|라떼|콜드브루|에스프레소|카페/);
  const bitter = caffeine ? 2 : has(name, /나물|쌈|녹차|홍차/) ? 1 : 0;
  const umami = has(name, /국|탕|찌개|라멘|육수|전골|국밥|곰탕|어묵|우동|짜장|볶음|덮밥/) ? 3
    : has(name, /고기|회|초밥|치킨|불고기/) ? 2 : 1;

  const tx = [];
  if (has(name, /국|탕|찌개|국밥|전골|라멘|우동|국수|칼국수|수제비|짬뽕|죽/)) tx.push("soup");
  if (has(name, /죽|푸딩|두부|계란찜|연두부|순두부/)) tx.push("soft");
  if (has(name, /면|국수|라멘|우동|파스타|짜장|냉면/)) tx.push("noodle");
  if (has(name, /튀김|까스|치킨|탕수|프라이|돈가스|가라아게/)) tx.push("fried");
  if (has(name, /떡|쫄|만두/)) tx.push("chewy");
  if (has(name, /밥|덮밥|볶음밥|비빔밥|김밥|초밥/)) tx.push("rice");
  if (has(name, /샐러드|회|포케|쌈|냉채/)) tx.push("fresh");
  if (has(name, /크림|치즈|라떼|요거트|케이크/)) tx.push("creamy");
  if (has(name, /양념|소스|볶음|불고기|제육|짜장|덮밥/)) tx.push("saucy");
  const textures = tx.slice(0, 3);
  if (!textures.length) textures.push(food.warm ? "soup" : "rice");

  const heaviness = kcal >= 700 ? 5 : kcal >= 550 ? 4 : kcal >= 400 ? 3 : kcal >= 280 ? 2 : 1;
  const temperature = food.warm === true ? "warm" : food.warm === false ? "cold" : "neutral";

  return {
    temperature,
    taste: { sweet, salty, spicy, sour, bitter, umami },
    textures,
    heaviness,
    caffeine,
    tagging_source: "auto",
    tagging_confidence: 0.5,
  };
}

// 파생 지표 (정적 sensory 에서 계산, 미저장)
export function deriveMetrics(food = {}) {
  const s = deriveSensory(food);
  const t = s.taste;
  const sum = t.sweet + t.salty + t.spicy + t.sour + t.bitter + t.umami;
  const intensity_total = clamp01(sum / 18); // 6맛 합 정규화 → 각성 프록시[2]
  const taste_valence = Math.max(-1, Math.min(1, ((t.sweet * 1.0 + t.umami * 0.5) - (t.bitter * 1.0 + t.salty * 0.5)) / 7.5));
  const taste_arousal = intensity_total;

  const warm = s.temperature === "warm";
  const soupy = s.textures.includes("soup") || s.textures.includes("soft");
  const comfort_score = clamp01(
    (warm ? 0.45 : 0) + (soupy ? 0.35 : 0) + (t.sweet >= 3 ? 0.1 : 0) + (s.heaviness >= 2 && s.heaviness <= 4 ? 0.1 : 0)
  );
  const richTex = s.textures.includes("fried") || s.textures.includes("creamy");
  const reward_raw = (t.sweet / 5) * 0.4 + (s.heaviness >= 4 ? 0.3 : 0) + (richTex ? 0.2 : 0) + ((food.fat || 0) >= 20 ? 0.1 : 0);
  const reward_score = Math.min(0.8, clamp01(reward_raw)); // DE-4 윤리 상한 0.8 (너무 낮지 않게)

  const kcal = food.kcal || 0;
  const kcal_band = kcal >= 650 ? "high" : kcal >= 400 ? "mid" : "low";

  return { intensity_total, taste_valence, taste_arousal, comfort_score, reward_score, kcal_band };
}
