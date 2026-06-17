/* ============================================================================
   localModelProvider — 로컬 소형 모델 연동 자리 (추후 구현)
   ----------------------------------------------------------------------------
   계획: 로컬에서 학습/파인튜닝한 소형 모델을 Ollama 등으로 띄우고 HTTP로 호출.
   지금은 "콘센트만" 만들어 둔 상태로, 호출에 실패하면 규칙 기반으로 폴백합니다.
   모델이 준비되면 아래 fetch 블록을 채우고 config.AI_PROVIDER 를 'local' 로.

   엔드포인트는 .env 의 VITE_AI_ENDPOINT 로 주입 (없으면 Ollama 기본 포트).
============================================================================ */
import { ruleProvider } from "./ruleProvider.js";

const ENDPOINT = import.meta.env?.VITE_AI_ENDPOINT || "http://localhost:11434/api/generate";

// 모델에 넘길 영양 컨텍스트를 프롬프트 문자열로 정리 (사실정보는 가중치에 굽지 않고 주입)
function buildContext(stats) {
  const flags = (stats.health?.flags ?? []).map((f) => f.label).join(", ") || "특이사항 없음";
  return [
    `현재 펫 레벨: ${stats.level} (${stats.stage.label})`,
    `식습관 성향: ${stats.macro}`,
    `영양 주의: ${flags}`,
  ].join(" / ");
}

export const localModelProvider = {
  id: "local",
  label: "로컬 모델 (Ollama)",
  async respond(input) {
    try {
      // TODO: 모델 준비되면 활성화. 출력 파싱 후 ruleProvider 와 동일한 형태로 반환.
      // const res = await fetch(ENDPOINT, {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify({
      //     model: "foodpet",
      //     prompt: `${buildContext(input.stats)}\n사용자: ${input.text}\n펫:`,
      //     stream: false,
      //   }),
      // });
      // const data = await res.json();
      // return normalizeModelOutput(data, input);
      void buildContext; void ENDPOINT;
      throw new Error("localModelProvider 미구현");
    } catch (e) {
      console.warn("[ai] 로컬 모델 호출 실패 → 규칙 기반으로 폴백:", e.message);
      return ruleProvider.respond(input);
    }
  },
};
