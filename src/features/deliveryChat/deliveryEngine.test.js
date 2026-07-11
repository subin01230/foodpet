import test from "node:test";
import assert from "node:assert/strict";
import { FEATURES } from "../../config.js";
import {
  CHAT_SESSION_MS, MAX_PROACTIVE_MESSAGES, beginDelivery, canUseDeliveryChat,
  completeDelivery, createDeliveryOrder, declineChat, endChat, normalizeDeliveryState,
  optInChat, recordProactiveMessage, remainingDeliveryMinutes,
} from "./deliveryEngine.js";
import { DELIVERY_STORAGE_KEY } from "./useDeliveryChat.js";
import { RESET_KEYS } from "../../hooks/resetKeys.js";

const NOW = Date.parse("2026-07-11T09:00:00.000Z");

test("주문이 없거나 준비 중이면 대화를 시작할 수 없다", () => {
  assert.equal(canUseDeliveryChat(null, NOW), false);
  const preparing = createDeliveryOrder("order-1", 30, NOW);
  assert.equal(preparing.deliveryStatus, "preparing");
  assert.equal(optInChat(preparing, NOW).chatOptedIn, false);
});

test("배달 중 미동의 상태에서는 AI 대화 가드가 닫혀 있다", () => {
  const delivering = beginDelivery(createDeliveryOrder("order-1", 30, NOW), NOW);
  assert.equal(delivering.deliveryStatus, "delivering");
  assert.equal(canUseDeliveryChat(delivering, NOW), false);
});

test("사용자가 시작한 뒤에만 30분 대화가 가능하다", () => {
  const delivering = beginDelivery(createDeliveryOrder("order-1", 40, NOW), NOW);
  const opted = optInChat(delivering, NOW + 1000);
  assert.equal(opted.chatOptedIn, true);
  assert.equal(canUseDeliveryChat(opted, NOW + 1000), true);
  assert.equal(canUseDeliveryChat(opted, NOW + 1000 + CHAT_SESSION_MS), false);
});

test("사용자 종료와 배달 완료는 대화를 즉시 닫는다", () => {
  const opted = optInChat(beginDelivery(createDeliveryOrder("order-1", 40, NOW), NOW), NOW);
  assert.equal(canUseDeliveryChat(endChat(opted, NOW + 1000), NOW + 1000), false);
  const completed = completeDelivery(opted, NOW + 2000);
  assert.equal(completed.deliveryStatus, "delivered");
  assert.equal(completed.chatOptedIn, false);
});

test("대화 사용 안 함 선택은 주문에 저장되고 다시 옵트인되지 않는다", () => {
  const delivering = beginDelivery(createDeliveryOrder("order-1", 30, NOW), NOW);
  const declined = declineChat(delivering, NOW + 1);
  assert.ok(declined.chatEndedAt);
  assert.equal(optInChat(declined, NOW + 2).chatOptedIn, false);
});

test("예상 도착 시간이 지나면 배달 완료 및 옵트아웃으로 복구한다", () => {
  const opted = optInChat(beginDelivery(createDeliveryOrder("order-1", 1, NOW), NOW), NOW);
  const restored = normalizeDeliveryState(opted, NOW + 60_001);
  assert.equal(restored.deliveryStatus, "delivered");
  assert.equal(restored.chatOptedIn, false);
  assert.equal(remainingDeliveryMinutes(restored, NOW + 60_001), 0);
});

test("새 주문은 이전 주문의 옵트인과 선제 발화 횟수를 이어받지 않는다", () => {
  const old = optInChat(beginDelivery(createDeliveryOrder("old", 30, NOW), NOW), NOW);
  const newer = createDeliveryOrder("new", 25, NOW + 5000);
  assert.notEqual(newer.activeOrderId, old.activeOrderId);
  assert.equal(newer.chatOptedIn, false);
  assert.equal(newer.chatStartedAt, null);
  assert.equal(newer.proactiveMessageCount, 0);
});

test("손상 저장값과 알 수 없는 주문 ID를 안전한 초기 상태로 복구한다", () => {
  assert.deepEqual(normalizeDeliveryState(null, NOW).deliveryStatus, "idle");
  const broken = normalizeDeliveryState({ activeOrderId: 123, deliveryStatus: "hacked", proactiveMessageCount: -5, extra: true }, NOW);
  assert.equal(broken.activeOrderId, null);
  assert.equal(broken.deliveryStatus, "idle");
  assert.equal(broken.proactiveMessageCount, 0);
  assert.equal("extra" in broken, false);
});

test("진행 중 배달 저장값은 새로고침 시 정규화해 복원할 수 있다", () => {
  const state = beginDelivery(createDeliveryOrder("order-1", 30, NOW), NOW);
  const restored = normalizeDeliveryState(JSON.parse(JSON.stringify(state)), NOW + 1000);
  assert.equal(restored.activeOrderId, "order-1");
  assert.equal(restored.deliveryStatus, "delivering");
});

test("선제 발화는 옵트인 전 차단되고 세션당 최대 횟수를 지킨다", () => {
  let state = beginDelivery(createDeliveryOrder("order-1", 30, NOW), NOW);
  assert.equal(recordProactiveMessage(state, NOW).recorded, false);
  state = optInChat(state, NOW);
  for (let i = 0; i < MAX_PROACTIVE_MESSAGES; i++) {
    const result = recordProactiveMessage(state, NOW + i + 1);
    assert.equal(result.recorded, true); state = result.state;
  }
  assert.equal(recordProactiveMessage(state, NOW + 10).recorded, false);
});

test("음성 입력과 TTS는 기본 OFF다", () => {
  assert.equal(FEATURES.voice, false);
  assert.equal(FEATURES.voiceReply, false);
});

test("배달 저장 키는 전체 초기화에 포함된다", () => {
  assert.equal(DELIVERY_STORAGE_KEY, "foodpet_active_delivery_v1");
  assert.ok(RESET_KEYS.includes(DELIVERY_STORAGE_KEY));
});
