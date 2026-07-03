import { useState, useEffect, useCallback } from "react";
import { healthGate } from "./healthMetrics.js";

/* ============================================================================
   useUserProfile (Track P / 내 건강 기준) — 사용자 프로필 상태(영속) + 런타임 on/off
   ----------------------------------------------------------------------------
   enabled: 사용자가 직접 켜는 런타임 스위치(기본 off — 원할 때만 사용).
   gender/age/height: 입력값. 모두 localStorage 영속.
============================================================================ */
const KEY = "foodpet_userProfile_v1";
const DEFAULTS = { enabled: false, gender: "male", age: 25, height: 170, weight: 65 };

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    return v && typeof v === "object" ? { ...DEFAULTS, ...v } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export function useUserProfile() {
  const [p, setP] = useState(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      /* private mode 등 무시 */
    }
  }, [p]);
  const set = useCallback((patch) => setP((s) => ({ ...s, ...patch })), []);
  // gate(P1-2): 비정상·극단 입력이면 active=false — 건강 수치 계산·표시·추천 반영을
  // 여기서 일괄 차단한다. 프로필을 소비하는 쪽은 gate.active 를 반드시 확인할 것.
  return { ...p, set, gate: healthGate(p) };
}
