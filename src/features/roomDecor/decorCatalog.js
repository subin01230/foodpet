/* ============================================================================
   decorCatalog (Track P / 룸 꾸미기) — 카탈로그 + 포인트 계산 (순수, 테스트 가능)
   ----------------------------------------------------------------------------
   포인트는 "주문 수"에서 파생(읽기 전용): earned = orderCount * POINTS_PER_ORDER.
   보유(구매)·배치 좌표는 feature 가 localStorage 로 들고, spent = 보유 비용 합.
   ⚠ 여기엔 "데이터"만 둔다. 보이는 모습(이모지/SVG/PNG)은 DecorSprite 가 단독 결정
      → 디자인 교체 시 DecorSprite 만 수정(데이터·드래그·상점·포인트 로직 불변).
============================================================================ */

export const POINTS_PER_ORDER = 10;

// pos = 무대(S.space) 기준 "중심" 좌표 %(top/left 앵커 + translate(-50%,-50%)).
//       사용자가 꾹 눌러 옮기면 positions[key] 가 이 기본값을 덮어쓴다.
// size = 기본 렌더 크기(px). emoji = 현재 아트 토큰(추후 DecorSprite 에서 자산으로 교체 가능).
export const DECOR_CATALOG = [
  { key: "balloon", emoji: "🎈", label: "풍선", cost: 15, size: 30, pos: { x: 28, y: 16 } },
  { key: "candle", emoji: "🕯️", label: "캔들", cost: 20, size: 26, pos: { x: 72, y: 60 } },
  { key: "cactus", emoji: "🌵", label: "선인장", cost: 20, size: 30, pos: { x: 62, y: 82 } },
  { key: "books", emoji: "📚", label: "책더미", cost: 25, size: 30, pos: { x: 40, y: 84 } },
  { key: "plant", emoji: "🪴", label: "화분", cost: 25, size: 34, pos: { x: 12, y: 82 } },
  { key: "lamp", emoji: "🏮", label: "등불", cost: 30, size: 30, pos: { x: 18, y: 56 } },
  { key: "frame", emoji: "🖼️", label: "액자", cost: 30, size: 30, pos: { x: 15, y: 24 } },
  { key: "chair", emoji: "🪑", label: "의자", cost: 30, size: 34, pos: { x: 30, y: 86 } },
  { key: "teddy", emoji: "🧸", label: "곰인형", cost: 40, size: 32, pos: { x: 88, y: 82 } },
  { key: "guitar", emoji: "🎸", label: "기타", cost: 45, size: 34, pos: { x: 84, y: 56 } },
  { key: "sofa", emoji: "🛋️", label: "소파", cost: 60, size: 44, pos: { x: 50, y: 88 } },
  { key: "tv", emoji: "📺", label: "TV", cost: 70, size: 40, pos: { x: 50, y: 26 } },
];

export function costOf(key) {
  const it = DECOR_CATALOG.find((d) => d.key === key);
  return it ? it.cost : 0;
}

// (orderCount, 보유키[]) → 포인트 상태. available 은 0 미만으로 안 떨어짐(주문 초기화 대비).
export function pointsState(orderCount = 0, ownedKeys = []) {
  const oc = typeof orderCount === "number" && orderCount > 0 ? orderCount : 0;
  const earned = oc * POINTS_PER_ORDER;
  const spent = (ownedKeys || []).reduce((s, k) => s + costOf(k), 0);
  const available = Math.max(0, earned - spent);
  return { earned, spent, available };
}

export function canBuy(key, orderCount = 0, ownedKeys = []) {
  const owned = ownedKeys || [];
  if (owned.includes(key)) return false;
  const cost = costOf(key);
  if (!cost) return false;
  return pointsState(orderCount, owned).available >= cost;
}
