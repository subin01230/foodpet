import { useState, useEffect, useRef, useMemo } from "react";
import { computeStats, normalizeNutrition, analyzeDeficiency } from "../engine/petEngine.js";
import { dataSource } from "../data/dataSource.js";
import { getAIProvider } from "../ai/index.js";
import { FEATURES } from "../config.js";
import { DEF_KO } from "../components/styles.js";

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
  const [flash, setFlash] = useState(null);
  const [bubble, setBubble] = useState(null);
  const [listening, setListening] = useState(false);
  const [roulettePool, setRoulettePool] = useState(null);
  const recogRef = useRef(null);

  useEffect(() => {
    if (!loaded || !FEATURES.growthFx) return;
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

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(t);
  }, [flash]);

  /* ---- 탭 → 말풍선 토글 ---- */
  const handleTap = () => setBubble((b) => (b ? null : { text: idleLine(stats) }));

  /* ---- 발화 처리: AI provider 에게 위임 (규칙/로컬모델 무관) ---- */
  const handleUtterance = async (text) => {
    setListening(false);
    const res = await ai.respond({ text, stats, foods });
    if (res.intent === "roulette" && FEATURES.roulette) {
      setBubble({ text: res.reply });
      setRoulettePool(res.pool);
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
    const f = food && food.name ? food : foods[Math.floor(Math.random() * foods.length)];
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
  };
}

export function idleLine(stats) {
  const lines = [
    `${stats.stage.label}이 된 기분 최고야!`,
    "오늘은 뭐 먹을지 같이 정할까?",
    DEF_KO[analyzeDeficiency(stats.totals)] === "단백질" ? "요즘 단백질이 좀 부족했어. 채워주자!" : "균형 잘 잡고 있어, 잘하고 있어!",
    "탭해줘서 고마워. 외로웠단 말이야~",
    voiceOn ? "음성 버튼 누르고 기분을 말해줘. 딱 맞는 거 골라줄게!" : "아래에 기분을 입력해줘. 딱 맞는 거 골라줄게!",
  ];
  return lines[Math.floor(Math.random() * lines.length)];
}
