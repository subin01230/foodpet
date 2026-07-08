/* ============================================================================
   _oci-core — OCI 요청 서명·chat 본문·응답 추출 공통 모듈 (구현계획서 P2-4)
   ----------------------------------------------------------------------------
   api/oci-genai.js(Vercel)와 functions/oci-genai-proxy/func.js(OCI Functions)가
   같은 서명·매핑 로직을 공유한다 — "Vercel 프록시 ↔ OCI 네이티브 경로가 언제든
   교체 가능"하다는 배포 이식성의 코드 증거.
   ▸ 파일명 언더스코어: Vercel 은 api/ 의 '_' 시작 파일을 엔드포인트로 배포하지
     않는다(라우팅 제외) — 순수 모듈 전용.
   ▸ 여기엔 핸들러(HTTP)·env 접근이 없다. 순수 함수만 — 양쪽 런타임 어디서든 동작.
============================================================================ */
import crypto from "node:crypto";

export const CHAT_PATH = "/20231130/actions/chat";
export const SIGNED_HEADERS = "(request-target) host date x-content-sha256 content-type content-length";
export const SIGNING_ENV = [
  "OCI_TENANCY_OCID", "OCI_USER_OCID", "OCI_KEY_FINGERPRINT", "OCI_PRIVATE_KEY",
  "OCI_REGION", "OCI_COMPARTMENT_OCID",
];

/* variant 별칭 → { modelId, apiFormat, missing } — 실 모델 ID 는 env 가 단독 결정.
   알 수 없는 variant 는 null(호출부가 400). variant 생략 = gemini(구 클라 하위호환). */
export function resolveVariantModel(env, variant = "gemini") {
  if (variant === "gemini") {
    const modelId = env.OCI_GENAI_MODEL_ID_GEMINI || env.OCI_GENAI_MODEL_ID || "";
    return {
      modelId,
      apiFormat: env.OCI_GENAI_API_FORMAT || "GENERIC", // 레거시 오버라이드는 gemini 한정
      missing: modelId ? [] : ["OCI_GENAI_MODEL_ID_GEMINI"],
    };
  }
  if (variant === "cohere") {
    const modelId = env.OCI_GENAI_MODEL_ID_COHERE || "";
    return { modelId, apiFormat: "COHERE", missing: modelId ? [] : ["OCI_GENAI_MODEL_ID_COHERE"] };
  }
  return null;
}

export function bodySha256(body) {
  return crypto.createHash("sha256").update(body, "utf8").digest("base64");
}

/* draft-cavage 서명 문자열 — 서명 헤더를 "name: value" 로, 순서대로 \n 결합. */
export function buildSigningString({ method, path, host, date, bodyHash, contentType, contentLength }) {
  return [
    `(request-target): ${method.toLowerCase()} ${path}`,
    `host: ${host}`,
    `date: ${date}`,
    `x-content-sha256: ${bodyHash}`,
    `content-type: ${contentType}`,
    `content-length: ${contentLength}`,
  ].join("\n");
}

export function signString(privateKeyPem, signingString) {
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingString, "utf8");
  return signer.sign(privateKeyPem, "base64");
}

export function authHeader({ keyId, signature }) {
  return `Signature version="1",keyId="${keyId}",algorithm="rsa-sha256",headers="${SIGNED_HEADERS}",signature="${signature}"`;
}

/* {system,user} → OCI chat 요청 본문. GENERIC(Llama/Grok)=messages 배열,
   COHERE=message 문자열. system 은 user 앞에 합쳐 단일 사용자 발화로 전달. */
export function ociChatBody({ compartmentId, modelId, apiFormat, system, user, maxTokens = 600 }) {
  const text = (system ? `${system}\n\n` : "") + (user ?? "");
  const servingMode = { servingType: "ON_DEMAND", modelId };
  if (apiFormat === "COHERE") {
    return { compartmentId, servingMode, chatRequest: { apiFormat: "COHERE", message: text, maxTokens, temperature: 0.5, isStream: false } };
  }
  return {
    compartmentId, servingMode,
    chatRequest: { apiFormat: "GENERIC", messages: [{ role: "USER", content: [{ type: "TEXT", text }] }], maxTokens, temperature: 0.5, isStream: false },
  };
}

/* OCI chat 응답 → 순수 텍스트. GENERIC=choices[0].message.content[].text, COHERE=text. */
export function extractText(json, apiFormat) {
  const r = json?.chatResponse ?? {};
  if (apiFormat === "COHERE") return typeof r.text === "string" ? r.text : "";
  const content = r.choices?.[0]?.message?.content;
  if (Array.isArray(content)) return content.map((c) => c?.text ?? "").join("");
  return typeof content === "string" ? content : "";
}
