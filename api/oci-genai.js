/* ============================================================================
   /api/oci-genai — OCI Generative AI 서명 프록시 (Vercel 서버리스 함수)
   ----------------------------------------------------------------------------
   목적: OCI 는 요청 서명 인증(draft-cavage-http-signatures-08)이라 브라우저에서
   직접 호출할 수 없다. 클라(ociProvider)가 { variant, system, user } 를 POST 하면
   이 함수가 variant→실모델 매핑 후 OCI chat inference 요청으로 변환·서명·포워딩하고
   { text } 를 돌려준다.

   서명·본문·추출 로직은 api/_oci-core.js 공통 모듈(P2-4 분리 — OCI Functions 판
   functions/oci-genai-proxy 와 공유). 이 파일은 HTTP 핸들러 + env 결합만 담당하고,
   기존 소비자(테스트 포함)를 위해 코어 함수를 재수출한다.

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
import {
  CHAT_PATH, SIGNED_HEADERS, SIGNING_ENV,
  bodySha256, buildSigningString, signString, authHeader,
  ociChatBody, extractText, resolveVariantModel,
} from "./_oci-core.js";
import { originAllowed, maskUpstreamError } from "./_http-guard.js";

// 기존 소비자(oci-genai.test.js 등)의 import 경로 유지 — 공개 표면 불변
export {
  SIGNED_HEADERS, bodySha256, buildSigningString, signString, authHeader,
  ociChatBody, extractText, resolveVariantModel,
};

const MAX_BODY_BYTES = 64 * 1024; // 요청 본문 상한 — 추천 payload 대비 넉넉, 남용 방지(§8-4)

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  if (!originAllowed(req)) { res.status(403).json({ error: "origin not allowed" }); return; }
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
      // 오류 마스킹(§8-4): OCI 오류 code 만 화이트리스트 — 원문 message 에는 실 모델
      // ID·compartment OCID 가 담길 수 있어 클라 에코 금지(원문은 서버 로그로만).
      console.warn(`[oci-genai] inference ${r.status}: ${raw.slice(0, 500)}`);
      const { code } = maskUpstreamError(raw);
      res.status(r.status).json({ error: "OCI inference error", status: r.status, code });
      return;
    }
    res.status(200).json({ text: extractText(JSON.parse(raw), apiFormat) });
  } catch (e) {
    res.status(502).json({ error: "OCI proxy fetch failed", detail: String(e?.message || e) });
  }
}
