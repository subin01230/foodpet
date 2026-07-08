/* _http-guard 유닛 테스트 — origin allowlist(opt-in)·오류 마스킹 (검증 지적 §8-4) */
import { test } from "node:test";
import assert from "node:assert/strict";
import { originAllowed, maskUpstreamError } from "./_http-guard.js";

const reqWith = (origin) => ({ headers: origin ? { origin } : {} });

test("originAllowed: ALLOWED_ORIGINS 미설정 → 항상 허용(데모 무중단, 회귀 없음)", () => {
  assert.equal(originAllowed(reqWith("https://evil.example"), {}), true);
  assert.equal(originAllowed(reqWith(null), {}), true);
});

test("originAllowed: 설정 시 allowlist 대조, Origin 없는 요청은 통과(한계 명시)", () => {
  const env = { ALLOWED_ORIGINS: "https://foodpet-murex.vercel.app, https://foo.dev" };
  assert.equal(originAllowed(reqWith("https://foodpet-murex.vercel.app"), env), true);
  assert.equal(originAllowed(reqWith("https://foo.dev"), env), true);
  assert.equal(originAllowed(reqWith("https://evil.example"), env), false); // 교차 출처 차단
  assert.equal(originAllowed(reqWith(null), env), true); // curl·서버-서버(한계: 플랫폼 레이트리밋 필요)
});

test("maskUpstreamError: code 필드만 화이트리스트, 원문 message 는 버림", () => {
  assert.deepEqual(maskUpstreamError('{"code":"NotAuthorizedOrNotFound","message":"model ocid1... not found"}'), { code: "NotAuthorizedOrNotFound" });
  assert.deepEqual(maskUpstreamError("<html>500</html>"), { code: "" }); // 비 JSON → 코드 없음
});
