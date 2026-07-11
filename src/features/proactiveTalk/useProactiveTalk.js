import { useEffect, useRef } from "react";
import { FEATURES } from "../../config.js";
import { pickProactiveLine, nextDelay } from "./proactiveLines.js";

/* ============================================================================
   배달 대기 옵트인 세션에서만 최대 2회 동작하는 제한 발화
   ----------------------------------------------------------------------------
   입력: pet(usePetBrain 결과). pet.setBubble 로 말풍선 노출, 6초 후 자동 정리.
   바쁠 때(대화/룰렛/음성)는 방해 안 함. App 에서 1줄 호출 → 두 화면 모두에서 작동.
   FEATURES.proactiveTalk=false 면 스케줄 자체를 안 검(완전 무력).
============================================================================ */
export function useProactiveTalk(pet) {
  const petRef = useRef(pet);
  petRef.current = pet; // 항상 최신 pet 참조(effect 는 1회만 설치)

  const canSchedule = Boolean(FEATURES.proactiveTalk && pet?.delivery?.canChat && pet.delivery.state.proactiveMessageCount < 2);
  const orderId = pet?.delivery?.state?.activeOrderId;

  useEffect(() => {
    if (!canSchedule) return;
    let timer;
    const tick = () => {
      const p = petRef.current;
      const allowed = p?.delivery?.canChat && p.delivery.state.proactiveMessageCount < 2;
      const busy = !p || p.bubble || p.roulettePool || p.listening;
      if (allowed && !busy && p.delivery.recordProactive()) p.setBubble({ text: pickProactiveLine(p.context) });
    };
    timer = setTimeout(tick, nextDelay());
    return () => clearTimeout(timer);
  }, [canSchedule, orderId]);
}
