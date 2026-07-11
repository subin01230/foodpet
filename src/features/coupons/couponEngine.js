/* ============================================================================
   레벨 달성 보상 — 비현금·비확률 컬렉션
   ----------------------------------------------------------------------------
   파일 경로는 기존 import 호환을 위해 유지한다. 보상은 레벨과 1:1로 고정되며
   추첨·가격·할인 값이 없다. 같은 레벨은 언제나 같은 보상을 반환한다.
============================================================================ */

export const LEVEL_REWARDS = [
  {
    id: "first-growth-badge",
    level: 2,
    type: "badge",
    name: "첫 성장 배지",
    condition: "레벨 2 달성",
    description: "포리의 첫 성장을 함께한 기록을 남기는 배지예요.",
    available: true,
    message: "포리가 새로운 성장 배지를 가져왔어요.",
  },
  {
    id: "emotion-taste-report",
    level: 3,
    type: "report",
    name: "감정·음식 취향 리포트",
    condition: "레벨 3 달성",
    description: "지금까지 쌓인 감정과 음식 취향을 돌아보는 리포트예요.",
    available: true,
    message: "감정 취향 리포트가 열렸어요.",
  },
  {
    id: "growth-memory-frame",
    level: 4,
    type: "room-item",
    name: "성장 추억 액자",
    condition: "레벨 4 달성",
    description: "포리의 방에 둘 수 있는 성장 기념 장식이에요.",
    available: true,
    message: "새로운 방 꾸미기 아이템을 사용할 수 있어요.",
  },
  {
    id: "season-pet-design",
    level: 5,
    type: "pet-design",
    name: "시즌 펫 디자인",
    condition: "레벨 5 달성",
    description: "컬렉션에서 사용할 수 있는 시즌 한정 펫 디자인이에요.",
    available: true,
    message: "새로운 시즌 펫 디자인이 열렸어요.",
  },
  {
    id: "growth-celebration-card",
    level: 7,
    type: "growth-card",
    name: "구름 라이더 성장 카드",
    condition: "레벨 7 달성",
    description: "포리와 함께한 성장 순간을 간직하는 기념 카드예요.",
    available: true,
    message: "새로운 펫 성장 기념 카드가 열렸어요.",
  },
];

export function rewardForLevel(level) {
  return LEVEL_REWARDS.find((reward) => reward.level === Number(level)) || null;
}

export function rewardsForLevelRange(previousLevel, currentLevel, acquiredAt) {
  const date = acquiredAt || new Date().toISOString().slice(0, 10);
  return LEVEL_REWARDS
    .filter((reward) => reward.level > previousLevel && reward.level <= currentLevel)
    .map((reward) => ({ ...reward, acquired: true, acquiredAt: date }));
}

// 새 스키마만 허용한다. 과거 금액/비율 쿠폰 데이터는 표시·변환하지 않고 무시한다.
export function normalizeStoredRewards(value) {
  if (!Array.isArray(value)) return [];
  const definitions = new Map(LEVEL_REWARDS.map((reward) => [reward.id, reward]));
  const seen = new Set();
  const normalized = [];
  for (const stored of value) {
    const definition = definitions.get(stored?.id);
    if (!definition || seen.has(definition.id)) continue;
    seen.add(definition.id);
    normalized.push({
      ...definition,
      acquired: true,
      acquiredAt: typeof stored.acquiredAt === "string" ? stored.acquiredAt : null,
    });
  }
  return normalized;
}
