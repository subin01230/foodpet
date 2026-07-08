/* ============================================================================
   /api/vector-search — ADB Vector Search 프록시 skeleton (Vercel 서버리스 함수)
   ----------------------------------------------------------------------------
   목적: "기분+상황+회피 조건" 자연어 질의를 임베딩으로 바꿔 OCI Autonomous DB
   (23ai VECTOR 컬럼)에서 의미 유사 메뉴를 찾는 확장 경로(구현계획서 P2-3).
   클라가 { query, topK } 를 POST 하면 [{ menuId, score }] 후보 목록을 돌려준다.

   ── 계약 (필수 — 체크리스트 §3-3) ─────────────────────────────────────────
   검색 결과는 추천 후보 생성의 "보조 신호"로만 사용한다. 안전 필터·알레르기
   필터는 결과 수신 후 반드시 재적용한다(체크리스트 §3-3) — 벡터 유사도는
   안전성을 보장하지 않는다. 실패/미설정 시 클라는 기존 rule/Gemini/OCI rerank
   경로를 그대로 유지한다(이 프록시는 있으면 좋고 없어도 되는 가산 신호).

   ── 왜 지금은 skeleton 인가 ───────────────────────────────────────────────
   현 카탈로그는 109개 메뉴 — 벡터 검색은 과투자(구현계획서 원칙). 메뉴 풀이
   커질 때를 대비한 "확장 설계 자리"만 잡아 두고, 임베딩·ORDS SQL 호출은
   TODO 로 남긴다. env 미설정이면 501 { error, missing } (oci-genai.js 동일
   패턴) → 클라 폴백 트리거.

   ── 처리 흐름 (구현 시) ──────────────────────────────────────────────────
     ① query → 임베딩: OCI GenAI embedText (OCI_EMBEDDING_MODEL_ID)      [TODO]
     ② ADB 검색: ORDS SQL endpoint 로 VECTOR_DISTANCE 질의               [TODO]
        SELECT menu_id, VECTOR_DISTANCE(embedding, :qvec, COSINE) AS score
          FROM <OCI_VECTOR_TABLE>
         ORDER BY score FETCH APPROX FIRST :topK ROWS ONLY
     ③ menu_id + score 목록 반환: { results: [{ menuId, score }] }
        (요기요 원본 매핑 외부키는 IP 정책 확인 전까지 반입 금지 — menu_id 만)

   필요 환경변수 (Vercel, 전부 서버 전용 — VITE_ 접두사 없음 → 번들 미노출):
     OCI_ADB_ORDS_BASE_URL      ADB ORDS 베이스 URL (예: https://<adb>.oraclecloudapps.com/ords/<schema>)
     OCI_ADB_ORDS_CLIENT_ID     ORDS OAuth2 client_credentials 클라이언트 ID
     OCI_ADB_ORDS_CLIENT_SECRET ORDS OAuth2 클라이언트 시크릿
     OCI_EMBEDDING_MODEL_ID     OCI GenAI 임베딩 모델 OCID
     OCI_VECTOR_TABLE           벡터 테이블명 (선택, 기본 FOODPET_MENU_EMBEDDING)
============================================================================ */

import { originAllowed } from "./_http-guard.js";

const MAX_BODY_BYTES = 64 * 1024; // 요청 본문 상한 — oci-genai.js 와 동일(§8-4)
const MAX_TOP_K = 20;             // 후보는 보조 신호 — 상한을 좁게 유지
const DEFAULT_VECTOR_TABLE = "FOODPET_MENU_EMBEDDING";
const REQUIRED_ENV = [
  "OCI_ADB_ORDS_BASE_URL",
  "OCI_ADB_ORDS_CLIENT_ID",
  "OCI_ADB_ORDS_CLIENT_SECRET",
  "OCI_EMBEDDING_MODEL_ID",
];

/* topK 정규화 — 숫자 아님/미지정 → 10, 범위는 1..MAX_TOP_K 로 클램프. */
export function clampTopK(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 10;
  return Math.min(MAX_TOP_K, Math.max(1, Math.trunc(n)));
}

/* 테이블명은 SQL 에 바인딩 불가(식별자) → env 값을 식별자 패턴으로 화이트리스트.
   위반 시 null (호출부가 500) — env 오설정이 SQL 주입 경로가 되지 않게. */
export function resolveVectorTable(env) {
  const name = env.OCI_VECTOR_TABLE || DEFAULT_VECTOR_TABLE;
  return /^[A-Za-z][A-Za-z0-9_$]{0,127}$/.test(name) ? name : null;
}

/* ① query → 임베딩 벡터 (TODO)
   OCI GenAI embedText 호출: POST /20231130/actions/embedText
   { compartmentId, servingMode:{ modelId: OCI_EMBEDDING_MODEL_ID }, inputs:[query] }
   서명은 oci-genai.js 의 draft-cavage 유틸(bodySha256/buildSigningString/…)을
   재사용할 것. 구현 전에는 null 반환 → 호출부가 501. */
async function embedQuery(_env, _query) {
  return null; // TODO(P2-3): OCI GenAI 임베딩 호출
}

/* ② ADB VECTOR_DISTANCE 검색 (TODO)
   ORDS SQL endpoint: POST {OCI_ADB_ORDS_BASE_URL}/_/sql
   인증: {base}/oauth/token 에 client_credentials 로 토큰 발급 후 Bearer.
   위 파일 머리의 SELECT 를 :qvec/:topK 바인딩으로 실행하고
   [{ menuId, score }] 로 정규화해 반환. 구현 전에는 null → 호출부가 501. */
async function searchVectors(_env, _table, _queryVector, _topK) {
  return null; // TODO(P2-3): ORDS SQL 호출 + 결과 정규화
}

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }
  if (!originAllowed(req)) { res.status(403).json({ error: "origin not allowed" }); return; }
  const env = process.env;

  // 본문 파싱 + 크기 가드 — oci-genai.js 와 동일(문자열/객체 양쪽 수용)
  const rawBody = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    res.status(413).json({ error: "request body too large" }); return;
  }
  let input;
  try { input = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}); }
  catch { res.status(400).json({ error: "invalid JSON body" }); return; }

  const query = typeof input.query === "string" ? input.query.trim() : "";
  if (!query) { res.status(400).json({ error: "query (non-empty string) required" }); return; }
  const topK = clampTopK(input.topK);

  const missing = REQUIRED_ENV.filter((k) => !env[k]);
  if (missing.length) {
    res.status(501).json({ error: "Vector Search not configured", missing }); return;
  }

  const table = resolveVectorTable(env);
  if (!table) { res.status(500).json({ error: "invalid OCI_VECTOR_TABLE name" }); return; }

  try {
    // ① 임베딩 → ② 벡터 검색 → ③ 후보 반환 (각 단계 미구현이면 501 → 클라 폴백)
    const queryVector = await embedQuery(env, query);
    if (!queryVector) {
      res.status(501).json({ error: "vector search not implemented (embedding TODO)" }); return;
    }
    const results = await searchVectors(env, table, queryVector, topK);
    if (!results) {
      res.status(501).json({ error: "vector search not implemented (ORDS query TODO)" }); return;
    }
    // ⚠️ 계약: 이 목록은 후보 "보조 신호" — 안전·알레르기 필터는 클라가 재적용(§3-3)
    res.status(200).json({ results, topK });
  } catch (e) {
    // 오류 마스킹(§8-4) — 원문은 서버 로그로만, 클라엔 일반 메시지(다른 프록시와 일관)
    console.warn(`[vector-search] proxy error: ${String(e?.message || e).slice(0, 300)}`);
    res.status(502).json({ error: "vector search proxy failed" });
  }
}
