/* ============================================================================
   badgeRules (Track P / P-3) — 칭호/뱃지 "획득 판정" (순수 함수, 엔진 상태 파생)
   ----------------------------------------------------------------------------
   결정론적·부수효과 없음. computeStats 결과(stats)만 읽어 획득 뱃지를 도출한다.
   모델/네트워크 무관 → 단위 테스트로 잠금(badgeRules.test.js).
============================================================================ */

// 각 뱃지: { key, icon, label, test(stats)->bool }. stats 결측 필드는 0/기본 처리.
export const BADGE_DEFS = [
  { key: "first_order", icon: "🍽️", label: "첫 만남", test: (s) => num(s.orderCount) >= 1 },
  { key: "regular", icon: "🔥", label: "단골", test: (s) => num(s.orderCount) >= 10 },
  { key: "gourmet", icon: "🍱", label: "미식가", test: (s) => num(s.orderCount) >= 30 },
  { key: "balanced", icon: "⚖️", label: "균형 마스터", test: (s) => num(s.avgBalance) >= 0.8 && num(s.orderCount) >= 5 },
  { key: "personality", icon: "🎨", label: "개성 발현", test: (s) => s.personality && s.personality !== "neutral" },
  { key: "grown", icon: "🌱", label: "무럭무럭", test: (s) => num(s.level, 1) >= 5 },
  { key: "healthy", icon: "💚", label: "건강 지킴이", test: (s) => num(s.orderCount) >= 5 && !(s.health?.flags?.length) },
];

function num(v, dflt = 0) {
  return typeof v === "number" && !Number.isNaN(v) ? v : dflt;
}

// stats → 획득한 뱃지 정의 배열. 어떤 입력에도 throw 하지 않음.
export function earnedBadges(stats = {}) {
  const s = stats || {};
  return BADGE_DEFS.filter((b) => {
    try {
      return Boolean(b.test(s));
    } catch {
      return false;
    }
  });
}
