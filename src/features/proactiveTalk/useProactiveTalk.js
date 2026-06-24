import { useEffect, useRef } from "react";
import { FEATURES } from "../../config.js";
import { pickProactiveLine, nextDelay } from "./proactiveLines.js";

/* ============================================================================
   useProactiveTalk (Track P / 능동 발화) — 1~5분 랜덤으로 펫이 먼저 말 걸기
   ----------------------------------------------------------------------------
   입력: pet(usePetBrain 결과). pet.setBubble 로 말풍선 노출, 6초 후 자동 정리.
   바쁠 때(대화/룰렛/음성)는 방해 안 함. App 에서 1줄 호출 → 두 화면 모두에서 작동.
   FEATURES.proactiveTalk=false 면 스케줄 자체를 안 검(완전 무력).
============================================================================ */
export function useProactiveTalk(pet) {
  const petRef = useRef(pet);
  petRef.current = pet; // 항상 최신 pet 참조(effect 는 1회만 설치)

  useEffect(() => {
    if (!FEATURES.proactiveTalk) return;
    let timer;
    const tick = () => {
      const p = petRef.current;
      const busy = !p || p.bubble || p.roulettePool || p.listening;
      if (!busy) p.setBubble({ text: pickProactiveLine(p.context) }); // 자동 사라짐은 usePetBrain 중앙 처리
      timer = setTimeout(tick, nextDelay());
    };
    timer = setTimeout(tick, nextDelay());
    return () => clearTimeout(timer);
  }, []);
}
