/* ============================================================================
   petEngine — 영양 누적 → 성장 → 진화 로직 (순수 함수, 테스트 가능)
   ----------------------------------------------------------------------------
   PetSystem 프로토타입의 ENGINE 섹션을 분리한 모듈.
   영양 항목을 기존 탄·단·지(macro) 3종에서 나트륨·당류·식이섬유까지 확장해
   "식습관 판정"을 정교화했습니다. (결정사항 #2)

   영양 데이터 스키마(한 끼 또는 누적):
     { carbs, protein, fat, kcal, sodium, sugar, fiber }
       carbs/protein/fat/fiber/sugar : g
       sodium : mg
       kcal   : kcal
============================================================================ */

// 권장 매크로 비율(대략) — 균형 점수 계산용
export const TARGET_RATIO = { carbs: 0.5, protein: 0.25, fat: 0.25 };

// 한 끼(주문 1건) 기준 미세영양 권장/주의 임계치 — 식습관 판정용
export const MICRO_TARGET = {
  sodium: { good: 800, high: 1000, unit: "mg" }, // 과다 주의
  sugar: { good: 15, high: 25, unit: "g" }, // 과다 주의
  fiber: { good: 7, low: 5, unit: "g" }, // 부족 주의
};

const ZERO = { carbs: 0, protein: 0, fat: 0, kcal: 0, sodium: 0, sugar: 0, fiber: 0 };

// 누락된 영양 필드를 0으로 채워 안전하게 다룸
export function normalizeNutrition(n = {}) {
  return { ...ZERO, ...n };
}

export function macroRatios(n) {
  const total = n.carbs * 4 + n.protein * 4 + n.fat * 9; // kcal 환산
  if (total <= 0) return { carbs: 0, protein: 0, fat: 0 };
  return {
    carbs: (n.carbs * 4) / total,
    protein: (n.protein * 4) / total,
    fat: (n.fat * 9) / total,
  };
}

// 0~1, 1에 가까울수록 균형 잡힌 한 끼 (매크로 기준)
export function balanceScore(n) {
  const r = macroRatios(n);
  const diff =
    Math.abs(r.carbs - TARGET_RATIO.carbs) +
    Math.abs(r.protein - TARGET_RATIO.protein) +
    Math.abs(r.fat - TARGET_RATIO.fat);
  return Math.max(0, 1 - diff); // diff 0 → 1점
}

// 경험치 = 주문 금액(원). "무엇을 먹었나(영양)"가 아니라 "얼마를 썼나(결제액)"가
// 성장 동력이다. 식약처 영양값은 추천·대시보드·건강 플래그에 계속 쓰이고, 성장 XP만
// 결제액 기반으로 전환했다. (price 없는 레거시 주문은 0 처리 → 안전)
export function xpForOrder(o) {
  return Math.max(0, Math.round(o?.price ?? 0));
}

// 레벨업에 필요한 누적 주문 금액(원). 레벨마다 10만원 '정액'이고,
// 초과분은 levelFromXp 가 다음 레벨 경험치로 이월한다.
export const XP_PER_LEVEL = 100000;

// 레벨 n → (n-1)에서 n 으로 갈 때 필요한 XP(원). 정액제이므로 인자는 하위호환용.
export function xpPerLevel() {
  return XP_PER_LEVEL;
}

export function levelFromXp(totalXp) {
  let level = 1;
  let acc = 0;
  // 안전장치: 비정상 입력에도 무한루프가 되지 않도록 상한을 둠
  while (level < 999) {
    const need = xpPerLevel(level + 1);
    if (totalXp >= acc + need) {
      acc += need;
      level += 1;
    } else {
      return { level, xpIntoLevel: totalXp - acc, xpForNext: need };
    }
  }
  return { level, xpIntoLevel: 0, xpForNext: xpPerLevel(level + 1) };
}

export const STAGES = [
  { key: "egg", label: "알", minLevel: 1, size: 64 },
  { key: "smallCloud", label: "작은구름", minLevel: 2, size: 76 },
  { key: "mediumCloud", label: "중간구름", minLevel: 4, size: 88 },
  { key: "largeCloud", label: "큰구름", minLevel: 6, size: 100 },
  { key: "bagCloud", label: "배달가방 구름", minLevel: 8, size: 108 },
  { key: "helmetCloud", label: "헬멧 구름", minLevel: 10, size: 116 },
  { key: "riderCloud", label: "라이더 구름", minLevel: 11, size: 124 },
];

export function stageFromLevel(level) {
  let s = STAGES[0];
  for (const st of STAGES) if (level >= st.minLevel) s = st;
  return s;
}

// 성격 유형(식습관 색)은 '어린이' 단계부터 발현 — 1·2단계(알·아기)는 유형 중립.
// 외형/말투 모두 이 게이트를 따른다.
export const TYPE_REVEAL_STAGE = "mediumCloud";
export function isTypeRevealed(stageKey) {
  const cur = STAGES.findIndex((s) => s.key === stageKey);
  const min = STAGES.findIndex((s) => s.key === TYPE_REVEAL_STAGE);
  return cur >= min;
}

// 누적 식습관의 우세 매크로 → 캐릭터 색/성격에 반영
export function dominantMacro(totals) {
  const r = macroRatios(totals);
  const over = {
    carbs: r.carbs - TARGET_RATIO.carbs,
    protein: r.protein - TARGET_RATIO.protein,
    fat: r.fat - TARGET_RATIO.fat,
  };
  const maxKey = Object.keys(over).reduce((a, b) => (over[a] > over[b] ? a : b));
  if (over[maxKey] < 0.08) return "balanced";
  return maxKey; // 'carbs' | 'protein' | 'fat'
}

// 부족 매크로 판정 (룰렛 추천 풀 구성용)
export function analyzeDeficiency(totals) {
  const r = macroRatios(totals);
  if (r.protein < 0.2) return "protein";
  if (r.carbs < 0.4) return "carbs";
  if (r.fat < 0.18) return "fat";
  return "balanced";
}

/* ----------------------------------------------------------------------------
   확장 영양 분석 (#2) — 나트륨·당류·식이섬유 기반 식습관 플래그
---------------------------------------------------------------------------- */

// 주문 1건 평균을 한 끼 임계치와 비교해 건강 플래그를 산출
export function analyzeHealth(orders) {
  const count = orders.length || 1;
  const totals = sumNutrition(orders);
  const avg = {
    sodium: totals.sodium / count,
    sugar: totals.sugar / count,
    fiber: totals.fiber / count,
  };

  const flags = [];
  if (avg.sodium > MICRO_TARGET.sodium.high)
    flags.push({ key: "sodium", level: "high", label: "나트륨 과다", value: avg.sodium });
  if (avg.sugar > MICRO_TARGET.sugar.high)
    flags.push({ key: "sugar", level: "high", label: "당류 과다", value: avg.sugar });
  if (avg.fiber < MICRO_TARGET.fiber.low)
    flags.push({ key: "fiber", level: "low", label: "식이섬유 부족", value: avg.fiber });

  return { avg, flags };
}

export function sumNutrition(orders) {
  return orders.reduce((a, o) => {
    const n = normalizeNutrition(o);
    return {
      carbs: a.carbs + n.carbs,
      protein: a.protein + n.protein,
      fat: a.fat + n.fat,
      kcal: a.kcal + n.kcal,
      sodium: a.sodium + n.sodium,
      sugar: a.sugar + n.sugar,
      fiber: a.fiber + n.fiber,
    };
  }, { ...ZERO });
}

/* ----------------------------------------------------------------------------
   알레르기 안전 가드레일 (개인화) — 순수 함수
---------------------------------------------------------------------------- */

// 음식이 사용자의 알레르기 목록 중 어떤 항목에 걸리는지 (걸리는 키 배열 반환)
export function foodAllergenHits(food, allergies) {
  if (!food?.allergens?.length || !allergies?.length) return [];
  return food.allergens.filter((a) => allergies.includes(a));
}

// 위험 여부 (하나라도 걸리면 위험)
export function isUnsafe(food, allergies) {
  return foodAllergenHits(food, allergies).length > 0;
}

/* ----------------------------------------------------------------------------
   메인 집계 — 주문 목록 → 캐릭터/대시보드 상태
---------------------------------------------------------------------------- */
// 메뉴명별 누적 주문 횟수 (유저런타임 familiarity 의 원천, 순수 함수)
export function reorderCounts(orders = []) {
  const m = {};
  for (const o of orders) { if (o?.name) m[o.name] = (m[o.name] || 0) + 1; }
  return m;
}

export function computeStats(orders, attendanceXp = 0, feedbackXp = 0) {
  const totals = sumNutrition(orders);
  const orderXp = orders.reduce((a, o) => a + xpForOrder(o), 0);
  const safeAttendanceXp = Number.isFinite(Number(attendanceXp)) ? Math.max(0, Math.floor(Number(attendanceXp))) : 0;
  const safeFeedbackXp = Number.isFinite(Number(feedbackXp)) ? Math.max(0, Math.floor(Number(feedbackXp))) : 0;
  const totalXp = orderXp + safeAttendanceXp + safeFeedbackXp;
  const lv = levelFromXp(totalXp);
  const health = analyzeHealth(orders);
  const stage = stageFromLevel(lv.level);
  const macro = dominantMacro(totals);
  return {
    totals,
    orderCount: orders.length,
    reorderByName: reorderCounts(orders), // 메뉴명→누적주문수 (familiarity 산출 입력)
    orderXp,
    attendanceXp: safeAttendanceXp,
    feedbackXp: safeFeedbackXp,
    totalXp,
    ...lv,
    stage,
    macro, // 누적 식습관 우세(분석용, 단계 무관)
    personality: isTypeRevealed(stage.key) ? macro : "neutral", // 성격 유형 — 3단계부터 발현, 그 전엔 중립
    avgBalance: orders.length
      ? orders.reduce((a, o) => a + balanceScore(normalizeNutrition(o)), 0) / orders.length
      : 0,
    health, // { avg:{sodium,sugar,fiber}, flags:[...] }
  };
}
