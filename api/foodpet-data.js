/* ============================================================================
   /api/foodpet-data — ADB ORDS REST 프록시 (Vercel 서버리스 함수, 계획서 P1-2)
   ----------------------------------------------------------------------------
   목적: OCI Autonomous Database 의 ORDS AutoREST 는 OAuth2 클라이언트 자격이
   필요해 브라우저에서 직접 호출할 수 없다(시크릿 노출). 클라 어댑터가
   GET /api/foodpet-data?resource=foods|shops|orders 로 요청하면 이 함수가
   토큰 발급 → 해당 테이블 조회 후 ORDS 표준 응답의 { items } 를 그대로 돌려준다.

   ※ 스키마 매핑(ORDS 행 → 앱 Food/Shop/Order 모양)은 여기서 하지 않는다.
     "데이터가 어디서 오는지"를 감추는 건 클라 어댑터(dataSource.js)의 몫이고,
     이 프록시는 인증·필터·마스킹만 담당한다(관심사 분리).

   설계 근거(구현계획서 원칙):
     · ADB/APEX 는 "버릴 수 있는 검수 콘솔" — 비즈니스 로직 반입 금지.
       그래서 이 프록시도 review_status='approved' 필터(q=) + 패스스루가 전부다.
     · 요기요 원본 매핑 외부키 최소화 — 테이블 3개(menu/shop/order_meta)만 노출.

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

const REQUIRED_ENV = [
  "OCI_ADB_ORDS_BASE_URL", "OCI_ADB_ORDS_CLIENT_ID", "OCI_ADB_ORDS_CLIENT_SECRET",
];
const UPSTREAM_TIMEOUT_MS = 8_000;      // ORDS 응답 대기 상한 — Vercel 함수 기본 10초 안쪽
const TOKEN_REFRESH_MARGIN_MS = 60_000; // 만료 60초 전 선제 갱신
const DETAIL_MAX_CHARS = 200;           // 오류 detail 마스킹 — 업스트림 원문 장문 에코 금지

/* resource 별칭 → ORDS AutoREST 테이블. 이 맵이 곧 허용 목록(그 외 400). */
export const RESOURCE_TABLE = {
  foods: "foodpet_menu",
  shops: "foodpet_shop",
  orders: "foodpet_order_meta",
};

/* 검수 콘솔(APEX)에서 승인된 행만 통과 — ORDS 표준 q= 필터(JSON 조건식).
   세 테이블 모두 review_status 컬럼을 가진다(검수 대상이라는 뜻이므로). */
const APPROVED_FILTER = JSON.stringify({ review_status: "approved" });

/* {BASE_URL}/{schema 소문자}/{table}/?q=... — BASE_URL 꼬리 슬래시는 흡수. */
export function buildResourceUrl(env, resource) {
  const base = env.OCI_ADB_ORDS_BASE_URL.replace(/\/+$/, "");
  const schema = (env.OCI_ADB_SCHEMA || "FOODPET").toLowerCase();
  return `${base}/${schema}/${RESOURCE_TABLE[resource]}/?q=${encodeURIComponent(APPROVED_FILTER)}`;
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
    // 시크릿은 요청 헤더에만 있고 응답 본문엔 없지만, 그래도 detail 은 마스킹.
    const err = new Error(`ORDS token error ${r.status}: ${raw.slice(0, DETAIL_MAX_CHARS)}`);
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
  const env = process.env;

  const resource = typeof req.query?.resource === "string" ? req.query.resource : "";
  if (!RESOURCE_TABLE[resource]) {
    res.status(400).json({ error: "resource must be one of foods|shops|orders" });
    return;
  }

  const missing = REQUIRED_ENV.filter((k) => !env[k]);
  if (missing.length) {
    res.status(501).json({ error: "ADB not configured", missing });
    return;
  }

  let token;
  try {
    token = await getAccessToken(env, { fetchImpl: fetchWithTimeout });
  } catch (e) {
    const detail = String(e?.message || e).slice(0, DETAIL_MAX_CHARS);
    if (e?.name === "AbortError") { res.status(504).json({ error: "ORDS token timeout" }); return; }
    res.status(502).json({ error: "ORDS token fetch failed", detail });
    return;
  }

  try {
    const r = await fetchWithTimeout(buildResourceUrl(env, resource), {
      headers: { authorization: `Bearer ${token}`, accept: "application/json" },
    });
    const raw = await r.text();
    if (!r.ok) {
      // 오류 detail 마스킹 — ORDS 오류 요지만 200자, 원문 장문 에코 금지
      res.status(r.status).json({
        error: "ORDS query error", status: r.status, detail: raw.slice(0, DETAIL_MAX_CHARS),
      });
      return;
    }
    // ORDS 표준 응답 { items: [...], hasMore, ... } 중 items 만 그대로 패스스루.
    // 행 → 앱 스키마 매핑은 클라 어댑터(dataSource.js) 몫 — 여기서 가공하지 않는다.
    const json = JSON.parse(raw);
    res.status(200).json({ items: Array.isArray(json?.items) ? json.items : [] });
  } catch (e) {
    if (e?.name === "AbortError") { res.status(504).json({ error: "ORDS upstream timeout" }); return; }
    res.status(502).json({
      error: "ORDS proxy fetch failed",
      detail: String(e?.message || e).slice(0, DETAIL_MAX_CHARS),
    });
  }
}
