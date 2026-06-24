import { useState, useEffect, useRef, useMemo } from "react";
import { computeStats, normalizeNutrition, analyzeDeficiency, isUnsafe } from "../engine/petEngine.js";
import { dataSource } from "../data/dataSource.js";
import { ALLERGENS } from "../data/foods.js";
import { getAIProvider } from "../ai/index.js";
import { useAutoContext } from "./useAutoContext.js";
import { FEATURES } from "../config.js";
import { DEF_KO } from "../components/styles.js";

const ALLERGY_KEY = "pet_allergies";
const loadAllergies = () => {
  try { return JSON.parse(localStorage.getItem(ALLERGY_KEY) || "[]"); } catch { return []; }
};

const SR =
  typeof window !== "undefined" &&
  (window.SpeechRecognition || window.webkitSpeechRecognition);
export const voiceOn = FEATURES.voice && Boolean(SR);

/* ============================================================================
   usePetBrain — 펫의 "두뇌"(상태/성장/대화) 한 곳에 모은 훅
   ----------------------------------------------------------------------------
   화면 레이아웃과 무관하게 동작합니다. 그래서 같은 펫을
   ① 대시보드 화면(PetSpace)  ② 요기요 오버레이(YogiyoDemo)  양쪽에서 재사용.
   레이아웃 컴포넌트는 이 훅이 주는 상태/핸들러를 화면에 배치만 하면 됩니다.
============================================================================ */
export function usePetBrain() {
  const [foods, setFoods] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const ai = useMemo(() => getAIProvider(), []);

  // 자동 컨텍스트: 시간·날씨 (사용자는 기분만 입력)
  const context = useAutoContext();

  // 알레르기 안전 가드레일 (로컬 저장, 개인화)
  const [allergies, setAllergies] = useState(loadAllergies);
  useEffect(() => {
    try { localStorage.setItem(ALLERGY_KEY, JSON.stringify(allergies)); } catch { /* noop */ }
  }, [allergies]);
  const toggleAllergy = (key) =>
    setAllergies((a) => (a.includes(key) ? a.filter((x) => x !== key) : [...a, key]));

  // 데이터 로드 (mock 또는 Supabase — dataSource 가 추상화)
  useEffect(() => {
    let alive = true;
    Promise.all([dataSource.getFoods(), dataSource.getOrders()]).then(([f, o]) => {
      if (!alive) return;
      setFoods(f);
      setOrders(o);
      setLoaded(true);
    });
    return () => { alive = false; };
  }, []);

  const stats = computeStats(orders);

  // 진화/레벨업 감지 → 플래시 + 말풍선 (growthFx 기능)
  const prevLevel = useRef(stats.level);
  const prevStage = useRef(stats.stage.key);
  const syncedOnce = useRef(false); // 초기 데이터 로드 동기화 여부
  const [flash, setFlash] = useState(null);
  const [bubble, setBubble] = useState(null);
  const [listening, setListening] = useState(false);
  const [roulettePool, setRoulettePool] = useState(null);
  const [mood, setMood] = useState(null); // 감정 1탭 입력(DE-2) — 추천 감정 축
  const recogRef = useRef(null);

  // 감정 이모지 탭 → 기분 저장 + 즉시 공감(다음 추천/룰렛이 이 감정을 반영)
  const selectMood = (emotion, reply) => {
    setMood(emotion);
    if (reply) setBubble({ text: reply });
  };

  useEffect(() => {
    if (!loaded || !FEATURES.growthFx) return;
    // 앱 진입 직후(빈 주문 → 로드) 엔 기준선만 맞추고 연출 생략 — 진짜 성장만 축하.
    // (매 진입마다 "진화했어" 가 뜨던 아티팩트 제거 + 진입 인사가 가려지지 않게)
    if (!syncedOnce.current) {
      prevLevel.current = stats.level;
      prevStage.current = stats.stage.key;
      syncedOnce.current = true;
      return;
    }
    if (stats.stage.key !== prevStage.current) {
      setFlash("evolve");
      setBubble({ text: `${stats.stage.label}(으)로 진화했어! 🎉` });
    } else if (stats.level !== prevLevel.current) {
      setFlash("level");
      setBubble({ text: `레벨 ${stats.level} 달성! 잘 챙겨먹고 있어 😊` });
    }
    prevLevel.current = stats.level;
    prevStage.current = stats.stage.key;
  }, [stats.level, stats.stage.key, loaded]);

  // 말풍선 자동 사라짐(중앙 처리) — 출처(탭·대화·idle·성장·능동발화·데코)와 무관하게
  // 일정 시간 후 비운다. 음성 인식 중엔 유지. 새 말풍선이 뜨면 타이머도 새로 시작.
  useEffect(() => {
    if (!bubble || listening) return;
    const t = setTimeout(() => setBubble(null), 5000);
    return () => clearTimeout(t);
  }, [bubble, listening]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(t);
  }, [flash]);

  /* ---- 탭 → 말풍선 토글 ---- */
  const handleTap = () => setBubble((b) => (b ? null : { text: idleLine(stats, { context, allergies }) }));

  /* ---- 발화 처리: AI provider 에게 위임 (규칙/로컬모델 무관) ----
     사용자는 기분(text)만 주고, 시간·날씨·알레르기는 자동으로 함께 전달 */
  const handleUtterance = async (text) => {
    setListening(false);
    const res = await ai.respond({ text, stats, foods, context, allergies, mood });
    if (res.intent === "roulette" && FEATURES.roulette) {
      // 룰렛이 뜨면 메인 펫 말풍선은 비우고, 모달 안 펫이 공감 멘트(intro)를 이어받음
      setBubble(null);
      setRoulettePool({ pool: res.pool, intro: res.reply });
    } else if (res.intent === "roulette") {
      const names = (res.pool || []).slice(0, 3).map((f) => f.name).join(" · ");
      setBubble({ text: names ? `이건 어때? ${names}` : res.reply });
    } else {
      setBubble({ text: res.reply });
      if (res.suggestion) {
        setTimeout(() => setBubble({ text: `${res.reply}\n\n예를 들면 «${res.suggestion.name}» 어때?` }), 1500);
      }
    }
  };

  /* ---- 음성 인식 (voice 기능) ---- */
  const startVoice = () => {
    if (!voiceOn) {
      setBubble({ text: "지금은 음성 대신 아래에 입력해줘!" });
      return;
    }
    const recog = new SR();
    recog.lang = "ko-KR";
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    recogRef.current = recog;
    setListening(true);
    setBubble({ text: "듣고 있어… 말해줘 🎙️" });
    recog.onresult = (ev) => handleUtterance(ev.results[0][0].transcript);
    recog.onerror = () => { setListening(false); setBubble({ text: "잘 안 들렸어. 다시 한 번?" }); };
    recog.onend = () => setListening(false);
    recog.start();
  };

  /* ---- 데모용: 새 주문 시뮬레이션 (실제론 결제 완료 시 호출) ----
     food 인자가 있으면 그 음식(룰렛 선택)을, 없으면 랜덤으로 주문에 추가 */
  const simulateOrder = (food) => {
    if (!foods.length) return;
    // 랜덤 주문도 안전 가드레일 적용 — 알레르기 위험 음식은 자동 제외
    const safePool = foods.filter((x) => !isUnsafe(x, allergies));
    const pickFrom = safePool.length ? safePool : foods;
    const f = food && food.name ? food : pickFrom[Math.floor(Math.random() * pickFrom.length)];
    const n = normalizeNutrition(f);
    setOrders((prev) => [...prev, {
      id: "o" + Date.now(), date: "2026-06-17", name: f.name,
      carbs: n.carbs, protein: n.protein, fat: n.fat, kcal: n.kcal,
      sodium: n.sodium, sugar: n.sugar, fiber: n.fiber,
    }]);
  };

  const resetOrders = () => dataSource.getOrders().then(setOrders);

  return {
    foods, orders, loaded, stats, flash,
    bubble, setBubble, listening, roulettePool, setRoulettePool,
    handleTap, handleUtterance, startVoice, simulateOrder, resetOrders,
    context, allergies, toggleAllergy, ALLERGENS,
    mood, selectMood,
  };
}

// 펫이 자동 파악한 시간·날씨·알레르기를 녹여 한마디 (사용자 입력 없이)
export function idleLine(stats, { context, allergies } = {}) {
  const lines = [
    `${stats.stage.label}이 된 기분 최고야!`,
    "오늘은 뭐 먹을지 같이 정할까?",
    DEF_KO[analyzeDeficiency(stats.totals)] === "단백질" ? "요즘 단백질이 좀 부족했어. 채워주자!" : "균형 잘 잡고 있어, 잘하고 있어!",
    voiceOn ? "음성 버튼 누르고 기분을 말해줘. 딱 맞는 거 골라줄게!" : "아래에 기분을 입력해줘. 딱 맞는 거 골라줄게!",
  ];
  const w = context?.weather;
  const t = context?.time;
  if (w && !w.loading) {
    if (w.rainy) lines.push(`${t?.label || "오늘"}엔 비가 오네 ${w.emoji}. 따뜻한 국물 어때?`);
    else if (w.cold) lines.push(`쌀쌀한 ${t?.label || "날"}이야 ${w.emoji}. 뜨끈한 걸로 챙기자!`);
    else if (w.hot) lines.push(`더운 날이네 ${w.emoji}. 시원한 메뉴로 골라줄게!`);
    else lines.push(`${t?.label || "지금"} 날씨 ${w.label} ${w.emoji}. 기분만 말해주면 내가 다 맞춰줄게!`);
  }
  if (allergies?.length) {
    const labels = allergies.map((k) => ALLERGENS[k]).filter(Boolean).join("·");
    lines.push(`${labels} 알레르기는 내가 지켜보고 있어. 위험한 메뉴는 다 걸러줄게! 🛡️`);
  }
  return lines[Math.floor(Math.random() * lines.length)];
}
