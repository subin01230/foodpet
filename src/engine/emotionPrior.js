/* ============================================================================
   emotionPrior — 6감정 cold-start prior + §6 술어 가중 (출처 첨부). 순수·테스트 가능.
   ----------------------------------------------------------------------------
   "감정→메뉴 직접연결 금지, 감정→맛/온도/각성 매개→점수" 인과 사슬을 코드화.
   각 가점에 근거 문자열(why)을 달아 설명가능성(기준 §5) 보존.
   spicy 는 C등급([8])이라 비중을 낮게 둠. familiarity(불안 핵심)는 유저런타임(3단계) 미연동.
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
export function emotionAxisScore(food, emotionRaw) {
  const emo = normalizeEmotion(emotionRaw);
  if (!emo) return { score: 0, why: null };
  const s = deriveSensory(food);
  const m = deriveMetrics(food);
  const t = s.taste;
  let sc = 0;
  const r = [];
  const add = (cond, pts, reason) => { if (cond) { sc += pts; r.push(reason); } };

  if (emo === "분노") {
    add(s.temperature === "cold", 4, "시원함[6]");
    add(m.taste_arousal >= 0.4, 3, "자극·각성↑[2]");
    add(s.heaviness >= 3, 2, "든든한 양[1]");
    add(t.spicy >= 3, 1, "매콤(참고)");
  } else if (emo === "슬픔") {
    add(s.temperature === "warm", 4, "따뜻함[6]");
    add(m.comfort_score >= 0.5, 4, "위로감[4][6]");
    add(t.sweet >= 2, 2, "은은한 단맛");
  } else if (emo === "불안") {
    add(m.intensity_total <= 0.35, 4, "순하고 자극 낮음[5]");
    add(t.spicy <= 1, 3, "자극 적음");
    add(s.temperature !== "cold", 1, "익숙·편안");
  } else if (emo === "스트레스") {
    add(t.spicy >= 3, 3, "매운맛 해소(참고[8])");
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
