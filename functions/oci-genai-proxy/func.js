/* ============================================================================
   functions/oci-genai-proxy/func — OCI GenAI 서명 프록시 (OCI Functions 판)
   ----------------------------------------------------------------------------
   목적: /api/oci-genai(Vercel)와 동일한 계약({ variant, system, user } → { text })을
   OCI 네이티브 경로(API Gateway → Functions → GenAI)로 제공한다(구현계획서
   P2-5/P2-6, 체크리스트 §4). Vercel 판과의 차이는 단 하나 — 개인키/핑거프린트를
   평문 env 가 아니라 **OCI Vault Secret** 에서 리소스 프린시펄로 읽는다
   (env 에는 Secret OCID "포인터"만 둔다. 실비밀 하드코딩 절대 금지).

   공통 모듈 계약 (중요):
     서명·본문·응답 파싱 로직은 ../../api/_oci-core.js 에서 import 한다.
     이 모듈은 **별도 커밋에서 api/oci-genai.js 의 export 들을 추출**할 예정이며,
     추출 전까지 이 함수는 로드되지 않는다(의도된 순서 — 추출 커밋 선행).
     ⚠ fn build 는 함수 디렉터리만 이미지에 담으므로, 실배포 시에는 _oci-core.js
     를 이 디렉터리로 복사하는 사전 단계가 필요하다
     (docs/oci/functions-gateway-vault.md §3 배포 절차 참조).

   필요 구성값 (fn config → 함수 env 로 노출. 전부 "이름"만 커밋, 실값 금지):
     비밀 아님: OCI_TENANCY_OCID, OCI_USER_OCID, OCI_REGION (예: ap-osaka-1),
       OCI_COMPARTMENT_OCID
     이원 모델(계획서 §11, Vercel 판과 동일 이름):
       gemini → OCI_GENAI_MODEL_ID_GEMINI, cohere → OCI_GENAI_MODEL_ID_COHERE
       variant 의 모델 env 미설정 시 그 variant 만 501 → 규칙 폴백(부분 실패 격리).
     Vault 포인터: OCI_PRIVATE_KEY_SECRET_OCID, OCI_KEY_FINGERPRINT_SECRET_OCID
       → 실비밀(PEM/핑거프린트)은 Vault 에만 있고 함수가 리소스 프린시펄로 조회.
   env 미설정 → 501 { error, missing } (oci-genai.js 동일 패턴 — 클라 mock 폴백 유도).
   CORS 는 이 함수가 아니라 API Gateway 계층에서 처리한다(문서 §4).
============================================================================ */
import fdk from "@fnproject/fdk";
import {
  bodySha256, buildSigningString, signString, authHeader,
  ociChatBody, extractText, resolveVariantModel,
} from "../../api/_oci-core.js";

const CHAT_PATH = "/20231130/actions/chat";
const MAX_BODY_BYTES = 64 * 1024; // 요청 본문 상한 — Vercel 판과 동일한 남용 방지(§8-4)
const STATIC_ENV = ["OCI_TENANCY_OCID", "OCI_USER_OCID", "OCI_REGION", "OCI_COMPARTMENT_OCID"];
const SECRET_ENV = ["OCI_PRIVATE_KEY_SECRET_OCID", "OCI_KEY_FINGERPRINT_SECRET_OCID"];

/* ---- Vault Secret 조회 (리소스 프린시펄) ----
   컨테이너 웜 재사용 동안 메모리 캐시 — Vault 호출은 콜드스타트당 1회면 충분.
   (키 로테이션 시 함수 재배포 또는 idle 종료로 캐시가 자연 소멸) */
let secretCache = null; // { privateKeyPem, keyFingerprint }

async function getVaultSecrets(env) {
  if (secretCache) return secretCache;

  /* TODO(oci-sdk): 아래 블록을 oci-common + oci-secrets 로 구현.
     functions/oci-genai-proxy/package.json 에 "oci-common", "oci-secrets" 추가 후:

       import common from "oci-common";
       import secrets from "oci-secrets";
       const provider = await common.ResourcePrincipalAuthenticationDetailsProvider.builder();
       const client = new secrets.SecretsClient({ authenticationDetailsProvider: provider });
       const read = async (secretId) => {
         const { secretBundle } = await client.getSecretBundle({ secretId });
         return Buffer.from(secretBundle.secretBundleContent.content, "base64").toString("utf8");
       };
       secretCache = {
         privateKeyPem: (await read(env.OCI_PRIVATE_KEY_SECRET_OCID)).replace(/\\n/g, "\n"),
         keyFingerprint: (await read(env.OCI_KEY_FINGERPRINT_SECRET_OCID)).trim(),
       };
       return secretCache;

     전제: 함수가 속한 dynamic group 에 "read secret-bundles" policy 필요
     (docs/oci/functions-gateway-vault.md §2). 권한이 없으면 SDK 가 401/404 를
     던지고 아래 호출부가 5xx + detail 로 변환한다(체크리스트 §4-6 스모크:
     명확한 오류 → 클라 mock/규칙 폴백 확인). */
  const err = new Error("Vault secret fetch not implemented — func.js TODO(oci-sdk) 블록 참조");
  err.notImplemented = true;
  throw err;
}

/* ---- 응답 헬퍼 ----
   API Gateway(http) 경유 시 ctx.httpGateway 로 실제 HTTP 상태코드를 지정한다.
   fn invoke(CLI) 직호출 시에는 본문의 error 키 유무로 성공/실패를 구분. */
function respond(ctx, status, body) {
  const hg = ctx?.httpGateway;
  if (hg) {
    hg.statusCode = status;
    hg.setResponseHeader("Content-Type", "application/json");
  }
  return body;
}

fdk.handle(async (input, ctx) => {
  const env = process.env; // fn config 값은 함수 env 로 노출된다

  // 본문 파싱 + 크기 가드 — FDK 기본 inputMode 는 json(객체)이지만 문자열도 방어
  let parsed;
  try { parsed = typeof input === "string" ? JSON.parse(input || "{}") : (input || {}); }
  catch { return respond(ctx, 400, { error: "invalid JSON body" }); }
  if (Buffer.byteLength(JSON.stringify(parsed), "utf8") > MAX_BODY_BYTES) {
    return respond(ctx, 413, { error: "request body too large" });
  }

  const resolved = resolveVariantModel(env, parsed.variant || "gemini");
  if (!resolved) return respond(ctx, 400, { error: "unknown variant" });

  // env 미설정 → 501 { error, missing } — 클라이언트가 mock 으로 폴백할 수 있게
  const missing = [...STATIC_ENV, ...SECRET_ENV].filter((k) => !env[k]).concat(resolved.missing);
  if (missing.length) return respond(ctx, 501, { error: "OCI not configured", missing });

  // Vault 에서 서명 재료 확보 — 실패 시 비밀 에코 없이 상태+요지만(§8-4 마스킹 동일)
  let vault;
  try {
    vault = await getVaultSecrets(env);
  } catch (e) {
    const status = e?.notImplemented ? 501 : 502; // 미구현=501, 권한/네트워크=502
    return respond(ctx, status, { error: "Vault secret unavailable", detail: String(e?.message || e) });
  }

  const { modelId, apiFormat } = resolved;
  const payload = JSON.stringify(ociChatBody({
    compartmentId: env.OCI_COMPARTMENT_OCID, modelId,
    apiFormat, system: parsed.system, user: parsed.user,
  }));

  const host = `inference.generativeai.${env.OCI_REGION}.oci.oraclecloud.com`;
  const date = new Date().toUTCString();
  const bodyHash = bodySha256(payload);
  const contentLength = String(Buffer.byteLength(payload));
  const signingString = buildSigningString({
    method: "POST", path: CHAT_PATH, host, date, bodyHash, contentType: "application/json", contentLength,
  });
  const keyId = `${env.OCI_TENANCY_OCID}/${env.OCI_USER_OCID}/${vault.keyFingerprint}`;

  let signature;
  try {
    signature = signString(vault.privateKeyPem, signingString);
  } catch (e) {
    return respond(ctx, 500, { error: "OCI signing failed", detail: String(e?.message || e) });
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
      // 오류 마스킹(§8-4): OCI 오류 code 만 — 원문 message 에 실 모델 ID·OCID 가
      // 담길 수 있어 클라 에코 금지(원문은 함수 로그로만). Vercel 판과 동일 원칙.
      console.warn(`[fn oci-genai] inference ${r.status}: ${raw.slice(0, 500)}`);
      let code = "";
      try { code = JSON.parse(raw)?.code || ""; } catch { /* 비 JSON 오류면 코드 없음 */ }
      return respond(ctx, r.status, { error: "OCI inference error", status: r.status, code });
    }
    return respond(ctx, 200, { text: extractText(JSON.parse(raw), apiFormat) });
  } catch (e) {
    console.warn(`[fn oci-genai] fetch failed: ${String(e?.message || e).slice(0, 300)}`);
    return respond(ctx, 502, { error: "OCI proxy fetch failed" });
  }
});
