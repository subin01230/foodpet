/* ============================================================================
   emotionPrior — 6감정 cold-start prior + §6 술어 가중 (출처 첨부). 순수·테스트 가능.
   ----------------------------------------------------------------------------
   "감정→메뉴 직접연결 금지, 감정→맛/온도/각성 매개→점수" 인과 사슬을 코드화.
   각 가점에 근거 문자열(why)을 달아 설명가능성(기준 §5) 보존.
   spicy 는 C등급([8])이라 비중을 낮게 둠. familiarity(불안 핵심)는 ctx.familiarity 로 연동(이력 없으면 보류).
   [1]은 "분노→접근동기↑·섭취 *양*↑"(정서적 섭식자 한정, 슬픔은 무효)이라 heaviness 를
   '양'의 프록시로만 사용한다(칼로리 선호 아님). 모두에게 같은 cold-start prior이며 개인편차는 학습 보정.
============================================================================ */
import { deriveSensory, deriveMetrics } from "./foodFeatures.js";

export const EMOTIONS = ["분노", "슬픔", "불안", "스트레스", "행복", "평온"];

// 기존 입력 어휘 → 6감정 정규화
const MAP = {
  우울: "슬픔", 슬픔: "슬픔", 슬프: "슬픔", 외로움: "슬픔", 피곤: "슬픔",
  화남: "분노", 분노: "분노", 화나: "분노",
  짜증: "스트레스", 스트레스: "스트레스",
  불안: "불안", 걱정: "불안",
  기쁨: "행복", 행복: "행복", 신남: "행복",
  심심: "평온", 평온: "평온", 편안: "평온",
};
export function normalizeEmotion(e) {
  if (!e) return null;
  return MAP[e] || (EMOTIONS.includes(e) ? e : null);
}

// 감정 × 음식 → { score(0~), why } — 가중합용 점수 + 근거
// ctx.familiarity: 0~1 유저-메뉴 익숙도(있을 때만 불안 가점에 반영, 없으면 보류)
export function emotionAxisScore(food, emotionRaw, ctx = {}) {
  const emo = normalizeEmotion(emotionRaw);
  if (!emo) return { score: 0, why: null };
  const s = deriveSensory(food);
  const m = deriveMetrics(food);
  const t = s.taste;
  const fam = ctx.familiarity;
  let sc = 0;
  const r = [];
  const add = (cond, pts, reason) => { if (cond) { sc += pts; r.push(reason); } };

  if (emo === "분노") {
    add(s.temperature === "cold", 4, "시원함[6]");
    add(m.taste_arousal >= 0.4, 3, "자극·각성↑[2]");
    // [1]: 분노 시 접근동기↑·섭취 양↑(heaviness 를 '양'의 프록시로 사용, 칼로리 선호 아님)
    add(s.heaviness >= 3, 2, "푸짐한 양·접근↑[1]");
    add(t.spicy >= 3, 1, "매콤(참고)");
  } else if (emo === "슬픔") {
    add(s.temperature === "warm", 4, "따뜻함[6]");
    add(m.comfort_score >= 0.5, 4, "위로감[4][6]");
    add(t.sweet >= 2, 2, "은은한 단맛");
  } else if (emo === "불안") {
    // 익숙함 = 불안 1순위 신호[5][7](유저 재주문 이력). 이력 없으면(cold-start) 가점 보류.
    if (typeof fam === "number") add(fam >= 0.5, 4, "익숙함[5][7]");
    add(t.bitter <= 1, 3, "쓴맛 회피[5]"); // [5]: 불안 시 쓴맛 지각↑ → 쓴맛 낮은 메뉴
    add(m.intensity_total <= 0.35, 3, "순하고 자극 낮음[7]");
    add(t.spicy <= 1, 2, "자극 적음");
    add(s.temperature !== "cold", 1, "편안");
  } else if (emo === "스트레스") {
    // [8] 은 "매운맛 선호↔스트레스 취약성" 상관(인과 아님) → 단정 금지, 약한 휴리스틱으로만.
    add(t.spicy >= 3, 3, "매콤 선호(휴리스틱·참고)");
    add(m.reward_score >= 0.5, 3, "보상형[4][9]");
    add(s.caffeine, 2, "카페인·휴식[3]");
  } else if (emo === "행복") {
    add(m.reward_score >= 0.4, 4, "보상·풍부[4][9]");
    add(t.sweet >= 3, 2, "단맛");
    add(t.umami >= 3, 2, "감칠맛");
  } else if (emo === "평온") {
    add(m.intensity_total >= 0.2 && m.intensity_total <= 0.5, 3, "은은한 강도[2]");
    add(Math.abs(m.taste_valence) <= 0.3, 2, "균형 잡힌 맛");
    add(s.heaviness <= 3, 2, "담백·가벼움");
  }
  return { score: sc, why: r.length ? `${emo}: ${r.join(" · ")}` : null };
}
