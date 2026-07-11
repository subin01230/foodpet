import { useCallback, useEffect, useRef, useState } from "react";
import { checkInStatus, claimDailyFood, formatLocalDate, normalizeCheckInState, useDailyFood } from "./dailyCheckInEngine.js";

export const DAILY_CHECK_IN_STORAGE_KEY = "pet_daily_checkin_v1";

function loadState() {
  try { return normalizeCheckInState(JSON.parse(localStorage.getItem(DAILY_CHECK_IN_STORAGE_KEY) || "null")); }
  catch { return normalizeCheckInState(null); }
}

export function useDailyCheckIn() {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);
  const today = formatLocalDate();

  useEffect(() => {
    stateRef.current = state;
    try { localStorage.setItem(DAILY_CHECK_IN_STORAGE_KEY, JSON.stringify(state)); } catch { /* noop */ }
  }, [state]);

  const claimFood = useCallback(() => {
    const result = claimDailyFood(stateRef.current, formatLocalDate());
    if (result.claimed) {
      stateRef.current = result.state; // 같은 이벤트 루프의 빠른 중복 클릭도 즉시 차단
      setState(result.state);
    }
    return result;
  }, []);

  const feedPet = useCallback(() => {
    const result = useDailyFood(stateRef.current, formatLocalDate());
    if (result.used) {
      stateRef.current = result.state;
      setState(result.state);
    }
    return result;
  }, []);

  return { state, today, status: checkInStatus(state, today), claimFood, feedPet };
}
