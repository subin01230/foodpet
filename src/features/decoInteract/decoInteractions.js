/* ============================================================================
   decoInteractions (Track P / 데코 상호작용) — 하드코딩 상호작용 + 근접 판정 (순수)
   ----------------------------------------------------------------------------
   "상호작용은 하드코딩, 데코는 모듈식" 원칙:
   - 데코 자체는 decorCatalog 가 모듈식으로 관리(추가/삭제 자유).
   - 펫이 가까이 갔을 때 할 멘트는 여기 deco key 별로 하드코딩한다.
   - 카탈로그에 데코를 추가했는데 여기 항목이 없으면 → 그 데코는 상호작용 없음(무해).
   - 데코를 삭제하면 → 여기 남은 항목은 그냥 안 쓰임(무해).
============================================================================ */
export const DECO_INTERACTIONS = {
  sofa: ["소파 폭신폭신~ 잠깐 누울래! 😴", "여기 앉으면 편안해~"],
  teddy: ["곰돌이랑 인사했어! 🧸", "얘 안으면 포근해~"],
  plant: ["화분에 물 줬어! 🌱", "쑥쑥 자라라~"],
  cactus: ["앗, 선인장 따가워! 🌵", "가시 조심조심…"],
  tv: ["뭐 재밌는 거 하나? 📺", "이거 같이 볼래?"],
  guitar: ["뚱땅뚱땅~ 🎸", "노래 불러줄까?"],
  books: ["오늘은 무슨 책 읽지? 📚", "책 냄새 좋아~"],
  balloon: ["풍선 둥실둥실~ 🎈", "안 터지게 조심!"],
  candle: ["촛불 따뜻해 🕯️", "후~ 불어볼까?"],
  lamp: ["불 켜니까 아늑하다 🏮"],
  frame: ["이 그림 멋지지? 🖼️"],
  chair: ["여기 앉아볼까? 🪑"],
};

// deco key → 멘트 후보 배열(없으면 null)
export function interactionFor(key) {
  const lines = DECO_INTERACTIONS[key];
  return lines && lines.length ? lines : null;
}

// 펫 위치(%)에서 threshold 안의 가장 가까운 데코 key. placed = [{key,x,y}]
export function nearestDecoKey(petPos, placed = [], threshold = 14) {
  if (!petPos || !placed.length) return null;
  let best = null;
  let bestD = Infinity;
  for (const d of placed) {
    const dist = Math.hypot(d.x - petPos.x, d.y - petPos.y);
    if (dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  return best && bestD <= threshold ? best.key : null;
}
