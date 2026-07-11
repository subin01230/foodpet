import { useState, useEffect, useRef, useMemo } from "react";
import { computeStats, normalizeNutrition, analyzeDeficiency, isUnsafe } from "../engine/petEngine.js";
import { dataSource } from "../data/dataSource.js";
import { ALLERGENS } from "../data/foods.js";
import { getAIProvider } from "../ai/index.js";
import { useAutoContext } from "./useAutoContext.js";
import { FEATURES } from "../config.js";
import { DEF_KO } from "../components/styles.js";
import { normalizeStoredRewards, rewardsForLevelRange } from "../features/coupons/couponEngine.js";
import { filterByNegation, classifyIntent, EMOTION_REPLY } from "../engine/rouletteEngine.js";
import { moodReply } from "../features/moodInput/moods.js";
import { useDailyCheckIn } from "../features/dailyCheckIn/useDailyCheckIn.js";
import { RESET_KEYS } from "./resetKeys.js";
import { useDeliveryChat } from "../features/deliveryChat/useDeliveryChat.js";
import { usePostDeliveryFeedback } from "../features/postDeliveryFeedback/usePostDeliveryFeedback.js";
import { usePrivacyConsent } from "../features/privacy/usePrivacyConsent.js";
import { emotionForPersonalization } from "../features/privacy/privacyEngine.js";
import { normalizeRecommendationResults } from "../features/recommendationCards/recommendationResultEngine.js";
import { ruleProvider } from "../ai/ruleProvider.js";

const ALLERGY_KEY = "pet_allergies";
const loadAllergies = () => {
  try { return JSON.parse(localStorage.getItem(ALLERGY_KEY) || "[]"); } catch { return []; }
};

const REWARD_KEY = "pet_rewards_v1";
const LEGACY_COUPON_KEY = "pet_coupons";
const loadRewards = () => {
  try { return normalizeStoredRewards(JSON.parse(localStorage.getItem(REWARD_KEY) || "[]")); } catch { return []; }
};

const SR =
  typeof window !== "undefined" &&
  (window.SpeechRecognition || window.webkitSpeechRecognition);
export const voiceOn = FEATURES.voice && Boolean(SR);

// TTS(펫이 음성으로 답) 지원 여부 — speechSynthesis 미지원 브라우저는 자동 비활성
const TTS = typeof window !== "undefined" && window.speechSynthesis;
export const ttsOn = FEATURES.voiceReply && Boolean(TTS);

// 추천/룰렛 응답(Gemini 재정렬, 보통 ~1~3초·가끔 ~9초) 대기 중 빈 시간을 메우는 펫 한마디.
// 감정별로 분기 — 느린 슬픔·불안엔 '공감'이, 분노·스트레스엔 '해소 응원'이 대기를 메운다.
// 각 감정 3~4개: 첫 멘트 뒤 대기가 길어지면 2.8초마다 다음으로 교체(순서 자연스럽게 이어지게 배열).
// 키는 MoodPicker 의 6감정(emotionPrior.EMOTIONS)과 동일. mood 미선택/기타는 _ 중립.
const THINKING_LINES = {
  슬픔: [
    "속상했구나… 따뜻한 걸로 찾아볼게 💛",
    "마음 다독여줄 메뉴, 천천히 고르는 중이야…",
    "괜찮아, 오늘은 내가 위로해줄게.",
    "조금만 기다려줘, 포근한 걸로 준비할게 🍲",
  ],
  불안: [
    "걱정 마, 편안한 걸로 찾는 중이야",
    "익숙하고 순한 거 골라줄게, 잠깐만…",
    "천천히 봐줄게, 안심해도 돼~",
    "조급해하지 마, 부드러운 걸로 준비할게 🍵",
  ],
  분노: [
    "화났구나! 시원하게 풀 거 찾는 중 🧊",
    "열 식혀줄 메뉴 고르는 중이야, 잠깐만!",
    "오늘은 화끈한 걸로 확 풀어버리자 🔥",
  ],
  스트레스: [
    "오늘 진짜 고생했어… 확 풀릴 거 찾는 중!",
    "스트레스 날려줄 메뉴 고르는 중이야 💥",
    "딱 당기는 걸로 골라줄게, 잠깐만!",
  ],
  행복: [
    "기분 좋은 날엔 뭐가 좋을까~ 🎉",
    "신나게 골라볼게, 두근두근!",
    "좋은 날이니까 특별한 걸로 찾는 중 ✨",
  ],
  평온: [
    "음~ 담백하고 편안한 거 보는 중이야",
    "여유롭게 골라볼게, 잠깐만~",
    "오늘 같은 날엔 균형 잡힌 게 좋겠다 🍵",
  ],
  _: [
    "음~ 뭐가 좋을까? 🤔",
    "어디 보자~ 👀",
    "잠깐만, 좋은 거 고르는 중!",
    "거의 다 됐어, 조금만~",
  ],
};
const fillerLines = (mood) => THINKING_LINES[mood] || THINKING_LINES._;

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
  const [recommendationCards, setRecommendationCards] = useState({ status: "idle", cards: [] });
  const recommendationPendingRef = useRef(false);
  const ai = useMemo(() => getAIProvider(), []);
  const dailyCheckIn = useDailyCheckIn();
  const delivery = useDeliveryChat();
  const postDeliveryFeedback = usePostDeliveryFeedback();
  const privacy = usePrivacyConsent();

  // 자동 컨텍스트: 시간·날씨 (사용자는 기분만 입력)
  const context = useAutoContext();

  // 알레르기 안전 가드레일 (로컬 저장, 개인화)
  const [allergies, setAllergies] = useState(loadAllergies);
  useEffect(() => {
    try { localStorage.setItem(ALLERGY_KEY, JSON.stringify(allergies)); } catch { /* noop */ }
  }, [allergies]);
  const toggleAllergy = (key) =>
    setAllergies((a) => (a.includes(key) ? a.filter((x) => x !== key) : [...a, key]));

  // 레벨 조건 달성 보상 컬렉션 (로컬 저장)
  const [rewards, setRewards] = useState(loadRewards);
  useEffect(() => {
    try {
      localStorage.setItem(REWARD_KEY, JSON.stringify(rewards));
      localStorage.removeItem(LEGACY_COUPON_KEY); // 과거 현금성 데이터는 변환하지 않고 폐기
    } catch { /* noop */ }
  }, [rewards]);

  // 데이터 로드 (데모=mock / 실서비스=요기요 커머스 API — dataSource 가 추상화)
  useEffect(() => {
    let alive = true;
    Promise.all([dataSource.getFoods(), dataSource.getOrders()]).then(([f, o]) => {
      if (!alive) return;
      setFoods(f);
      setOrders(o);
      setLoaded(true);
      // 전체 초기화(resetAll) 직후 새로고침 → 완료 토스트
      try {
        if (sessionStorage.getItem("pet_reset_flag")) {
          sessionStorage.removeItem("pet_reset_flag");
          setBubble({ text: "기본 상태로 돌아왔어요 🌱" });
        }
      } catch { /* noop */ }
    });
    return () => { alive = false; };
  }, []);

  const stats = computeStats(orders, dailyCheckIn.state.attendanceXp, postDeliveryFeedback.xpTotal);

  const claimDailyFood = () => {
    const result = dailyCheckIn.claimFood();
    setBubble({ text: result.claimed ? "오늘의 먹이를 받았어요." : "오늘의 먹이는 이미 준비됐어요." });
    return result;
  };

  const feedDailyFood = () => {
    const result = dailyCheckIn.feedPet();
    setBubble({ text: result.used ? "포리가 맛있게 먹고 조금 성장했어요." : "오늘은 이미 함께 성장했어요." });
    return result;
  };

  const submitPostDeliveryFeedback = (feedback) => {
    const orderId = delivery.state.activeOrderId;
    const orderRows = orders.filter((order) => order.id?.startsWith(`${orderId}_`));
    const weather = context?.weather?.rainy ? "rain" : context?.weather?.cold ? "cold" : context?.weather?.hot ? "hot" : "clear";
    const result = postDeliveryFeedback.submit({
      orderId,
      menuIds: orderRows.map((order) => order.menuId).filter(Boolean),
      shopId: orderRows.find((order) => order.shopId)?.shopId ?? null,
      context: { weather, timeSlot: context?.time?.meal ?? null },
      feedback,
    }, delivery.state);
    setBubble({ text: result.submitted ? "피드백이 저장됐어요." : "이 주문의 피드백은 이미 처리됐어요." });
    return result;
  };

  // 진화/레벨업 감지 → 플래시 + 말풍선 (growthFx 기능)
  const prevLevel = useRef(stats.level);
  const prevStage = useRef(stats.stage.key);
  const syncedOnce = useRef(false); // 초기 데이터 로드 동기화 여부
  const [flash, setFlash] = useState(null);
  const [bubble, setBubble] = useState(null);
  const [listening, setListening] = useState(false);
  const [roulettePool, setRoulettePool] = useState(null);
  const [shopReco, setShopReco] = useState(null); // 가게 안 추천 { shopId, menuName }
  const [lastAiFallback, setLastAiFallback] = useState(false); // 직전 AI 응답이 규칙으로 폴백했나(동적 상태 표시)
  const [mood, setMood] = useState(null); // 감정 1탭 입력(DE-2) — 추천 감정 축
  const recogRef = useRef(null);
  const [voiceChat, setVoiceChat] = useState(false); // 핸즈프리 연속 대화 on/off
  const voiceChatRef = useRef(false);                 // 루프 중단 판정용(즉시 반영)
  const personalizedMood = emotionForPersonalization(mood, privacy.consent);

  useEffect(() => { if (!privacy.active && mood) setMood(null); }, [privacy.active, mood]);

  // 감정 이모지 탭 → 기분 저장 + 즉시 공감(다음 추천/룰렛이 이 감정을 반영)
  const selectMood = (emotion, reply) => {
    if (emotion && !privacy.recordEmotion(emotion)) return;
    setMood(emotion);
    if (reply) setBubble({ text: reply });
  };

  useEffect(() => {
    if (!loaded || !FEATURES.growthFx) return;
    // 앱 진입 직후(빈 주문 → 로드) 엔 기준선만 맞추고 연출 생략 — 진짜 성장만 축하.
    // (매 진입마다 "진화했어" 가 뜨던 아티팩트 제거 + 진입 인사가 가려지지 않게)
    if (!syncedOnce.current) {
      if (FEATURES.rewards) {
        const eligible = rewardsForLevelRange(1, stats.level);
        if (eligible.length) setRewards((prev) => normalizeStoredRewards([...prev, ...eligible]));
      }
      prevLevel.current = stats.level;
      prevStage.current = stats.stage.key;
      syncedOnce.current = true;
      return;
    }
    const gained = stats.level - prevLevel.current; // 큰 주문 1건에 2레벨↑도 가능

    // 달성 레벨에 정의된 비현금 보상을 확정 지급한다. 여러 레벨 상승도 구간 전체를 처리한다.
    let earned = [];
    if (FEATURES.rewards && gained > 0) {
      earned = rewardsForLevelRange(prevLevel.current, stats.level);
      if (earned.length) {
        setRewards((prev) => normalizeStoredRewards([...earned, ...prev]));
      }
    }

    if (stats.stage.key !== prevStage.current) {
      setFlash("evolve");
      const rewardMessage = earned.length ? ` ${earned[0].message}` : "";
      setBubble({ text: `${stats.stage.label}(으)로 진화했어! 🎉${rewardMessage}` });
    } else if (gained > 0) {
      setFlash("level");
      setBubble({
        text: earned.length
          ? `레벨 ${stats.level} 달성! 🎉 ${earned[0].message}`
          : `레벨 ${stats.level} 달성! 잘 챙겨먹고 있어 😊`,
      });
    }
    prevLevel.current = stats.level;
    prevStage.current = stats.stage.key;
  }, [stats.level, stats.stage.key, loaded]);

  // 말풍선 자동 사라짐(중앙 처리) — 출처(탭·대화·idle·성장·능동발화·데코)와 무관하게
  // 일정 시간 후 비운다. 음성 인식 중엔 유지. 새 말풍선이 뜨면 타이머도 새로 시작.
  useEffect(() => {
    // 핸즈프리 대화 중엔 말풍선을 유지한다 — 말풍선 안에 '대화 종료' 마이크 버튼이 있어서.
    if (!bubble || listening || voiceChat) return;
    const t = setTimeout(() => setBubble(null), 5000);
    return () => clearTimeout(t);
  }, [bubble, listening, voiceChat]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(t);
  }, [flash]);

  /* ---- 탭 → 말풍선 토글 ---- */
  const handleTap = () => {
    if (!delivery.canChat) return;
    setBubble((b) => (b ? null : { text: idleLine(stats, { context, allergies }) }));
  };

  /* ---- 발화 처리: AI provider 에게 위임 (규칙/로컬모델 무관) ----
     사용자는 기분(text)만 주고, 시간·날씨·알레르기는 자동으로 함께 전달 */
  const handleUtterance = async (text) => {
    if (!delivery.canChat) {
      setBubble({ text: "AI 대화는 배달 중 직접 시작한 짧은 세션에서만 사용할 수 있어요." });
      return null;
    }
    setListening(false);
    setShopReco(null); // 전역 추천이 들어오면 가게 안 추천 하이라이트는 해제
    // Gemini 재정렬은 ~1.3초(룰렛/추천) 걸린다 → 그 빈 시간을 펫 한마디로 메워 지루함 방지.
    // 응답이 빠르면(규칙 폴백 등) 필러가 안 뜨도록 350ms 지연 후 표시하고, 응답 오면 취소.
    // 대기 필러: 350ms 뒤 첫 멘트, 대기가 길어지면(가끔 ~9초) 2.8초마다 다음 멘트로 교체.
    // 보통(≤3초) 1~2줄, 긴 경우 3~4줄이 이어진다. 응답이 오면 clearTimeout 으로 중단.
    // 공감 즉시 확정(3차 P1): 발화·무드에서 감정이 읽히면 "고르는 중" 필러 대신
    // 확정 공감 문구를 0ms에 먼저 띄운다 — 공감은 즉시, 추천만 비동기(최대 5.6초 체감 완화).
    const intent = classifyIntent(text);
    const emo = privacy.active ? (personalizedMood || intent.emotion) : null;
    const empathyNow = emo ? (moodReply(emo) || EMOTION_REPLY[emo] || null) : null;
    const lines = fillerLines(personalizedMood); // 동의된 감정만 대기 문구에 반영
    let fillerTimer = null;
    let lastIdx = -1;
    const showFiller = () => {
      let i = Math.floor(Math.random() * lines.length);
      if (lines.length > 1 && i === lastIdx) i = (i + 1) % lines.length; // 직전과 다른 줄
      lastIdx = i;
      setBubble({ text: lines[i] });
      if (voiceChatRef.current) speak(lines[i]); // 음성 대화 중이면 오디오 빈 시간도 메움
      fillerTimer = setTimeout(showFiller, 2800);
    };
    if (empathyNow) {
      setBubble({ text: empathyNow }); // 즉시 확정 — 응답 대기가 길어지면 2.8초 후 필러로 이어짐
      if (voiceChatRef.current) speak(empathyNow);
      fillerTimer = setTimeout(showFiller, 2800);
    } else {
      fillerTimer = setTimeout(showFiller, 350); // 응답이 빠르면(폴백) 안 뜸
    }
    // 발화 속 부정조건("매운 건 싫어" 등)을 후보에서 하드 제외(#2). 답변·후보가 같은 기준을 쓰게 함.
    const neg = filterByNegation(foods, text);
    const res = await ai.respond({ text, stats, foods: neg.foods, context, allergies, mood: personalizedMood, allowEmotion: privacy.active });
    clearTimeout(fillerTimer);
    setLastAiFallback(Boolean(res.aiFallback)); // 직전 호출의 실제 폴백 여부(동적 상태 표시)
    // post-filter(P0-1 ③): 화면 표시 직전 최종 후보를 같은 부정조건으로 2차 검증.
    // provider 가 무엇을 돌려주든 조건 위반 후보는 화면에 오르지 못한다(전멸 시 원본 유지 내장).
    if (res.pool?.length) res.pool = filterByNegation(res.pool, text).foods;
    // 태그는 실제로 후보가 제거된 경우에만 부착된다(filterByNegation 정직 표시 가드).
    const negNote = neg.tags.length ? ` (${neg.tags.join(" · ")} 반영)` : "";
    // 폴백은 캐릭터가 발화하지 않는다 — 펫이 자기 AI 설정을 말하면 몰입·매력이 깨진다.
    //   대신 실제 폴백 여부는 데모 패널의 AI 상태 배지(config.aiConfigStatus + lastAiFallback)로
    //   개발/발표 맥락에서만 드러낸다. (기존 "AI 응답이 늦어서…" 말풍선 문구 제거)
    let spoken; // 음성으로 읽어줄 본문(핸즈프리 대화용) — 호출부가 TTS 로 사용
    if (res.intent === "roulette" && FEATURES.roulette) {
      // 룰렛이 뜨면 메인 펫 말풍선은 비우고, 모달 안 펫이 공감 멘트(intro)를 이어받음
      // rerankReason = Gemini 가 이 순서로 정한 "왜"(감정 반영). 모달에 근거로 노출.
      setBubble(null);
      const introText = res.reply;
      const reason = [neg.tags.length ? neg.tags.join(" · ") + " 반영" : "", res.rerankReason || ""].filter(Boolean).join(" · ") || null;
      // 알레르기로 제외된 후보 수(#11) — 안전 가드가 실제로 걸러냈음을 투명하게 노출.
      const allergyExcluded = allergies.length ? foods.filter((f) => isUnsafe(f, allergies)).length : 0;
      // 추적성(P1-5): 어떤 알레르겐이 어떤 메뉴를 뺐는지 항목까지 — 모달의 [자세히]에 노출.
      const allergyDetail = allergies
        .map((k) => ({ key: k, label: ALLERGENS[k], names: foods.filter((f) => isUnsafe(f, [k])).map((f) => f.name) }))
        .filter((d) => d.names.length);
      setRoulettePool({ pool: res.pool, intro: introText, reason, allergyExcluded, allergyDetail });
      spoken = res.rerankReason || res.reply;
    } else if (res.intent === "roulette") {
      const names = (res.pool || []).slice(0, 3).map((f) => f.name).join(" · ");
      spoken = names ? `이건 어때? ${names}` : res.reply;
      setBubble({ text: spoken + negNote });
    } else {
      // 추천(recommend) 등: Gemini 재정렬 근거가 있으면 "왜 이 순서인지" 한 줄 덧붙여 노출
      const display = (res.rerankReason ? `${res.reply}\n\n🤖 ${res.rerankReason}` : res.reply) + negNote;
      setBubble({ text: display });
      spoken = res.reply; // 음성은 본문만(🤖 라벨·예시 제외)
      if (res.suggestion) {
        setTimeout(() => setBubble({ text: `${display}\n\n예를 들면 «${res.suggestion.name}» 어때?` }), 1500);
      }
    }
    return spoken;
  };

  /* ---- 가게 안 추천: 그 가게 메뉴만으로 현재 감정/상황에 맞춰 한 메뉴를 골라줌 ----
     스토어프론트 카드 탭 → 펫이 "이 집에선 OO 어때?" (엔진은 동일, 후보 풀만 가게로 한정)
     낙관적 피드백(P1-4): LLM 왕복(~1.4초)을 기다리지 않고 클릭 즉시 카드 하이라이트 +
     "확인 중" 멘트를 띄우고, 추천 결과는 도착 후 비동기로 같은 자리에 패치한다(2단계 UI).
     연속 클릭 시 늦게 도착한 이전 응답은 시퀀스 가드로 폐기한다. */
  const recoSeqRef = useRef(0);
  const recommendInShop = async (shop) => {
    if (!shop?.id) return;
    const shopFoods = foods.filter((f) => f.shopId === shop.id);
    if (!shopFoods.length) return;
    const seq = ++recoSeqRef.current;
    // 1단계: 즉시 로컬 피드백 — 카드 링(shopReco) + "확인 중" 말풍선/토스트
    setRoulettePool(null);
    setShopReco({ shopId: shop.id, menuName: null });
    setBubble({ text: `${shop.name} 메뉴 보는 중… 🐾` });
    // 2단계: LLM 결과 도착 후 패치
    const res = await ai.respond({ text: "메뉴 추천", stats, foods: shopFoods, context, allergies, mood: personalizedMood, allowEmotion: privacy.active });
    if (seq !== recoSeqRef.current) return; // 더 최신 클릭이 있음 — 늦은 응답 폐기
    setLastAiFallback(Boolean(res.aiFallback)); // 직전 호출의 실제 폴백 여부(동적 상태 표시)
    const top = (res.pool || [])[0];
    if (!top) {
      setBubble({ text: `${shop.name}엔 안전한 메뉴가 없네… 헬스케어에서 알레르기 확인해줄래? 🛡️` });
      setShopReco(null);
      return;
    }
    const why = res.rerankReason || top._emotionWhy || "";
    // 카드 탭이 '상세 진입'이 아니라 '펫 추천'임을 분명히(리포트 3.5 모호성 해소).
    // "가게명이라면"의 조사 오류(Codex §4) → 받침과 무관한 "에서는"으로 교체.
    const text = `🐾 이 가게에서 추천! ${shop.name}에서는 «${top.name}» 어때?${why ? " " + why : ""}`;
    setBubble({ text });
    setShopReco({ shopId: shop.id, menuName: top.name });
    if (voiceChatRef.current) speak(text);
  };

  /* ---- 음성 대화 (voice 기능) — 핸즈프리 연속 + TTS ----
     마이크 버튼 = 토글. 켜면 [듣기 → AI 응답 → 펫이 음성으로 답 → 다시 듣기] 루프를
     사용자가 다시 누를 때까지 반복한다. 한 마디 인식은 listenOnce 가 담당. */

  // 펫 답변을 한국어 음성으로 읽어줌(이모지·라벨 제거). 끝나면 resolve.
  const speak = (text) =>
    new Promise((resolve) => {
      const clean = (text || "")
        .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!ttsOn || !clean) { resolve(); return; }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = "ko-KR";
        u.rate = 1.05;
        u.pitch = 1.1;
        const ko = window.speechSynthesis.getVoices().find((v) => /ko/i.test(v.lang));
        if (ko) u.voice = ko;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        window.speechSynthesis.speak(u);
      } catch { resolve(); }
    });

  // 한 마디만 인식 → 텍스트(또는 null). 핸즈프리 루프가 반복 호출.
  const listenOnce = () =>
    new Promise((resolve) => {
      if (!voiceOn) { resolve(null); return; }
      let settled = false;
      const finish = (val) => { if (!settled) { settled = true; resolve(val); } };
      const recog = new SR();
      recog.lang = "ko-KR";
      recog.interimResults = false;
      recog.maxAlternatives = 1;
      recogRef.current = recog;
      setListening(true);
      recog.onresult = (ev) => { try { recog.stop(); } catch { /* noop */ } finish(ev.results[0][0].transcript); };
      recog.onerror = () => finish(null);
      recog.onend = () => { setListening(false); finish(null); };
      try { recog.start(); } catch { setListening(false); finish(null); }
    });

  // 한 턴: 듣기 → 응답 → 음성 답변 → (켜져 있으면) 다음 턴
  const runVoiceTurn = async () => {
    if (!voiceChatRef.current) return;
    const heard = await listenOnce();
    if (!voiceChatRef.current) return;
    if (heard && heard.trim()) {
      const spoken = await handleUtterance(heard.trim());
      if (!voiceChatRef.current) return;
      await speak(spoken);
    }
    if (voiceChatRef.current) setTimeout(runVoiceTurn, 250);
  };

  const stopVoice = () => {
    voiceChatRef.current = false;
    setVoiceChat(false);
    try { recogRef.current?.stop(); } catch { /* noop */ }
    try { if (ttsOn) window.speechSynthesis.cancel(); } catch { /* noop */ }
    setListening(false);
    setBubble({ text: "대화 끝! 또 부르면 올게 👋" });
  };

  useEffect(() => {
    if (delivery.canChat) return;
    voiceChatRef.current = false;
    setVoiceChat(false);
    try { recogRef.current?.stop(); } catch { /* noop */ }
    try { if (ttsOn) window.speechSynthesis.cancel(); } catch { /* noop */ }
    setListening(false);
  }, [delivery.canChat]);

  // 마이크 버튼 핸들러 = 핸즈프리 대화 토글(켜기/끄기)
  const startVoice = () => {
    if (!delivery.canChat) {
      setBubble({ text: "음성 기능은 배달 대화와 별도로 동의한 경우에만 사용할 수 있어요." });
      return;
    }
    if (voiceChatRef.current) { stopVoice(); return; }
    if (!voiceOn) {
      setBubble({ text: "이 브라우저는 음성 인식을 지원 안 해 ㅠ 아래에 입력해줘!" });
      return;
    }
    voiceChatRef.current = true;
    setVoiceChat(true);
    setBubble({ text: "좋아, 편하게 말 걸어줘! 🎙️ (마이크 다시 누르면 끝)" });
    (async () => {
      await speak("좋아, 편하게 말 걸어줘!");
      if (voiceChatRef.current) runVoiceTurn();
    })();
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
      id: "o" + Date.now(), date: "2026-06-17", name: f.name, price: f.price ?? 0,
      carbs: n.carbs, protein: n.protein, fat: n.fat, kcal: n.kcal,
      sodium: n.sodium, sugar: n.sugar, fiber: n.fiber,
    }]);
    return { name: f.name, price: f.price ?? 0, kcal: n.kcal }; // 주문 추가 요약(#13)
  };

  /* 장바구니 결제(시연) — 선택한 메뉴들을 실제 주문으로 기록(펫 XP·영양 반영).
     items: [{ food, qty, optionPrice }] — qty 만큼 개별 행 기록(주문 통계 스키마 유지). */
  const orderItems = (items) => {
    if (!items?.length) return null;
    const rows = [];
    const orderId = "order-" + Date.now();
    let total = 0, kcal = 0, count = 0;
    const today = new Date().toISOString().slice(0, 10);
    for (const { food, qty = 1, optionPrice = 0 } of items) {
      const n = normalizeNutrition(food);
      for (let i = 0; i < qty; i++) {
        rows.push({
          id: orderId + "_" + rows.length, date: today,
          name: food.name, menuId: food.id != null ? String(food.id) : null, price: (food.price ?? 0) + optionPrice,
          carbs: n.carbs, protein: n.protein, fat: n.fat, kcal: n.kcal,
          sodium: n.sodium, sugar: n.sugar, fiber: n.fiber,
          shopId: food.shopId ?? null, shop: food.shop ?? null,
        });
        total += (food.price ?? 0) + optionPrice; kcal += n.kcal; count++;
      }
    }
    setOrders((prev) => [...prev, ...rows]);
    return { orderId, count, total, kcal };
  };

  const resetOrders = () => dataSource.getOrders().then(setOrders);

  const requestRecommendationCards = async () => {
    if (recommendationPendingRef.current || !foods.length) return;
    recommendationPendingRef.current = true;
    setRecommendationCards((current) => ({ ...current, status: "loading" }));
    const input = { text: "메뉴 추천", stats, foods, context, allergies, mood: personalizedMood, allowEmotion: privacy.active };
    const safeIds = foods.filter((food) => !isUnsafe(food, allergies)).map((food) => food.id);
    try {
      let res; let fallback = false;
      try { res = await ai.respond(input); }
      catch { res = await ruleProvider.respond(input); fallback = true; }
      const cards = normalizeRecommendationResults(res.pool, { allergies, context, emotionConsent: privacy.active, emotion: personalizedMood, aiReason: res.rerankReason, source: fallback || res.aiFallback ? "rule" : ai.id, safeCandidateIds: safeIds });
      setRecommendationCards({ status: cards.length ? (fallback || res.aiFallback ? "error" : "ready") : "empty", cards });
      if (personalizedMood && cards.length) privacy.recordRecommendation(cards.map((card) => card.menuId));
    } catch {
      setRecommendationCards({ status: "error", cards: [] });
    } finally {
      recommendationPendingRef.current = false;
    }
  };

  const clearFeedbackRecords = () => postDeliveryFeedback.clearEvents();
  const clearAllPersonalizationRecords = () => {
    privacy.clearEmotion(); privacy.clearRecommendations(); postDeliveryFeedback.clearEvents();
  };

  // 전체 초기화(#5): 주문(레벨)·알레르기·보상·꾸미기·건강기준을 모두 지운다.
  // decor/health 는 별도 훅이 마운트 시 localStorage 에서 읽으므로, 키를 지우고
  // 새로고침하는 것이 가장 확실하다. 새로고침 후 로드 이펙트가 완료 토스트를 띄운다.
  const resetAll = () => {
    try {
      RESET_KEYS.forEach((k) => localStorage.removeItem(k));
      sessionStorage.setItem("pet_reset_flag", "1");
    } catch { /* noop */ }
    if (typeof location !== "undefined") location.reload();
  };

  return {
    foods, orders, loaded, stats, flash,
    bubble, setBubble, listening, voiceChat, roulettePool, setRoulettePool,
    shopReco, recommendInShop, lastAiFallback,
    handleTap, handleUtterance, startVoice, stopVoice, simulateOrder, orderItems, resetOrders, resetAll,
    context, allergies, toggleAllergy, ALLERGENS,
    mood: personalizedMood, selectMood,
    rewards,
    dailyCheckIn, claimDailyFood, feedDailyFood,
    delivery,
    postDeliveryFeedback,
    submitPostDeliveryFeedback,
    feedbackEventForActiveOrder: postDeliveryFeedback.events.find((event) => event.orderId === delivery.state.activeOrderId) || (postDeliveryFeedback.awardedOrderIds.includes(delivery.state.activeOrderId) ? { xpGranted: 15, recordDeleted: true } : null),
    privacy, clearFeedbackRecords, clearAllPersonalizationRecords,
    recommendationCards, requestRecommendationCards,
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
