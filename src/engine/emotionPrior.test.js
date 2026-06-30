import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEmotion, emotionAxisScore, EMOTIONS } from "./emotionPrior.js";

const warmSoup = { name: "순대국밥", cat: "한식", warm: true, kcal: 600, sodium: 1800, sugar: 4, fat: 20 };
const coldSpicy = { name: "비빔냉면", cat: "분식", warm: false, kcal: 550, sodium: 1200, sugar: 8, fat: 10 };
const spicyStew = { name: "마라탕", cat: "중식", warm: true, kcal: 680, sodium: 1980, sugar: 9, fat: 28 };
const dessert = { name: "초코케이크", cat: "디저트", warm: false, kcal: 500, sodium: 200, sugar: 30, fat: 25 };
const mild = { name: "흰죽", cat: "한식", warm: true, kcal: 250, sodium: 300, sugar: 1, fat: 3 };

test("normalizeEmotion 은 입력 어휘를 6감정으로 매핑", () => {
  assert.equal(normalizeEmotion("우울"), "슬픔");
  assert.equal(normalizeEmotion("기쁨"), "행복");
  assert.equal(normalizeEmotion("스트레스"), "스트레스");
  assert.equal(normalizeEmotion(null), null);
  assert.equal(normalizeEmotion("없는감정"), null);
  for (const e of EMOTIONS) assert.equal(normalizeEmotion(e), e);
});

test("슬픔 = 따뜻한 위로 음식이 차가운 매운 음식보다 높다", () => {
  assert.ok(emotionAxisScore(warmSoup, "슬픔").score > emotionAxisScore(coldSpicy, "슬픔").score);
});

test("분노 = 시원한 음식이 따뜻한 죽보다 높다", () => {
  assert.ok(emotionAxisScore(coldSpicy, "분노").score > emotionAxisScore(mild, "분노").score);
});

test("스트레스 = 매운/보상형 음식에 가점", () => {
  assert.ok(emotionAxisScore(spicyStew, "스트레스").score > 0);
});

test("불안 = 순하고 자극 낮은 음식(흰죽)이 매운 음식보다 높다", () => {
  assert.ok(emotionAxisScore(mild, "불안").score > emotionAxisScore(spicyStew, "불안").score);
});

test("불안 = 익숙한(familiarity 高) 메뉴에 가점([5][7]), 이력 없으면 보류", () => {
  const familiar = emotionAxisScore(mild, "불안", { familiarity: 1 });
  const coldStart = emotionAxisScore(mild, "불안"); // ctx 없음 → 익숙함 가점 보류
  assert.ok(familiar.score > coldStart.score);
  assert.ok(familiar.why.includes("익숙함"));
});

test("점수에는 근거(why) 문자열이 붙는다 / 미지정 감정은 0점", () => {
  const r = emotionAxisScore(warmSoup, "슬픔");
  assert.ok(typeof r.why === "string" && r.why.includes("슬픔"));
  assert.equal(emotionAxisScore(warmSoup, null).score, 0);
});
