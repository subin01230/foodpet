/* 일일 출석·먹이 순수 엔진. 데모는 브라우저 로컬 날짜를 사용한다.
   TODO(실서비스): 서버 기준 날짜와 사용자 ID로 중복 수령·사용을 검증해야 한다. */

export const CHECK_IN_XP = 10;
export const EMPTY_CHECK_IN_STATE = Object.freeze({
  lastCheckInDate: null,
  currentStreak: 0,
  longestStreak: 0,
  foodClaimedDate: null,
  foodUsedDate: null,
  attendanceXp: 0,
});

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function formatLocalDate(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function normalizeDateString(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day
    ? value
    : null;
}

export function daysBetween(from, to) {
  const a = normalizeDateString(from);
  const b = normalizeDateString(to);
  if (!a || !b) return null;
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

const nonNegativeInt = (value) => Number.isFinite(Number(value))
  ? Math.max(0, Math.floor(Number(value)))
  : 0;

export function normalizeCheckInState(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ...EMPTY_CHECK_IN_STATE };
  const currentStreak = nonNegativeInt(value.currentStreak);
  return {
    lastCheckInDate: normalizeDateString(value.lastCheckInDate),
    currentStreak,
    longestStreak: Math.max(currentStreak, nonNegativeInt(value.longestStreak)),
    foodClaimedDate: normalizeDateString(value.foodClaimedDate),
    foodUsedDate: normalizeDateString(value.foodUsedDate),
    attendanceXp: nonNegativeInt(value.attendanceXp),
  };
}

export function checkInStatus(state, today) {
  const normalized = normalizeCheckInState(state);
  const date = normalizeDateString(today);
  if (!date) return "unavailable";
  if (normalized.foodUsedDate === date) return "used";
  if (normalized.foodClaimedDate === date) return "claimed";
  return "available";
}

export function claimDailyFood(state, today) {
  const current = normalizeCheckInState(state);
  const date = normalizeDateString(today);
  if (!date || checkInStatus(current, date) !== "available") return { state: current, claimed: false };
  const gap = daysBetween(current.lastCheckInDate, date);
  const streak = gap === 1 ? current.currentStreak + 1 : 1;
  return {
    claimed: true,
    state: {
      ...current,
      lastCheckInDate: date,
      currentStreak: streak,
      longestStreak: Math.max(current.longestStreak, streak),
      foodClaimedDate: date,
    },
  };
}

export function useDailyFood(state, today) {
  const current = normalizeCheckInState(state);
  const date = normalizeDateString(today);
  if (!date || checkInStatus(current, date) !== "claimed") {
    return { state: current, used: false, awardedXp: 0 };
  }
  return {
    used: true,
    awardedXp: CHECK_IN_XP,
    state: {
      ...current,
      foodUsedDate: date,
      attendanceXp: current.attendanceXp + CHECK_IN_XP,
    },
  };
}
