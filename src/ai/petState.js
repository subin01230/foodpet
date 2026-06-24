/* ============================================================================
   petState — 펫 대사 모델 입력 직렬화 "정본" + 엔진측 출력 도출
   ----------------------------------------------------------------------------
   P0-2(train/serve skew) 해결: 학습 데이터 생성과 추론(localModelProvider)이
   **동일한 직렬화 형식**을 쓰도록 단일 함수로 고정한다. (PERSONA.md §8)

   설계 결정(2026-06-18 승인):
   - D2: 모델 출력은 reply 텍스트 1개. mood·wants_food 는 모델이 아니라 엔진이 도출.
   - D1: mood 는 type+trigger 로 결정해 아바타 4종(idle|talking|walking|sleeping)에 매핑.
============================================================================ */

// 입력 상태 → 모델이 보는 토큰라인 (유일 정본). 데이터 생성기도 이 형식을 미러링.
export function serializeState(input = {}) {
  const ctx = input.context || {};
  const mem = input.memory || {};
  const d = (v) => (v === undefined || v === null || v === "" ? "-" : v);
  return [
    `<상태> 단계:${d(input.stage)} 유형:${d(input.type)} 트리거:${d(input.trigger)} 감정:${d(input.emotion)} 끼니:${d(ctx.meal)} 날씨:${d(ctx.weather)} 영양:${d(input.nutrition_flag)} 함께:${d(mem.days_together)}일 마지막:${d(mem.last_food)} 공백:${d(mem.last_seen_gap_days)}일`,
    `이름:{이름} 음식:${d(input.food_slot)}`,
    `<펫>`,
  ].join("\n");
}

// 모델 출력(reply)에 음식 권유가 들어갔는지 → 엔진이 슬롯 치환 여부 결정
export function wantsFood(reply) {
  return typeof reply === "string" && reply.includes("{음식}");
}

// type+trigger → 아바타 mood (idle|talking|walking|sleeping). PetAvatar 가 렌더하는 4종.
export function deriveMood(type, trigger) {
  if (type === "carbs") return "sleeping";                              // 나른·응석
  if (["celebrate", "reengage", "post_meal"].includes(trigger)) return "walking"; // 들뜸/반가움
  return "talking";                                                    // 기본(말하는 중)
}
