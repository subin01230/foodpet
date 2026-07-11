import test from "node:test";
import assert from "node:assert/strict";
import { computeStats } from "../../engine/petEngine.js";
import { normalizeStoredRewards, rewardsForLevelRange } from "../coupons/couponEngine.js";
import { completeDelivery, createDeliveryOrder } from "../deliveryChat/deliveryEngine.js";
import {
  FEEDBACK_EVENT_TYPE, FEEDBACK_XP, appendFeedbackEvent, canSubmitFeedback,
  createFeedbackEvent, feedbackXpTotal, normalizeFeedbackEvents, summarizeFeedback,
  validateFeedback,
} from "./feedbackEngine.js";
import { FEEDBACK_AWARDED_ORDERS_KEY, FEEDBACK_STORAGE_KEY, FEEDBACK_XP_LEDGER_KEY } from "./usePostDeliveryFeedback.js";
import { RESET_KEYS } from "../../hooks/resetKeys.js";

const NOW = Date.parse("2026-07-11T10:00:00.000Z");
const delivered = completeDelivery(createDeliveryOrder("order-1", 30, NOW), NOW);
const base = { orderId: "order-1", menuIds: ["menu-1"], shopId: "shop-1", context: { weather: "rain", timeSlot: "dinner" } };
const make = (feedback = { satisfaction: "satisfied" }, id = "feedback-1") => createFeedbackEvent({ ...base, feedback }, { now: NOW, eventId: id });

test("배달 완료 전에는 불가하고 완료 후에는 피드백 가능하다", () => {
  assert.equal(canSubmitFeedback([], createDeliveryOrder("order-1", 30, NOW)), false);
  assert.equal(canSubmitFeedback([], delivered), true);
});

test("만족도는 필수이며 허용되지 않은 만족도를 거부한다", () => {
  assert.equal(validateFeedback({}).valid, false);
  assert.equal(validateFeedback({ satisfaction: "excellent" }).valid, false);
  assert.equal(validateFeedback({ satisfaction: "satisfied" }).valid, true);
});

test("허용되지 않은 재주문 값은 거부하고 음식 속성은 제거한다", () => {
  assert.equal(validateFeedback({ satisfaction: "neutral", reorderIntent: "always" }).valid, false);
  const result = validateFeedback({ satisfaction: "neutral", reorderIntent: "maybe", attributes: ["warm", "secret", "warm"] });
  assert.deepEqual(result.value.attributes, ["warm"]);
});

test("이벤트에 ID·주문 ID·제출 시각·고정 XP가 저장된다", () => {
  const event = make();
  assert.equal(event.eventId, "feedback-1");
  assert.equal(event.eventType, FEEDBACK_EVENT_TYPE);
  assert.equal(event.orderId, "order-1");
  assert.equal(event.submittedAt, "2026-07-11T10:00:00.000Z");
  assert.equal(event.xpGranted, FEEDBACK_XP);
  assert.equal("reviewText" in event, false);
});

test("피드백 이벤트는 원본을 수정하지 않고 append-only로 추가한다", () => {
  const original = [];
  const result = appendFeedbackEvent(original, make());
  assert.equal(original.length, 0);
  assert.equal(result.events.length, 1);
  assert.equal(result.appended, true);
  assert.equal(result.xpGranted, FEEDBACK_XP);
});

test("동일 주문의 재제출과 빠른 중복 호출은 XP를 한 번만 지급한다", () => {
  const first = appendFeedbackEvent([], make());
  const second = appendFeedbackEvent(first.events, make({ satisfaction: "disappointed" }, "feedback-2"));
  assert.equal(first.xpGranted, FEEDBACK_XP);
  assert.equal(second.appended, false);
  assert.equal(second.xpGranted, 0);
  assert.equal(feedbackXpTotal(second.events), FEEDBACK_XP);
});

test("긍정·부정 피드백은 동일한 XP를 지급한다", () => {
  const positive = appendFeedbackEvent([], make({ satisfaction: "very_satisfied" }, "p"));
  const negativeEvent = createFeedbackEvent({ ...base, orderId: "order-2", feedback: { satisfaction: "disappointed" } }, { now: NOW, eventId: "n" });
  const negative = appendFeedbackEvent([], negativeEvent);
  assert.equal(positive.xpGranted, FEEDBACK_XP);
  assert.equal(negative.xpGranted, FEEDBACK_XP);
});

test("건너뛰기는 이벤트 생성 함수를 호출하지 않으므로 XP가 없다", () => {
  assert.equal(feedbackXpTotal([]), 0);
});

test("손상 배열·타입·날짜·값과 중복 eventId/orderId를 정리한다", () => {
  assert.deepEqual(normalizeFeedbackEvents(null), []);
  const valid = make();
  const duplicateId = { ...make({ satisfaction: "neutral" }, "feedback-1"), orderId: "order-2" };
  const duplicateOrder = { ...make({ satisfaction: "neutral" }, "feedback-3") };
  const broken = { ...make({}, "bad"), submittedAt: "bad-date" };
  const result = normalizeFeedbackEvents([valid, duplicateId, duplicateOrder, broken, { eventType: "unknown" }]);
  assert.equal(result.length, 1);
});

test("피드백 XP는 주문·출석과 별도로 합산되고 레벨 보상은 중복되지 않는다", () => {
  const before = computeStats([{ price: 99980 }], 0, 0);
  const after = computeStats([{ price: 99980 }], 10, FEEDBACK_XP);
  assert.equal(before.level, 1);
  assert.equal(after.orderXp, 99980);
  assert.equal(after.attendanceXp, 10);
  assert.equal(after.feedbackXp, FEEDBACK_XP);
  assert.equal(after.level, 2);
  const earned = rewardsForLevelRange(before.level, after.level, "2026-07-11");
  assert.equal(normalizeStoredRewards([...earned, ...earned]).length, 1);
});

test("추천 개인화용 요약은 만족 메뉴·재주문·속성·아쉬운 메뉴를 집계한다", () => {
  const e1 = make({ satisfaction: "satisfied", reorderIntent: "yes", attributes: ["warm", "familiar"] }, "e1");
  const e2 = createFeedbackEvent({ ...base, orderId: "order-2", menuIds: ["menu-2"], feedback: { satisfaction: "disappointed", reorderIntent: "no", attributes: ["warm"] } }, { now: NOW + 1, eventId: "e2" });
  const summary = summarizeFeedback([e1, e2]);
  assert.equal(summary.attributeCounts.warm, 2);
  assert.deepEqual(summary.highReorderMenuIds, ["menu-1"]);
  assert.deepEqual(summary.disappointedMenuIds, ["menu-2"]);
});

test("피드백 저장 키는 전체 초기화 대상이다", () => {
  assert.equal(FEEDBACK_STORAGE_KEY, "foodpet_feedback_events_v1");
  assert.ok(RESET_KEYS.includes(FEEDBACK_STORAGE_KEY));
  assert.ok(RESET_KEYS.includes(FEEDBACK_XP_LEDGER_KEY));
  assert.ok(RESET_KEYS.includes(FEEDBACK_AWARDED_ORDERS_KEY));
});

test("피드백 이벤트는 90일 후 만료되지만 이미 지급된 XP 원장은 유지할 수 있다", () => {
  const event = make();
  assert.equal(normalizeFeedbackEvents([event], NOW + 89 * 86_400_000).length, 1);
  assert.equal(normalizeFeedbackEvents([event], NOW + 90 * 86_400_000).length, 0);
  const retainedXpLedger = FEEDBACK_XP;
  assert.equal(computeStats([], 0, retainedXpLedger).feedbackXp, FEEDBACK_XP);
  assert.equal(summarizeFeedback([]).eventCount, 0);
});
