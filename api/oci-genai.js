/* ============================================================================
   /api/oci-genai — OCI Generative AI 서명 프록시 (Vercel 서버리스 함수)
   ----------------------------------------------------------------------------
   목적: OCI 는 요청 서명 인증(draft-cavage-http-signatures-08)이라 브라우저에서
   직접 호출할 수 없다. 클라(ociProvider)가 { model, system, user } 를 POST 하면
   이 함수가 OCI chat inference 요청으로 변환·서명·포워딩하고 { text } 를 돌려준다.

   서명(§ OCI Request Signatures):
     · 서명 헤더(POST): (request-target) host date x-content-sha256 content-type content-length
     · keyId = "<TENANCY OCID>/<USER OCID>/<KEY FINGERPRINT>", algorithm = rsa-sha256
     · x-content-sha256 = base64(SHA256(body)), content-length 필수(빈 본문도)

   필요 환경변수 (Vercel, 전부 서버 전용 — VITE_ 접두사 없음 → 번들 미노출):
     OCI_TENANCY_OCID, OCI_USER_OCID, OCI_KEY_FINGERPRINT,
     OCI_PRIVATE_KEY (PEM; 줄바꿈은 \n 로),
     OCI_REGION (예: us-chicago-1), OCI_COMPARTMENT_OCID, OCI_GENAI_MODEL_ID,
     [OCI_GENAI_API_FORMAT = GENERIC(기본, Llama/Grok) | COHERE]
   하나라도 없으면 501 → ociProvider 가 규칙 엔진으로 폴백(데모 무중단).

   클라 활성화: VITE_OCI_GENAI_PROXY=/api/oci-genai (config.OCI.proxyUrl).
============================================================================ */
import crypto from "node:crypto";

const CHAT_PATH = "/20231130/actions/chat";
export const SIGNED_HEADERS = "(request-target) host date x-content-sha256 content-type content-length";
const REQUIRED_ENV = [
  "OCI_TENANCY_OCID", "OCI_USER_OCID", "OCI_KEY_FINGERPRINT", "OCI_PRIVATE_KEY",
  "OCI_REGION", "OCI_COMPARTMENT_OCID", "OCI_GENAI_MODEL_ID",
];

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
  const missing = REQUIRED_ENV.filter((k) => !env[k]);
  if (missing.length) { res.status(501).json({ error: "OCI not configured", missing }); return; }

  const apiFormat = env.OCI_GENAI_API_FORMAT || "GENERIC";
  const input = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const payload = JSON.stringify(ociChatBody({
    compartmentId: env.OCI_COMPARTMENT_OCID, modelId: env.OCI_GENAI_MODEL_ID,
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
    if (!r.ok) { res.status(r.status).json({ error: "OCI inference error", status: r.status, detail: raw.slice(0, 600) }); return; }
    res.status(200).json({ text: extractText(JSON.parse(raw), apiFormat) });
  } catch (e) {
    res.status(502).json({ error: "OCI proxy fetch failed", detail: String(e?.message || e) });
  }
}
