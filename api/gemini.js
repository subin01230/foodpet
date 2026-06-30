/* ============================================================================
   /api/gemini — Gemini API 프록시 (Vercel 서버리스 함수)
   ----------------------------------------------------------------------------
   목적: API 키를 클라이언트 번들에 노출하지 않는다.
     · 클라이언트(geminiClient)는 VITE_GEMINI_PROXY(=/api/gemini) 가 설정되면
       POST /api/gemini?model={model} 로 (키 없이) 호출한다.
     · 이 함수가 서버측 환경변수 GEMINI_API_KEY 를 붙여 Google 로 포워딩한다.
       → 키는 서버에만 존재(VITE_ 접두사 없음 = 번들 미인라인).
   보안: model 은 gemini-* 패턴만 허용(임의 경로 오픈릴레이 방지), POST 만 허용.
   환경변수(Vercel):
     · GEMINI_API_KEY   (서버 전용, 필수)
     · VITE_GEMINI_PROXY=/api/gemini  (빌드시 클라가 이 경로를 쓰도록)
============================================================================ */
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST only" });
    return;
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    res.status(500).json({ error: "GEMINI_API_KEY not configured" });
    return;
  }
  const model = String(req.query.model || "");
  if (!/^gemini-[\w.-]+$/.test(model)) {
    res.status(400).json({ error: "invalid or missing model" });
    return;
  }

  const url = `${GEMINI_BASE}/models/${model}:generateContent?key=${key}`;
  try {
    // Vercel 은 application/json 본문을 req.body(객체)로 파싱한다. 문자열도 방어적으로 처리.
    const body = typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {});
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    const text = await r.text();
    res.status(r.status).setHeader("Content-Type", "application/json").send(text);
  } catch (e) {
    res.status(502).json({ error: "proxy fetch failed", detail: String(e?.message || e) });
  }
}
