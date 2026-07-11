import test from "node:test";
import assert from "node:assert/strict";
import { createRecommendationRecord, grantConsent } from "../privacy/privacyEngine.js";
import { buildRuleRecommendationReason, isValidRecommendationReason, normalizeRecommendationResults } from "./recommendationResultEngine.js";

const food = (id, overrides = {}) => ({ id, shopId: `shop-${id}`, name: `메뉴${id}`, shop: `가게${id}`, price: 10000, allergens: [], warm: true, _contrib: { base: 1, weather: 2, time: 1, emotion: 0, nutrition: 1 }, ...overrides });

test("최종 추천은 최대 3개이며 1~2개 후보는 그대로 반환한다", () => {
  assert.equal(normalizeRecommendationResults([1, 2, 3, 4].map(food)).length, 3);
  assert.equal(normalizeRecommendationResults([food(1), food(2)]).length, 2);
});

test("중복 메뉴 ID와 사실상 동일한 가게·메뉴를 제거한다", () => {
  const result = normalizeRecommendationResults([food(1), food(1), food(2, { shopId: "shop-1", name: "메뉴1" }), food(3)]);
  assert.deepEqual(result.map((card) => card.menuId), ["1", "3"]);
});

test("알레르기 후보와 안전 후보 밖 AI 메뉴 ID를 최종 카드에서 제외한다", () => {
  const result = normalizeRecommendationResults([food(1), food(2, { allergens: ["nuts"] }), food(999)], { allergies: ["nuts"], safeCandidateIds: [1, 2] });
  assert.deepEqual(result.map((card) => card.menuId), ["1"]);
});

test("정상 AI 이유는 사용하고 빈 값·긴 값·진단 표현·외부 메뉴 언급은 규칙 이유로 폴백한다", () => {
  const normal = normalizeRecommendationResults([food(1)], { aiReason: "현재 날씨와 시간에 편하게 즐기기 좋은 후보예요." });
  assert.equal(normal[0].reason, "현재 날씨와 시간에 편하게 즐기기 좋은 후보예요.");
  for (const bad of ["", "가".repeat(121), "이 메뉴가 불안장애 치료에 도움이 돼요.", "«없는메뉴»를 추천해요."]) {
    const result = normalizeRecommendationResults([food(1)], { aiReason: bad });
    assert.notEqual(result[0].reason, bad);
  }
});

test("감정 미동의 이유는 감정 언급을 거부하고 동의 시 제한된 분위기 이유를 허용한다", () => {
  const reason = "오늘 선택한 기분과 잘 어울리는 따뜻한 후보예요.";
  assert.equal(isValidRecommendationReason(reason, { emotionConsent: false }), false);
  assert.equal(isValidRecommendationReason(reason, { emotionConsent: true }), true);
  const result = normalizeRecommendationResults([food(1)], { emotionConsent: true, emotion: "평온", aiReason: reason });
  assert.equal(result[0].reason, reason);
});

test("규칙 이유는 날씨·시간·주문 이력 우선순위로 모든 카드에 생성된다", () => {
  const weather = buildRuleRecommendationReason(food(1), { context: { weather: { cold: true } } });
  const time = buildRuleRecommendationReason(food(1), { context: { time: { meal: "dinner" } } });
  const history = buildRuleRecommendationReason(food(1), {});
  assert.match(weather.reason, /날씨|쌀쌀/);
  assert.match(time.reason, /저녁/);
  assert.match(history.reason, /주문|취향|균형/);
  assert.ok(normalizeRecommendationResults([food(1), food(2), food(3)]).every((card) => card.reason));
});

test("0개 후보는 빈 배열이며 이미지·가격 누락 시 임의 값을 만들지 않는다", () => {
  assert.deepEqual(normalizeRecommendationResults([]), []);
  const card = normalizeRecommendationResults([food(1, { price: undefined, imageUrl: undefined, thumb: undefined })])[0];
  assert.equal(card.price, null);
  assert.equal(card.imageUrl, null);
  assert.equal(card.imageFallback, "🍽️");
});

test("개인화 추천 기록에는 최종 노출한 최대 3개 ID만 저장한다", () => {
  const cards = normalizeRecommendationResults([1, 2, 3, 4].map(food));
  const record = createRecommendationRecord(cards.map((card) => card.menuId), grantConsent(Date.now()), { now: Date.now(), recommendationId: "r" });
  assert.deepEqual(record.selectedMenuIds, ["1", "2", "3"]);
  assert.equal(createRecommendationRecord(cards.map((card) => card.menuId), null), null);
});
