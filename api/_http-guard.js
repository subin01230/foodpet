/* ============================================================================
   _http-guard — API 프록시 공통 가드 (구현계획서 §8-4 채택: origin allowlist·오류 마스킹)
   ----------------------------------------------------------------------------
   3개 프록시(oci-genai / foodpet-data / vector-search)가 공유한다.
   ▸ 파일명 언더스코어: Vercel 은 api/_*.js 를 엔드포인트로 배포하지 않는다(순수 모듈).

   1) originAllowed(req): 브라우저 교차 출처 남용 차단.
      · ALLOWED_ORIGINS(env, 콤마구분) 미설정 → true (데모 무중단, 현행 동작 유지).
      · 설정 시: Origin 헤더가 있으면 allowlist 대조, 없으면(같은 출처 내비게이션·
        서버-서버·curl) 통과. ⚠️ Origin 없는 curl 남용까지 막으려면 플랫폼 레벨
        레이트리밋/WAF 가 필요하다(스캐폴드 한계 — docs/oci 문서에 명시).
   2) maskUpstreamError(raw): 업스트림 오류 본문에서 code 필드만 화이트리스트 추출.
      · 실 모델 ID·compartment OCID 등이 담긴 원문 message 를 클라에 에코하지 않는다
        (이원 모델의 "실 모델 ID 서버 은닉" 계약을 오류 경로에서도 유지).
      · 원문은 호출부가 console 으로만 남긴다(서버 로그).
============================================================================ */

/* env.ALLOWED_ORIGINS 파싱 — 콤마구분, 공백 제거, 빈값 제외. 미설정이면 null. */
function parseAllowed(env) {
  const raw = env.ALLOWED_ORIGINS;
  if (!raw || !raw.trim()) return null;
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

export function originAllowed(req, env = process.env) {
  const allow = parseAllowed(env);
  if (!allow) return true; // 미설정 = 제한 없음(데모 기본, 회귀 없음)
  const origin = req.headers?.origin || req.headers?.Origin;
  if (!origin) return true; // Origin 없는 요청(같은 출처·서버·curl)은 통과 — 위 주석의 한계
  return allow.includes(origin);
}

/* 업스트림 오류 원문(JSON 문자열 가정) → { code } 만. 파싱 실패 시 code 없음.
   호출부는 { error, status, code } 만 클라에 반환하고 detail 원문은 버린다. */
export function maskUpstreamError(raw) {
  try {
    const j = JSON.parse(raw);
    const code = typeof j?.code === "string" ? j.code : "";
    return { code };
  } catch {
    return { code: "" };
  }
}
