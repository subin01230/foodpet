import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVEL_REWARDS, normalizeStoredRewards, rewardForLevel, rewardsForLevelRange } from "./couponEngine.js";

test("레벨별 보상은 조건과 결과가 고정되어 있다", () => {
  assert.equal(rewardForLevel(2)?.id, "first-growth-badge");
  assert.equal(rewardForLevel(3)?.id, "emotion-taste-report");
  assert.equal(rewardForLevel(4)?.id, "growth-memory-frame");
  assert.equal(rewardForLevel(5)?.id, "season-pet-design");
  assert.equal(rewardForLevel(7)?.id, "growth-celebration-card");
  assert.equal(rewardForLevel(6), null);
});

test("여러 레벨을 한 번에 올라도 해당 구간의 보상을 빠짐없이 확정 지급한다", () => {
  const rewards = rewardsForLevelRange(1, 5, "2026-07-11");
  assert.deepEqual(rewards.map((reward) => reward.level), [2, 3, 4, 5]);
  assert.ok(rewards.every((reward) => reward.acquired && reward.acquiredAt === "2026-07-11"));
});

test("보상 정의에는 금액·할인·추첨 필드가 없다", () => {
  for (const reward of LEVEL_REWARDS) {
    assert.equal("value" in reward, false);
    assert.equal("weight" in reward, false);
    assert.equal("discount" in reward, false);
    assert.ok(reward.name && reward.condition && reward.description && reward.message);
  }
});

test("과거 쿠폰 데이터와 손상 데이터는 안전하게 무시한다", () => {
  const legacy = [
    { id: "cp-old", type: "amount", value: 3000, label: "legacy" },
    null,
    { bad: true },
  ];
  assert.deepEqual(normalizeStoredRewards(legacy), []);
  assert.deepEqual(normalizeStoredRewards("broken"), []);
});

test("새 보상 데이터는 정의 기준으로 정규화하고 중복을 제거한다", () => {
  const stored = [
    { id: "first-growth-badge", acquiredAt: "2026-07-11", name: "변조된 이름" },
    { id: "first-growth-badge", acquiredAt: "2026-07-12" },
  ];
  const result = normalizeStoredRewards(stored);
  assert.equal(result.length, 1);
  assert.equal(result[0].name, "첫 성장 배지");
  assert.equal(result[0].acquiredAt, "2026-07-11");
});
