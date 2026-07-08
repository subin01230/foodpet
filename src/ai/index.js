/* ============================================================================
   AI 두뇌 선택기 — 설정(config.AI_PROVIDER) + 런타임 오버라이드(?ai=/localStorage)
   에 따라 provider 를 돌려줍니다.
   앱은 getAIProvider().respond(...) 만 호출하므로, 어떤 두뇌인지 몰라도 됩니다.
============================================================================ */
import { AI_PROVIDER_IDS, resolveAIProvider } from "../config.js";
import { ruleProvider } from "./ruleProvider.js";
import { geminiProvider } from "./geminiProvider.js";
import { ociProvider, ociCohereProvider } from "./ociProvider.js";

const PROVIDERS = {
  rule: ruleProvider,
  gemini: geminiProvider,        // 키/프록시 없으면 내부에서 규칙 기반으로 자동 폴백
  oci: ociProvider,              // [테스트 브랜치] OCI·Gemini 스왑 시연 — 프록시 없으면 규칙 폴백
  "oci-cohere": ociCohereProvider, // 이원 모델(계획서 §11) — OCI·Cohere 경로, 동일 폴백 규약
};

export function getAIProvider() {
  return PROVIDERS[resolveAIProvider()] || ruleProvider;
}

export function getAIProviderOptions() {
  return AI_PROVIDER_IDS.map((id) => ({
    id,
    label: PROVIDERS[id]?.label || id,
  }));
}
