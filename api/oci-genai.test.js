import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  bodySha256, buildSigningString, signString, authHeader, SIGNED_HEADERS,
  ociChatBody, extractText, resolveVariantModel,
} from "./oci-genai.js";

test("resolveVariantModel: variant→env 매핑, 레거시 폴백, 부분 실패 격리(계획서 §11)", () => {
  const env = { OCI_GENAI_MODEL_ID_GEMINI: "g", OCI_GENAI_MODEL_ID_COHERE: "c" };
  assert.deepEqual(resolveVariantModel(env, "gemini"), { modelId: "g", apiFormat: "GENERIC", missing: [] });
  assert.deepEqual(resolveVariantModel(env, "cohere"), { modelId: "c", apiFormat: "COHERE", missing: [] });
  assert.equal(resolveVariantModel(env).modelId, "g"); // variant 생략 = gemini(구 클라 하위호환)
  assert.equal(resolveVariantModel({ OCI_GENAI_MODEL_ID: "legacy" }, "gemini").modelId, "legacy"); // 레거시 인정
  // cohere env 미설정 → cohere 만 missing (gemini 경로 무영향 = 부분 실패 격리)
  assert.deepEqual(resolveVariantModel({ OCI_GENAI_MODEL_ID_GEMINI: "g" }, "cohere").missing, ["OCI_GENAI_MODEL_ID_COHERE"]);
  assert.equal(resolveVariantModel(env, "unknown"), null); // 미지 variant → 호출부 400
  // 레거시 API_FORMAT 오버라이드는 gemini variant 한정
  assert.equal(resolveVariantModel({ OCI_GENAI_MODEL_ID_GEMINI: "g", OCI_GENAI_API_FORMAT: "COHERE" }, "gemini").apiFormat, "COHERE");
  assert.equal(resolveVariantModel({ ...env, OCI_GENAI_API_FORMAT: "GENERIC" }, "cohere").apiFormat, "COHERE");
});

test("bodySha256: 본문의 base64 SHA-256", () => {
  const b = JSON.stringify({ a: 1 });
  assert.equal(bodySha256(b), crypto.createHash("sha256").update(b).digest("base64"));
});

test("buildSigningString: draft-cavage 순서·형식 정확", () => {
  const s = buildSigningString({
    method: "POST", path: "/20231130/actions/chat", host: "h", date: "D",
    bodyHash: "B", contentType: "application/json", contentLength: "10",
  });
  assert.equal(
    s,
    "(request-target): post /20231130/actions/chat\nhost: h\ndate: D\nx-content-sha256: B\ncontent-type: application/json\ncontent-length: 10"
  );
});

test("signString + authHeader: RSA-SHA256 서명이 공개키로 검증된다", () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs1", format: "pem" });
  const signingString = "(request-target): post /x\nhost: h";
  const sig = signString(pem, signingString);
  const ok = crypto.createVerify("RSA-SHA256").update(signingString).verify(publicKey, Buffer.from(sig, "base64"));
  assert.equal(ok, true, "서명이 공개키로 검증되어야 함");

  const h = authHeader({ keyId: "TEN/USR/FP", signature: sig });
  assert.match(h, /^Signature version="1",keyId="TEN\/USR\/FP",algorithm="rsa-sha256",/);
  assert.ok(h.includes(`headers="${SIGNED_HEADERS}"`));
  assert.ok(h.includes(`signature="${sig}"`));
});

test("ociChatBody: GENERIC=messages, COHERE=message, system 은 user 앞에 결합", () => {
  const g = ociChatBody({ compartmentId: "c", modelId: "m", apiFormat: "GENERIC", system: "S", user: "U" });
  assert.equal(g.servingMode.servingType, "ON_DEMAND");
  assert.equal(g.servingMode.modelId, "m");
  assert.equal(g.chatRequest.apiFormat, "GENERIC");
  assert.equal(g.chatRequest.messages[0].content[0].text, "S\n\nU");
  assert.equal(g.chatRequest.isStream, false);

  const c = ociChatBody({ compartmentId: "c", modelId: "m", apiFormat: "COHERE", system: "", user: "U" });
  assert.equal(c.chatRequest.apiFormat, "COHERE");
  assert.equal(c.chatRequest.message, "U");
});

test("extractText: GENERIC=choices 텍스트 연결, COHERE=text, 빈 응답=''", () => {
  const g = { chatResponse: { apiFormat: "GENERIC", choices: [{ message: { content: [{ type: "TEXT", text: "hi" }, { type: "TEXT", text: "!" }] } }] } };
  assert.equal(extractText(g, "GENERIC"), "hi!");
  assert.equal(extractText({ chatResponse: { apiFormat: "COHERE", text: "yo" } }, "COHERE"), "yo");
  assert.equal(extractText({}, "GENERIC"), "");
});
