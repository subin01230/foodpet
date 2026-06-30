/* ============================================================================
   AI 두뇌 선택기 — config.AI_PROVIDER 에 따라 provider 를 돌려줍니다.
   앱은 getAIProvider().respond(...) 만 호출하므로, 어떤 두뇌인지 몰라도 됩니다.
============================================================================ */
import { AI_PROVIDER } from "../config.js";
import { ruleProvider } from "./ruleProvider.js";
import { geminiProvider } from "./geminiProvider.js";

const PROVIDERS = {
  rule: ruleProvider,
  gemini: geminiProvider, // 키/프록시 없으면 내부에서 규칙 기반으로 자동 폴백
};

export function getAIProvider() {
  return PROVIDERS[AI_PROVIDER] || ruleProvider;
}
