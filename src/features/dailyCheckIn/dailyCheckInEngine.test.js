import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHECK_IN_XP, checkInStatus, claimDailyFood, daysBetween, formatLocalDate,
  normalizeCheckInState, useDailyFood,
} from "./dailyCheckInEngine.js";
import { computeStats } from "../../engine/petEngine.js";
import { normalizeStoredRewards, rewardsForLevelRange } from "../coupons/couponEngine.js";
import { DAILY_CHECK_IN_STORAGE_KEY } from "./useDailyCheckIn.js";
import { RESET_KEYS } from "../../hooks/resetKeys.js";

const TODAY = "2026-07-11";

test("신규 사용자는 오늘 출석 가능하고 출석만으로 XP가 늘지 않는다", () => {
  const initial = normalizeCheckInState(null);
  assert.equal(checkInStatus(initial, TODAY), "available");
  const result = claimDailyFood(initial, TODAY);
  assert.equal(result.claimed, true);
  assert.equal(checkInStatus(result.state, TODAY), "claimed");
  assert.equal(result.state.attendanceXp, 0);
  assert.equal(result.state.foodUsedDate, null);
});

test("같은 날짜에는 출석과 먹이 수령을 반복할 수 없다", () => {
  const first = claimDailyFood(null, TODAY);
  const second = claimDailyFood(first.state, TODAY);
  assert.equal(second.claimed, false);
  assert.deepEqual(second.state, first.state);
});

test("먹이 사용 시 XP가 정확히 한 번 증가하고 빠른 중복 호출도 무효다", () => {
  const claimed = claimDailyFood(null, TODAY).state;
  const first = useDailyFood(claimed, TODAY);
  const second = useDailyFood(first.state, TODAY);
  assert.equal(first.used, true);
  assert.equal(first.awardedXp, CHECK_IN_XP);
  assert.equal(first.state.attendanceXp, CHECK_IN_XP);
  assert.equal(second.used, false);
  assert.equal(second.awardedXp, 0);
  assert.equal(second.state.attendanceXp, CHECK_IN_XP);
});

test("날짜가 다음 날이면 다시 출석 가능하다", () => {
  const used = useDailyFood(claimDailyFood(null, TODAY).state, TODAY).state;
  assert.equal(checkInStatus(used, "2026-07-12"), "available");
});

test("전날 출석하면 스트릭 증가, 하루 이상 쉬면 1로 계산한다", () => {
  const day1 = claimDailyFood(null, "2026-07-10").state;
  const day2 = claimDailyFood(day1, "2026-07-11").state;
  const day4 = claimDailyFood(day2, "2026-07-13").state;
  assert.equal(day2.currentStreak, 2);
  assert.equal(day4.currentStreak, 1);
  assert.equal(day4.longestStreak, 2);
  assert.equal(daysBetween("2026-07-10", "2026-07-11"), 1);
});

test("최고 연속 출석 기록은 현재 기록이 낮아져도 유지된다", () => {
  const result = claimDailyFood({ lastCheckInDate: "2026-07-09", currentStreak: 2, longestStreak: 5 }, TODAY);
  assert.equal(result.state.currentStreak, 1);
  assert.equal(result.state.longestStreak, 5);
});

test("손상 데이터·알 수 없는 필드·음수 숫자를 안전하게 정규화한다", () => {
  assert.deepEqual(normalizeCheckInState(null), {
    lastCheckInDate: null, currentStreak: 0, longestStreak: 0,
    foodClaimedDate: null, foodUsedDate: null, attendanceXp: 0,
  });
  const state = normalizeCheckInState({
    lastCheckInDate: "not-a-date", currentStreak: -3, longestStreak: -9,
    attendanceXp: -10, unknown: "ignored",
  });
  assert.equal(state.lastCheckInDate, null);
  assert.equal(state.currentStreak, 0);
  assert.equal(state.longestStreak, 0);
  assert.equal(state.attendanceXp, 0);
  assert.equal("unknown" in state, false);
});

test("로컬 날짜 포맷은 컴퓨터 현재 날짜 없이 주입해 검증한다", () => {
  assert.equal(formatLocalDate(new Date(2026, 6, 11, 23, 30)), TODAY);
  assert.equal(formatLocalDate(new Date("invalid")), null);
});

test("기존 주문 XP 공식은 유지되고 출석 XP만 별도로 합산된다", () => {
  const orders = [{ price: 15000 }, { price: 22000 }];
  assert.equal(computeStats(orders).totalXp, 37000);
  const withCheckIn = computeStats(orders, CHECK_IN_XP);
  assert.equal(withCheckIn.orderXp, 37000);
  assert.equal(withCheckIn.attendanceXp, CHECK_IN_XP);
  assert.equal(withCheckIn.totalXp, 37000 + CHECK_IN_XP);
});

test("출석 XP로 레벨업하면 기존 결정론적 보상을 중복 없이 지급할 수 있다", () => {
  const before = computeStats([{ price: 99995 }], 0);
  const after = computeStats([{ price: 99995 }], CHECK_IN_XP);
  assert.equal(before.level, 1);
  assert.equal(after.level, 2);
  const earned = rewardsForLevelRange(before.level, after.level, TODAY);
  const twice = normalizeStoredRewards([...earned, ...earned]);
  assert.deepEqual(twice.map((reward) => reward.id), ["first-growth-badge"]);
});

test("전체 초기화 대상에 출석 저장 키가 포함된다", () => {
  assert.equal(DAILY_CHECK_IN_STORAGE_KEY, "pet_daily_checkin_v1");
  assert.ok(RESET_KEYS.includes(DAILY_CHECK_IN_STORAGE_KEY));
});
