/* ============================================================================
   /api/oci-genai — OCI Generative AI 서명 프록시 (Vercel 서버리스 함수)
   ----------------------------------------------------------------------------
   목적: OCI 는 요청 서명 인증(draft-cavage-http-signatures-08)이라 브라우저에서
   직접 호출할 수 없다. 클라(ociProvider)가 { variant, system, user } 를 POST 하면
   이 함수가 variant→실모델 매핑 후 OCI chat inference 요청으로 변환·서명·포워딩하고
   { text } 를 돌려준다.

   서명(§ OCI Request Signatures):
     · 서명 헤더(POST): (request-target) host date x-content-sha256 content-type content-length
     · keyId = "<TENANCY OCID>/<USER OCID>/<KEY FINGERPRINT>", algorithm = rsa-sha256
     · x-content-sha256 = base64(SHA256(body)), content-length 필수(빈 본문도)

   필요 환경변수 (Vercel, 전부 서버 전용 — VITE_ 접두사 없음 → 번들 미노출):
     서명 공통: OCI_TENANCY_OCID, OCI_USER_OCID, OCI_KEY_FINGERPRINT,
       OCI_PRIVATE_KEY (PEM 전체; 줄바꿈은 \n 로), OCI_REGION (예: ap-osaka-1),
       OCI_COMPARTMENT_OCID
     이원 모델(계획서 §11) — 클라가 보낸 variant 별칭을 서버가 실 모델로 매핑:
       gemini → OCI_GENAI_MODEL_ID_GEMINI (레거시 OCI_GENAI_MODEL_ID 폴백, GENERIC)
       cohere → OCI_GENAI_MODEL_ID_COHERE (COHERE)
     variant 의 모델 env 미설정 시 그 variant 만 501 → 규칙 폴백(부분 실패 격리).

   클라 활성화: VITE_OCI_GENAI_PROXY=/api/oci-genai (config.OCI.proxyUrl).
============================================================================ */
import crypto from "node:crypto";

const CHAT_PATH = "/20231130/actions/chat";
const MAX_BODY_BYTES = 64 * 1024; // 요청 본문 상한 — 추천 payload 대비 넉넉, 남용 방지(§8-4)
export const SIGNED_HEADERS = "(request-target) host date x-content-sha256 content-type content-length";
const SIGNING_ENV = [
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

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  const env = process.env;

  // 본문 파싱 + 크기 가드(§8-4) — 문자열/객체 양쪽 수용(Vercel 파서 설정 무관)
  const rawBody = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    res.status(413).json({ error: "request body too large" }); return;
  }
  let input;
  try { input = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}); }
  catch { res.status(400).json({ error: "invalid JSON body" }); return; }

  const resolved = resolveVariantModel(env, input.variant || "gemini");
  if (!resolved) { res.status(400).json({ error: "unknown variant" }); return; }

  const missing = [...SIGNING_ENV.filter((k) => !env[k]), ...resolved.missing];
  if (missing.length) { res.status(501).json({ error: "OCI not configured", missing }); return; }

  const { modelId, apiFormat } = resolved;
  const payload = JSON.stringify(ociChatBody({
    compartmentId: env.OCI_COMPARTMENT_OCID, modelId,
    apiFormat, system: input.system, user: input.user,
  }));

  const host = `inference.generativeai.${env.OCI_REGION}.oci.oraclecloud.com`;
  const date = new Date().toUTCString();
  const bodyHash = bodySha256(payload);
  const contentLength = String(Buffer.byteLength(payload));
  const signingString = buildSigningString({
    method: "POST", path: CHAT_PATH, host, date, bodyHash, contentType: "application/json", contentLength,
  });
  const keyId = `${env.OCI_TENANCY_OCID}/${env.OCI_USER_OCID}/${env.OCI_KEY_FINGERPRINT}`;

  let signature;
  try {
    signature = signString(env.OCI_PRIVATE_KEY.replace(/\\n/g, "\n"), signingString);
  } catch (e) {
    res.status(500).json({ error: "OCI signing failed", detail: String(e?.message || e) });
    return;
  }

  try {
    const r = await fetch(`https://${host}${CHAT_PATH}`, {
      method: "POST",
      headers: {
        host, date, "x-content-sha256": bodyHash, "content-type": "application/json",
        "content-length": contentLength, authorization: authHeader({ keyId, signature }),
      },
      body: payload,
    });
    const raw = await r.text();
    if (!r.ok) {
      // 오류 detail 마스킹(§8-4): OCI 오류 코드/메시지 요지만 — 원문 장문 에코 금지
      let code = "";
      try { code = JSON.parse(raw)?.code || ""; } catch { /* 비 JSON 오류면 코드 없음 */ }
      res.status(r.status).json({ error: "OCI inference error", status: r.status, code, detail: raw.slice(0, 200) });
      return;
    }
    res.status(200).json({ text: extractText(JSON.parse(raw), apiFormat) });
  } catch (e) {
    res.status(502).json({ error: "OCI proxy fetch failed", detail: String(e?.message || e) });
  }
}
