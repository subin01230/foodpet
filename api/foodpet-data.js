/* ============================================================================
   /api/foodpet-data — ADB ORDS REST 프록시 (Vercel 서버리스 함수, 계획서 P1-2)
   ----------------------------------------------------------------------------
   목적: OCI Autonomous Database 의 ORDS 는 OAuth2 클라이언트 자격이 필요해
   브라우저에서 직접 호출할 수 없다(시크릿 노출). 클라 어댑터가
   GET /api/foodpet-data?resource=enrichment 로 요청하면 이 함수가 토큰 발급 →
   v_menu_enrichment 뷰 조회 후 ORDS 표준 응답의 { items } 를 그대로 돌려준다.

   재정리 개정판(개정안 §8-4/§10-3): ADB 는 커머스(가게·메뉴·주문)를 소유하지
   않는다 — 이 프록시가 노출하는 것은 "의미화 보강" 뷰 하나뿐이다(검수 승인된
   감성 태그 + 영양·알레르겐, menu_id 단위). 커머스는 클라가 mock/요기요에서 읽는다.

   ※ 행 그룹핑(menu×tag 행 → 메뉴별 보강 객체)은 여기서 하지 않는다.
     "데이터가 어디서 오는지"를 감추는 건 클라 어댑터(ociDbSource.js)의 몫이고,
     이 프록시는 인증·마스킹·패스스루만 담당한다(관심사 분리).
     approved-only 규칙은 뷰 정의가 강제한다(비즈니스 로직 반입 금지 원칙 유지).

   OAuth2 (Client Credentials — Gemini 독립검토 지적 반영: 토큰 발급 명세 명시):
     · POST {BASE_URL}/oauth/token, Authorization: Basic base64(id:secret),
       body: grant_type=client_credentials → { access_token, expires_in }
     · access_token 은 모듈 스코프 캐시(서버리스 웜 인스턴스 간 재사용),
       만료 60초 전 선제 갱신 — 경계 시각 요청이 만료 토큰으로 401 나는 것 방지.

   필요 환경변수 (Vercel, 전부 서버 전용 — VITE_ 접두사 없음 → 번들 미노출):
     OCI_ADB_ORDS_BASE_URL   (예: https://<hash>-<db>.adb.<region>.oraclecloudapps.com/ords)
     OCI_ADB_ORDS_CLIENT_ID / OCI_ADB_ORDS_CLIENT_SECRET (ORDS OAuth 클라이언트)
     OCI_ADB_SCHEMA          (선택, 기본 'FOODPET' — URL 경로엔 소문자로)
   셋 미설정 → 501 { error, missing } (oci-genai 와 동일 패턴, 클라가 mock 폴백).

   가드: 업스트림 오류 detail 200자 마스킹, 타임아웃 8초(AbortController).
============================================================================ */

import { originAllowed, maskUpstreamError } from "./_http-guard.js";

const REQUIRED_ENV = [
  "OCI_ADB_ORDS_BASE_URL", "OCI_ADB_ORDS_CLIENT_ID", "OCI_ADB_ORDS_CLIENT_SECRET",
];
const UPSTREAM_TIMEOUT_MS = 8_000;      // ORDS 응답 대기 상한 — Vercel 함수 기본 10초 안쪽
const TOKEN_REFRESH_MARGIN_MS = 60_000; // 만료 60초 전 선제 갱신
const PAGE_LIMIT = 2000;                // ORDS 기본 25행 절단 방지 — 보강 뷰(menu×tag ≈ 1,000+행) 수용
// 식별자(스키마명)는 SQL/URL 바인딩 불가 → env 값을 패턴 화이트리스트(vector-search 와 동일 원칙).
const IDENT_RE = /^[A-Za-z][A-Za-z0-9_$]{0,127}$/;

/* resource 별칭 → ORDS 객체. 이 맵이 곧 허용 목록(그 외 400).
   재정리 개정판(§8-4): 커머스(foods/shops/orders)는 ADB 소유가 아니므로 리소스에서
   제거 — 프록시는 의미화 보강 뷰 하나만 노출한다. approved-only 필터는 뷰 정의가
   강제하므로(v_menu_enrichment, ddl.sql §8) 여기서 q= 재필터하지 않는다. */
export const RESOURCE_TABLE = {
  enrichment: "v_menu_enrichment",
};

/* {BASE_URL}/{schema 소문자}/{object}/?limit=... — BASE_URL 꼬리 슬래시는 흡수.
   ⚠️ 스키마명은 식별자 검증 통과분만(그 외 null → 호출부 500). limit 로 기본
   25행 페이지 절단을 막는다. 뷰는 행 단위가 (menu × approved tag)라 카탈로그
   (~500 메뉴 × 평균 2태그 ≈ 1,000+행) 대비 넉넉하게 2000. */
export function buildResourceUrl(env, resource) {
  const rawSchema = env.OCI_ADB_SCHEMA || "FOODPET";
  if (!IDENT_RE.test(rawSchema)) return null;
  const base = env.OCI_ADB_ORDS_BASE_URL.replace(/\/+$/, "");
  const schema = rawSchema.toLowerCase();
  return `${base}/${schema}/${RESOURCE_TABLE[resource]}/?limit=${PAGE_LIMIT}`;
}

/* ---- OAuth2 토큰 (모듈 스코프 캐시) ----
   서버리스 웜 인스턴스가 살아있는 동안 재사용된다. 콜드 스타트면 캐시가 비어
   첫 요청이 토큰을 새로 받는다(정상). 테스트를 위해 fetch/now 주입 가능. */
let tokenCache = { token: null, expiresAt: 0 };

export function resetTokenCache() {
  tokenCache = { token: null, expiresAt: 0 };
}

export async function getAccessToken(env, { fetchImpl = fetch, now = Date.now } = {}) {
  const t = now();
  if (tokenCache.token && t < tokenCache.expiresAt - TOKEN_REFRESH_MARGIN_MS) {
    return tokenCache.token;
  }
  const base = env.OCI_ADB_ORDS_BASE_URL.replace(/\/+$/, "");
  const basic = Buffer.from(
    `${env.OCI_ADB_ORDS_CLIENT_ID}:${env.OCI_ADB_ORDS_CLIENT_SECRET}`, "utf8",
  ).toString("base64");
  const r = await fetchImpl(`${base}/oauth/token`, {
    method: "POST",
    headers: {
      authorization: `Basic ${basic}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const raw = await r.text();
  if (!r.ok) {
    // 원문은 호출부가 서버 로그로만 남긴다(클라 에코 금지) — status 만 부착.
    const err = new Error(`ORDS token error ${r.status}: ${raw.slice(0, 300)}`);
    err.status = r.status;
    throw err;
  }
  let json;
  try { json = JSON.parse(raw); }
  catch { throw new Error("ORDS token response is not JSON"); }
  if (!json.access_token) throw new Error("ORDS token response missing access_token");
  tokenCache = {
    token: json.access_token,
    expiresAt: t + (Number(json.expires_in) || 0) * 1000,
  };
  return tokenCache.token;
}

/* 업스트림 fetch 에 8초 타임아웃 — 응답이 늦으면 abort 해서 함수가 매달리지 않게. */
function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  return fetch(url, { ...options, signal: controller.signal })
    .finally(() => clearTimeout(timer));
}

export default async function handler(req, res) {
  if (req.method !== "GET") { res.status(405).json({ error: "GET only" }); return; }
  if (!originAllowed(req)) { res.status(403).json({ error: "origin not allowed" }); return; }
  const env = process.env;

  const resource = typeof req.query?.resource === "string" ? req.query.resource : "";
  if (!RESOURCE_TABLE[resource]) {
    res.status(400).json({ error: "resource must be: enrichment" });
    return;
  }

  const missing = REQUIRED_ENV.filter((k) => !env[k]);
  if (missing.length) {
    res.status(501).json({ error: "ADB not configured", missing });
    return;
  }

  const url = buildResourceUrl(env, resource);
  if (!url) { res.status(500).json({ error: "invalid OCI_ADB_SCHEMA name" }); return; }

  let token;
  try {
    token = await getAccessToken(env, { fetchImpl: fetchWithTimeout });
  } catch (e) {
    if (e?.name === "AbortError") { res.status(504).json({ error: "ORDS token timeout" }); return; }
    console.warn(`[foodpet-data] token error: ${String(e?.message || e).slice(0, 300)}`);
    res.status(502).json({ error: "ORDS token fetch failed" }); // 원문 detail 에코 금지(마스킹)
    return;
  }

  try {
    const r = await fetchWithTimeout(url, {
      headers: { authorization: `Bearer ${token}`, accept: "application/json" },
    });
    const raw = await r.text();
    if (!r.ok) {
      console.warn(`[foodpet-data] ORDS ${r.status}: ${raw.slice(0, 500)}`);
      const { code } = maskUpstreamError(raw); // code 만 화이트리스트, 원문 message 는 서버 로그로만
      res.status(r.status).json({ error: "ORDS query error", status: r.status, code });
      return;
    }
    // ORDS 표준 응답 { items: [...], hasMore, ... } 중 items 만 그대로 패스스루.
    // 행 → 앱 스키마 매핑은 클라 어댑터(dataSource.js) 몫 — 여기서 가공하지 않는다.
    const json = JSON.parse(raw);
    // limit=500 초과분(hasMore)은 스캐폴드 범위 밖 — 조용한 절단 대신 로그로 남긴다.
    if (json?.hasMore) console.warn(`[foodpet-data] ${resource}: hasMore=true — limit=${PAGE_LIMIT} 초과분 미포함(페이징 필요)`);
    res.status(200).json({ items: Array.isArray(json?.items) ? json.items : [] });
  } catch (e) {
    if (e?.name === "AbortError") { res.status(504).json({ error: "ORDS upstream timeout" }); return; }
    console.warn(`[foodpet-data] proxy error: ${String(e?.message || e).slice(0, 300)}`);
    res.status(502).json({ error: "ORDS proxy fetch failed" }); // 원문 detail 에코 금지
  }
}
