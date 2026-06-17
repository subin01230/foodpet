import React, { useState, useEffect, useRef, useMemo } from "react";
import PetCharacter from "./PetCharacter.jsx";
import RouletteModal from "./RouletteModal.jsx";
import { MacroBar, Stat } from "./ui.jsx";
import { S, KEYFRAMES, MACRO_KO, DEF_KO } from "./styles.js";
import { computeStats, macroRatios, analyzeDeficiency, normalizeNutrition } from "../engine/petEngine.js";
import { dataSource, USING_SUPABASE } from "../data/dataSource.js";
import { getAIProvider } from "../ai/index.js";
import { FEATURES } from "../config.js";

const SR =
  typeof window !== "undefined" &&
  (window.SpeechRecognition || window.webkitSpeechRecognition);
const voiceOn = FEATURES.voice && Boolean(SR);

export default function PetSpace() {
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
  const [textInput, setTextInput] = useState("");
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
  const handleTap = () => {
    setBubble((b) => (b ? null : { text: idleLine(stats) }));
  };

  /* ---- 발화 처리: AI provider 에게 위임 (규칙/로컬모델 무관) ---- */
  const handleUtterance = async (text) => {
    setListening(false);
    const res = await ai.respond({ text, stats, foods });

    if (res.intent === "roulette" && FEATURES.roulette) {
      setBubble({ text: res.reply });
      setRoulettePool(res.pool);
    } else if (res.intent === "roulette") {
      // 룰렛 기능이 꺼져 있으면 추천 멘트로 대체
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

  const resetOrders = () => { dataSource.getOrders().then(setOrders); };

  const xpPct = Math.round((stats.xpIntoLevel / stats.xpForNext) * 100);
  const r = macroRatios(stats.totals);
  const flags = stats.health.flags;

  return (
    <div style={S.root}>
      <style>{KEYFRAMES}</style>
      <div style={S.phone}>
        {/* 상단 헤더 */}
        <div style={S.header}>
          <div style={S.brandRow}>
            <span style={S.brandDot} />
            <span style={S.brandName}>마이 푸드펫</span>
          </div>
          {FEATURES.dashboard && (
            <div style={S.levelChip}>Lv.{stats.level} · {stats.stage.label}</div>
          )}
        </div>

        {/* 펫 전용 공간 */}
        <PetCharacter
          stats={stats}
          flash={flash}
          bubble={bubble}
          listening={listening}
          roaming={FEATURES.roaming}
          voiceEnabled={voiceOn}
          onTap={handleTap}
          onStartVoice={startVoice}
        />

        {/* 영양 대시보드 (dashboard 기능) */}
        {FEATURES.dashboard && (
          <div style={S.panel}>
            <div style={S.xpRow}>
              <span style={S.xpLabel}>다음 레벨까지</span>
              <div style={S.xpBarOuter}>
                <div style={{ ...S.xpBarInner, width: `${xpPct}%` }} />
              </div>
              <span style={S.xpNum}>{stats.xpIntoLevel}/{stats.xpForNext}</span>
            </div>

            <div style={S.macroGrid}>
              <MacroBar label="탄수" pct={r.carbs} color="#FBBF24" />
              <MacroBar label="단백" pct={r.protein} color="#F87171" />
              <MacroBar label="지방" pct={r.fat} color="#818CF8" />
            </div>

            <div style={S.statsRow}>
              <Stat k="누적 주문" v={`${stats.orderCount}회`} />
              <Stat k="총 칼로리" v={`${stats.totals.kcal.toLocaleString()}kcal`} />
              <Stat k="식습관" v={MACRO_KO[stats.macro]} />
              <Stat k="균형도" v={`${Math.round(stats.avgBalance * 100)}%`} />
            </div>

            {/* 확장 영양 플래그 (healthFlags 기능) */}
            {FEATURES.healthFlags && (
              <div style={S.flagRow}>
                {flags.length ? (
                  flags.map((f) => <span key={f.key} style={S.flagChip}>⚠ {f.label}</span>)
                ) : (
                  <span style={S.flagOk}>✓ 나트륨·당류·식이섬유 균형 좋아요</span>
                )}
              </div>
            )}

            <div style={S.hint}>
              부족: <b style={{ color: "#FF5A5F" }}>{DEF_KO[analyzeDeficiency(stats.totals)]}</b> · 펫을 탭하면 말을 걸어요
            </div>
          </div>
        )}

        {/* 데모 컨트롤 (실서비스에선 숨김) */}
        <div style={S.devBar}>
          <span style={S.devTag}>DEMO</span>
          <button style={S.devBtn} onClick={() => simulateOrder()}>＋ 주문 추가 (성장)</button>
          <button style={S.devBtnGhost} onClick={resetOrders}>초기화</button>
          <span style={S.srNote}>
            {USING_SUPABASE ? "Supabase 연결됨" : "mock 데이터"} · AI: {ai.label}
            {!voiceOn && " · 음성 OFF → 텍스트로 시연"}
          </span>
        </div>

        {/* 발화 입력 (음성 폴백 겸용) */}
        <div style={S.fallback}>
          <input
            style={S.input}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && textInput.trim()) { handleUtterance(textInput); setTextInput(""); } }}
            placeholder="입력: 예) 오늘 너무 피곤해 / 룰렛 돌려줘"
          />
          <button style={S.sendBtn} onClick={() => { if (textInput.trim()) { handleUtterance(textInput); setTextInput(""); } }}>전송</button>
        </div>
        <div style={S.chips}>
          {["오늘 너무 우울해", "스트레스 받아", "룰렛 돌려줘", "메뉴 추천해줘"].map((c) => (
            <button key={c} style={S.chip} onClick={() => handleUtterance(c)}>{c}</button>
          ))}
        </div>
      </div>

      {/* 룰렛 모달 (roulette 기능) */}
      {FEATURES.roulette && roulettePool && (
        <RouletteModal
          pool={roulettePool}
          onClose={() => setRoulettePool(null)}
          onPick={(food) => {
            simulateOrder(food);
            setRoulettePool(null);
            setBubble({ text: `${food.name} 좋은 선택! 잘 먹고 와 😋` });
          }}
        />
      )}
    </div>
  );
}

function idleLine(stats) {
  const lines = [
    `${stats.stage.label}이 된 기분 최고야!`,
    "오늘은 뭐 먹을지 같이 정할까?",
    DEF_KO[analyzeDeficiency(stats.totals)] === "단백질" ? "요즘 단백질이 좀 부족했어. 채워주자!" : "균형 잘 잡고 있어, 잘하고 있어!",
    "탭해줘서 고마워. 외로웠단 말이야~",
    voiceOn ? "음성 버튼 누르고 기분을 말해줘. 딱 맞는 거 골라줄게!" : "아래에 기분을 입력해줘. 딱 맞는 거 골라줄게!",
  ];
  return lines[Math.floor(Math.random() * lines.length)];
}
