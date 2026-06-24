import { useState, useEffect, useCallback } from "react";
import { FEATURES } from "../../config.js";
import { pointsState, canBuy } from "./decorCatalog.js";

/* ============================================================================
   useRoomDecor (Track P / 룸 꾸미기) — 보유+배치 상태의 유일한 소유 + 포인트 도출
   ----------------------------------------------------------------------------
   - 입력: orderCount(읽기 전용, stats 에서) → 적립 포인트 도출.
   - 자체 상태: { owned:키[], positions:{키:{x,y}} } localStorage 영속(v2).
     · owned     = 구매한 데코
     · positions = 사용자가 꾹 눌러 옮긴 좌표(없으면 카탈로그 기본 pos 사용)
   - FEATURES.roomDecor=false 여도 훅은 호출되나(Rules of Hooks) enabled=false 로 무력.
============================================================================ */
const LS_KEY = "foodpet_roomDecor_v2";
const LS_KEY_V1 = "foodpet_roomDecor_v1"; // 구버전(보유 키 배열만) — 1회 마이그레이션

function load() {
  try {
    const v2 = JSON.parse(localStorage.getItem(LS_KEY));
    if (v2 && Array.isArray(v2.owned)) {
      return { owned: v2.owned, positions: v2.positions && typeof v2.positions === "object" ? v2.positions : {} };
    }
    const v1 = JSON.parse(localStorage.getItem(LS_KEY_V1));
    if (Array.isArray(v1)) return { owned: v1, positions: {} }; // v1 → v2
  } catch {
    /* 손상/미지원 — 빈 상태 */
  }
  return { owned: [], positions: {} };
}

export function useRoomDecor(orderCount = 0) {
  const [state, setState] = useState(load);
  const { owned, positions } = state;

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch {
      /* private mode 등 — 무시 */
    }
  }, [state]);

  const buy = useCallback(
    (key) => setState((s) => (canBuy(key, orderCount, s.owned) ? { ...s, owned: [...s.owned, key] } : s)),
    [orderCount]
  );
  const move = useCallback(
    (key, pos) => setState((s) => ({ ...s, positions: { ...s.positions, [key]: pos } })),
    []
  );
  const reset = useCallback(() => setState({ owned: [], positions: {} }), []);

  const { earned, spent, available } = pointsState(orderCount, owned);
  return { enabled: !!FEATURES.roomDecor, owned, positions, buy, move, reset, earned, spent, available };
}
