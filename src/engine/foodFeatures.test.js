import test from "node:test";
import assert from "node:assert/strict";
import { deriveSensory, deriveMetrics } from "./foodFeatures.js";

const warmSoup = { name: "순대국밥", cat: "한식", warm: true, kcal: 600, sodium: 1800, sugar: 4, fat: 20 };
const coldNoodle = { name: "물냉면", cat: "분식", warm: false, kcal: 500, sodium: 1100, sugar: 8, fat: 10 };
const spicy = { name: "마라탕", cat: "중식", warm: true, kcal: 680, sodium: 1980, sugar: 9, fat: 28 };
const dessert = { name: "초코케이크", cat: "디저트", warm: false, kcal: 500, sodium: 200, sugar: 30, fat: 25 };

test("temperature 는 warm 불리언에서 도출", () => {
  assert.equal(deriveSensory(warmSoup).temperature, "warm");
  assert.equal(deriveSensory(coldNoodle).temperature, "cold");
  assert.equal(deriveSensory({ name: "김밥" }).temperature, "neutral"); // warm 미정
});

test("매운 메뉴는 spicy 높게, 단 디저트는 sweet 높게 자동초안", () => {
  assert.ok(deriveSensory(spicy).taste.spicy >= 3);
  assert.ok(deriveSensory(dessert).taste.sweet >= 4);
});

test("textures 는 1~3개, soup/noodle 등 통제어휘", () => {
  const tx = deriveSensory(warmSoup).textures;
  assert.ok(tx.length >= 1 && tx.length <= 3);
  assert.ok(tx.includes("soup"));
  assert.ok(deriveSensory(coldNoodle).textures.includes("noodle"));
});

test("사람 검수 sensory 가 있으면 그대로 존중", () => {
  const tagged = { name: "X", sensory: { temperature: "neutral", taste: { sweet: 0 }, textures: ["soft"] } };
  assert.equal(deriveSensory(tagged).temperature, "neutral");
});

test("comfort 는 따뜻한 국물이 높고, reward 는 상한 0.8", () => {
  assert.ok(deriveMetrics(warmSoup).comfort_score > deriveMetrics(coldNoodle).comfort_score);
  assert.ok(deriveMetrics(dessert).reward_score <= 0.8);
});

test("kcal_band 는 절대 임계(low/mid/high)", () => {
  assert.equal(deriveMetrics({ kcal: 300 }).kcal_band, "low");
  assert.equal(deriveMetrics({ kcal: 500 }).kcal_band, "mid");
  assert.equal(deriveMetrics({ kcal: 700 }).kcal_band, "high");
});
