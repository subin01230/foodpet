import { useEffect, useRef } from "react";
import { FEATURES } from "../../config.js";
import { mealGreeting } from "./mealWindows.js";

/* ============================================================================
   useMealGreeting (Track P / 식사 인사) — 앱 진입 시 끼니 시간대면 1회 인사
   ----------------------------------------------------------------------------
   입력: pet(usePetBrain). 마운트 직후(초기 렌더 안정 후) 현재 시각을 보고
   설정 끼니 시간대면 pet.setBubble 로 인사. 말풍선 자동 정리는 usePetBrain 중앙 처리.
   App 에서 1줄 호출. FEATURES.mealGreeting=false → 아무것도 안 함.
============================================================================ */
export function useMealGreeting(pet) {
  const petRef = useRef(pet);
  petRef.current = pet;

  useEffect(() => {
    if (!FEATURES.mealGreeting) return;
    const t = setTimeout(() => {
      const p = petRef.current;
      if (!p || p.listening || p.roulettePool) return; // 음성/룰렛 중이면 방해 안 함
      const line = mealGreeting();
      if (line) p.setBubble({ text: line });
    }, 900); // 초기 렌더·성장 말풍선 이후 진입 인사가 보이도록 약간 지연
    return () => clearTimeout(t);
  }, []);
}
