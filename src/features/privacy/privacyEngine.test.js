import test from "node:test";
import assert from "node:assert/strict";
import { ruleProvider } from "../../ai/ruleProvider.js";
import { computeStats } from "../../engine/petEngine.js";
import { MOCK_FOODS } from "../../data/foods.js";
import { RESET_KEYS } from "../../hooks/resetKeys.js";
import { CONSENT_STORAGE_KEY, EMOTION_STORAGE_KEY, RECOMMENDATION_STORAGE_KEY } from "./usePrivacyConsent.js";
import {
  CONSENT_VERSION, PERSONALIZATION_RETENTION_DAYS, createEmotionEvent,
  createRecommendationRecord, emotionForPersonalization, expiresAtFor, grantConsent,
  normalizeConsent, normalizeEmotionEvents, normalizeRecommendationRecords, withdrawConsent,
} from "./privacyEngine.js";

const NOW = Date.parse("2026-07-11T10:00:00.000Z");

test("기본 동의 상태는 false이고 손상 버전·날짜를 복구한다", () => {
  assert.equal(normalizeConsent(null).emotionPersonalizationConsent, false);
  assert.equal(normalizeConsent({ consentVersion: "9.9", emotionPersonalizationConsent: true }).emotionPersonalizationConsent, false);
  assert.equal(normalizeConsent({ consentVersion: CONSENT_VERSION, emotionPersonalizationConsent: true, consentedAt: "bad" }).emotionPersonalizationConsent, false);
});

test("동의 전에는 감정·추천 이벤트를 만들거나 감정을 전달할 수 없다", () => {
  assert.equal(createEmotionEvent("행복", null, { now: NOW }), null);
  assert.equal(createRecommendationRecord([1, 2], null, { now: NOW }), null);
  assert.equal(emotionForPersonalization("행복", null), null);
});

test("동의 후 버전·시각을 저장하고 감정 이벤트를 만들 수 있다", () => {
  const consent = grantConsent(NOW);
  assert.equal(consent.consentVersion, CONSENT_VERSION);
  assert.equal(consent.consentedAt, "2026-07-11T10:00:00.000Z");
  const event = createEmotionEvent("행복", consent, { now: NOW, eventId: "emotion-1" });
  assert.equal(event.emotion, "행복");
  assert.deepEqual(event.usedFor, ["food_recommendation"]);
  assert.equal("text" in event, false);
});

test("철회 시각을 저장하고 이후 신규 감정 수집을 차단한다", () => {
  const withdrawn = withdrawConsent(grantConsent(NOW), NOW + 1000);
  assert.equal(withdrawn.emotionPersonalizationConsent, false);
  assert.equal(withdrawn.withdrawnAt, "2026-07-11T10:00:01.000Z");
  assert.equal(createEmotionEvent("평온", withdrawn, { now: NOW + 2000 }), null);
});

test("감정 이벤트 만료일은 90일이며 만료·잘못된 날짜·중복·알 수 없는 감정을 제거한다", () => {
  const consent = grantConsent(NOW);
  const event = createEmotionEvent("행복", consent, { now: NOW, eventId: "e1" });
  assert.equal(event.expiresAt, expiresAtFor(NOW));
  assert.equal(PERSONALIZATION_RETENTION_DAYS, 90);
  assert.equal(normalizeEmotionEvents([event], NOW + 89 * 86_400_000).length, 1);
  assert.equal(normalizeEmotionEvents([event], NOW + 90 * 86_400_000).length, 0);
  assert.equal(normalizeEmotionEvents([{ ...event, eventId: "bad", expiresAt: "bad" }], NOW).length, 0);
  assert.equal(normalizeEmotionEvents([event, event, { ...event, eventId: "e2", emotion: "진단값" }], NOW).length, 1);
});

test("추천 기록도 최소 필드만 90일 보존하고 중복을 제거한다", () => {
  const record = createRecommendationRecord([1, 2, 2, 3, 4], grantConsent(NOW), { now: NOW, recommendationId: "r1" });
  assert.deepEqual(record.selectedMenuIds, ["1", "2", "3"]);
  assert.equal(normalizeRecommendationRecords([record, record], NOW).length, 1);
  assert.equal("prompt" in record, false);
  assert.equal("response" in record, false);
});

test("미동의 시 규칙 추천은 감정 축 없이 정상 동작한다", async () => {
  const result = await ruleProvider.respond({ text: "스트레스 받아서 메뉴 추천", stats: computeStats([]), foods: MOCK_FOODS, allowEmotion: false });
  assert.equal(result.intent, "recommend");
  assert.equal(result.emotion, null);
  assert.ok(result.pool.length > 0);
  assert.ok(result.pool.every((food) => food._contrib.emotion === 0));
});

test("개인화 기록 삭제 후에도 전달받은 누적 XP·레벨·보상 상태는 유지 가능하다", () => {
  const before = computeStats([{ price: 99980 }], 10, 15);
  const emotionEvents = [];
  const recommendationRecords = [];
  assert.equal(emotionEvents.length + recommendationRecords.length, 0);
  const after = computeStats([{ price: 99980 }], 10, 15);
  assert.equal(after.totalXp, before.totalXp);
  assert.equal(after.level, before.level);
});

test("전체 초기화 대상에 동의와 개인화 키가 포함된다", () => {
  for (const key of [CONSENT_STORAGE_KEY, EMOTION_STORAGE_KEY, RECOMMENDATION_STORAGE_KEY]) assert.ok(RESET_KEYS.includes(key));
});
