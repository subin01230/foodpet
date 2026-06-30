/* ============================================================================
   /api/nutrition — 식약처 식품영양성분 OpenAPI 프록시 (Vercel 서버리스 함수)
   ----------------------------------------------------------------------------
   목적: data.go.kr 인증키를 클라이언트 번들에 노출하지 않는다 + CORS 회피(동일출처).
     · 클라(nutritionApi)는 GET /api/nutrition?foodNm=떡볶이&numOfRows=5 로 호출
     · 이 함수가 서버측 NUTRITION_API_KEY 를 붙여 data.go.kr 로 포워딩
   보안: foodNm 길이 제한, GET 만, 키는 서버 환경변수(VITE_ 접두사 없음 → 미인라인).
   환경변수(Vercel): NUTRITION_API_KEY (서버 전용, 필수)
============================================================================ */
// 식약처 식품영양성분DB(FoodNtrCpntDbInfo02) — 음식+가공식품 종합, 검색 커버리지 최대.
// (통합표준 tn_pubr 는 총건수는 크나 가공식품 검색이 빈약해 부적합 → 이쪽으로 대체)
const NUT_BASE = "https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo02/getFoodNtrCpntDbInq02";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "GET only" });
    return;
  }
  const key = process.env.NUTRITION_API_KEY;
  if (!key) {
    res.status(500).json({ error: "NUTRITION_API_KEY not configured" });
    return;
  }
  const foodNm = String(req.query.foodNm || "").trim().slice(0, 40);
  if (!foodNm) {
    res.status(400).json({ error: "foodNm required" });
    return;
  }
  const numOfRows = String(req.query.numOfRows || "5").replace(/\D/g, "").slice(0, 2) || "5";

  // 클라는 foodNm 으로 보내고, 식약처 API 파라미터는 FOOD_NM_KR 이므로 여기서 변환.
  const url = `${NUT_BASE}?serviceKey=${encodeURIComponent(key)}&pageNo=1`
    + `&numOfRows=${numOfRows}&type=json&FOOD_NM_KR=${encodeURIComponent(foodNm)}`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": "foodpet/1.0" } });
    const text = await r.text();
    res.status(r.status)
      .setHeader("Content-Type", "application/json")
      .setHeader("Cache-Control", "public, max-age=86400") // 영양값은 거의 불변 → 1일 캐시
      .send(text);
  } catch (e) {
    res.status(502).json({ error: "proxy fetch failed", detail: String(e?.message || e) });
  }
}
