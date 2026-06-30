/* ============================================================================
   ablation — 추천 품질 오프라인 평가 하니스 (P1-3, 검토 A§3.5)
   ----------------------------------------------------------------------------
   목적: "컨텍스트를 통합한 추천이 단일 축보다 더 잘 맞는다"를 *숫자로* 보인다.
   방식: 손라벨 시나리오(날씨·시간·감정 + 기대 속성)마다 4개 모드
         (weather-only / time-only / emotion-only / full)로 추천 풀을 만들고,
         시드 RNG를 여러 번 돌려 Top-3 적중률을 비교한다.
   실행: node src/engine/__eval__/ablation.mjs
   주의: 거창한 Recall@K/NDCG는 실로그가 쌓인 뒤(P2). 지금은 ablation 한 장으로 충분.
============================================================================ */
import { buildRecommendedPool } from "../rouletteEngine.js";
import { computeStats } from "../petEngine.js";
import { MOCK_FOODS, MOCK_ORDERS } from "../../data/foods.js";

const stats = computeStats(MOCK_ORDERS);
const SEEDS = 40;   // 가중 랜덤이라 시드별 평균
const TOPK = 3;

// 결정적 시드 RNG (테스트와 동일한 Mulberry32)
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 손라벨 시나리오: 상황 → "이게 떠야 자연스럽다"는 기대 속성(expect)
const SCENARIOS = [
  // 날씨
  { label: "무더위(불쾌지수↑)", weather: { muggy: true, hot: true, loading: false }, expect: (f) => f.warm === false },
  { label: "한겨울 추위", weather: { cold: true, loading: false }, expect: (f) => f.warm === true },
  { label: "비 오는 점심", weather: { rainy: true, loading: false }, time: { meal: "lunch" }, expect: (f) => f.warm === true },
  { label: "더운 여름날", weather: { hot: true, loading: false }, expect: (f) => (f.weather || []).includes("hot") },
  // 시간
  { label: "야식(무거운 것 회피)", time: { meal: "late" }, expect: (f) => f.kcal <= 700 },
  { label: "아침(가벼운 것)", time: { meal: "breakfast" }, expect: (f) => (f.meals || []).includes("breakfast") },
  // 감정
  { label: "스트레스", emotion: "스트레스", expect: (f) => (f.mood || []).includes("스트레스") },
  { label: "슬픔(따뜻·위로)", emotion: "슬픔", expect: (f) => f.warm === true },
  { label: "행복(보상·풍성)", emotion: "행복", expect: (f) => f.kcal >= 450 },
  // 복합(full이 유리해야 함)
  { label: "비+슬픔", weather: { rainy: true, loading: false }, emotion: "슬픔", expect: (f) => f.warm === true },
  { label: "무더위+야식", weather: { muggy: true, hot: true, loading: false }, time: { meal: "late" }, expect: (f) => f.warm === false && f.kcal <= 700 },
  { label: "추위+아침", weather: { cold: true, loading: false }, time: { meal: "breakfast" }, expect: (f) => (f.meals || []).includes("breakfast") },
];

// 한 시나리오를 한 모드로 평가 → Top-3 적중률(0~1)
function hitRate(scn, mode) {
  let hits = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const opts = { rng: seeded(s * 131 + 7) };
    if (mode === "weather" || mode === "full") opts.context = { ...opts.context, weather: scn.weather };
    if (mode === "time" || mode === "full") opts.context = { ...opts.context, time: scn.time };
    if (mode === "emotion" || mode === "full") opts.emotion = scn.emotion;
    const top = buildRecommendedPool(MOCK_FOODS, stats, opts).slice(0, TOPK);
    if (top.some((f) => scn.expect(f))) hits++;
  }
  return hits / SEEDS;
}

const MODES = ["weather", "time", "emotion", "full"];
const pct = (x) => `${(x * 100).toFixed(0)}%`.padStart(5);

console.log(`\n추천 Ablation — Top-${TOPK} 적중률 (시드 ${SEEDS}회 평균, MOCK_FOODS ${MOCK_FOODS.length}개)\n`);
console.log(`${"시나리오".padEnd(22)} ${"weather".padStart(7)} ${"time".padStart(7)} ${"emotion".padStart(7)} ${"FULL".padStart(7)}`);
console.log("-".repeat(60));

const avg = { weather: 0, time: 0, emotion: 0, full: 0 };
for (const scn of SCENARIOS) {
  const row = {};
  for (const m of MODES) row[m] = hitRate(scn, m);
  for (const m of MODES) avg[m] += row[m];
  console.log(`${scn.label.padEnd(20)} ${pct(row.weather)} ${pct(row.time)} ${pct(row.emotion)} ${pct(row.full)}`);
}
console.log("-".repeat(60));
for (const m of MODES) avg[m] /= SCENARIOS.length;
console.log(`${"평균".padEnd(20)} ${pct(avg.weather)} ${pct(avg.time)} ${pct(avg.emotion)} ${pct(avg.full)}`);

const best單 = Math.max(avg.weather, avg.time, avg.emotion);
const verdict = avg.full >= best單
  ? `✅ 통합(FULL ${pct(avg.full).trim()})이 최고 단일축(${pct(best單).trim()}) 이상 — 컨텍스트 통합이 유효`
  : `⚠️ FULL(${pct(avg.full).trim()})이 단일축(${pct(best單).trim()})에 못 미침 — 가중치 점검 필요`;
console.log(`\n${verdict}\n`);
