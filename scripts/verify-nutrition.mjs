/* ============================================================================
   verify-nutrition.mjs — 리졸버 초안 + Gemini 검증·보정 (실행: node scripts/verify-nutrition.mjs)
   ----------------------------------------------------------------------------
   입력: scripts/nutrition-resolved.json (resolve-nutrition.mjs 산출 초안)
   처리(Gemini 1회 배치 호출):
     · valid     — 매칭된 식약처 식품이 메뉴의 영양 대용으로 타당한가
     · betterTerm— 부적합/미해결 시 (음식)DB 에 있을 법한 더 정확한 짧은 검색어
     · portionG  — 그 메뉴 1인분 현실 중량(국물·밥 포함) → portion 추정 대체
   후처리: betterTerm 으로 API 재조회 → per100g 갱신 → per1인분 = per100g × portionG/100
   출력: scripts/nutrition-verified.json (최종) + 콘솔 before/after.
   ⚠ 키는 .env.local: NUTRITION_API_KEY, VITE_GEMINI_API_KEY. 자동초안+검증이며 최종 검수는 사람.
============================================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function envVal(name) {
  for (const f of [".env.local", ".env"]) {
    try {
      const m = fs.readFileSync(path.join(ROOT, f), "utf-8").match(new RegExp(`^${name}=(.+)$`, "m"));
      if (m) return m[1].trim();
    } catch { /* skip */ }
  }
  return process.env[name] || "";
}
const NKEY = envVal("NUTRITION_API_KEY");
const GKEY = envVal("VITE_GEMINI_API_KEY");
if (!NKEY) { console.error("NUTRITION_API_KEY 없음"); process.exit(1); }
if (!GKEY) { console.error("VITE_GEMINI_API_KEY 없음(Gemini 검증 불가)"); process.exit(1); }

const NUT_EP = "https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo02/getFoodNtrCpntDbInq02"; // 식약처 종합DB
const GEM_EP = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent";
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };

async function searchFood(foodNm) {
  const url = `${NUT_EP}?serviceKey=${encodeURIComponent(NKEY)}&pageNo=1&numOfRows=5&type=json&FOOD_NM_KR=${encodeURIComponent(foodNm)}`;
  const d = await (await fetch(url, { headers: { "User-Agent": "foodpet/1.0" } })).json();
  const body = d?.body ?? {};
  let items = body.items; if (items && !Array.isArray(items)) items = items.item;
  items = Array.isArray(items) ? items : (items ? [items] : []);
  return { total: Number(body.totalCount || 0), items };
}
const pickItem = (items) => items.find((it) => String(it.DB_GRP_NM || "").includes("음식")) || items[0];
// 식약처 AMT_NUM: 1=kcal 3=단백 4=지방 6=탄수 7=당류 8=식이섬유 13=나트륨
const mapFields = (it) => ({ kcal: num(it.AMT_NUM1), carbs: num(it.AMT_NUM6), protein: num(it.AMT_NUM3),
  fat: num(it.AMT_NUM4), sodium: num(it.AMT_NUM13), sugar: num(it.AMT_NUM7), fiber: num(it.AMT_NUM8) });
const weightOf = (it) => { const w = parseFloat(String(it.Z10500 || "").replace(/[^\d.]/g, "")); return (w > 30 && w < 3000) ? Math.round(w) : null; };

async function geminiVerify(rows) {
  const system = [
    "너는 식품영양 검수자다. 각 배달 메뉴에 대해 판정하라.",
    "valid: 매칭된 식약처 식품(matched)이 그 메뉴의 영양 대용으로 타당하면 true. matched 가 null 이거나 의미가 어긋나면 false.",
    "betterTerm: valid=false 일 때, 식약처 '음식' DB(한식 위주, 가정식/외식)에 존재할 법한 더 정확한 '짧은 한국어 표제어'(예: 닭튀김·순댓국·크림스파게티). valid=true 면 빈 문자열.",
    "portionG: 그 메뉴 1인분 실제 중량(g). 국물·밥·소스 포함 현실값(예: 라멘 700, 국밥 700, 떡볶이 300, 샐러드 350, 햄버거 230).",
    "note: 한 줄 근거(한국어).",
    "반드시 입력의 모든 menu 를 같은 순서로 items 에 담아 JSON 으로만 답하라.",
  ].join("\n");
  const user = JSON.stringify(rows.map((r) => ({ menu: r.menu, cat: r.cat, matched: r.matched, per100g: r.per100g })));
  const schema = { type: "object", properties: { items: { type: "array", items: {
    type: "object", properties: { menu: { type: "string" }, valid: { type: "boolean" },
      betterTerm: { type: "string" }, portionG: { type: "integer" }, note: { type: "string" } },
    required: ["menu", "valid", "betterTerm", "portionG"] } } }, required: ["items"] };
  const body = { contents: [{ role: "user", parts: [{ text: user }] }],
    systemInstruction: { parts: [{ text: system }] },
    generationConfig: { responseMimeType: "application/json", responseSchema: schema, temperature: 0.2 } };
  const d = await (await fetch(`${GEM_EP}?key=${GKEY}`, { method: "POST",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
  const txt = d?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "{}";
  return JSON.parse(txt).items || [];
}

const main = async () => {
  const draft = JSON.parse(fs.readFileSync(path.join(__dirname, "nutrition-resolved.json"), "utf-8"));
  // Gemini 가 per100g 도 보고 판정하도록 매칭된 건 per100g 동봉
  const rows = draft.map((d) => ({ menu: d.menu, cat: d.cat, matched: d.matched || null, per100g: d.per100g || null }));
  console.log("Gemini 검증 중(배치 1회)…");
  let verdicts = [];
  try { verdicts = await geminiVerify(rows); }
  catch (e) { console.error("Gemini 실패:", e.message); process.exit(1); }
  const vmap = new Map(verdicts.map((v) => [v.menu, v]));

  const final = [];
  for (const d of draft) {
    const v = vmap.get(d.menu) || {};
    let per100 = d.per100g, matched = d.matched, via = d.via, corrected = false, weight = d.portionG;
    // 부적합/미해결 + betterTerm → 재조회
    if ((!d.matched || v.valid === false) && v.betterTerm) {
      try {
        const { total, items } = await searchFood(v.betterTerm);
        if (total > 0 && items.length) {
          const it = pickItem(items);
          per100 = mapFields(it); matched = it.FOOD_NM_KR; via = v.betterTerm; corrected = true;
          weight = weightOf(it) || v.portionG || weight; // 식품중량(Z10500) 우선
        }
      } catch { /* keep draft */ }
    }
    // 1인분 = 식품중량(Z10500) 우선 → Gemini 추정 → 기본
    const portionG = weight && weight > 50 ? weight : (v.portionG && v.portionG > 50 ? v.portionG : (d.portionG || 400));
    const f = portionG / 100;
    const perServing = per100 ? Object.fromEntries(Object.entries(per100).map(([k, x]) => [k, x == null ? null : Math.round(x * f)])) : null;
    final.push({ menu: d.menu, cat: d.cat, matched, via, corrected,
      validBefore: v.valid !== false && !!d.matched, portionG, per100g: per100, perServing,
      note: v.note || "", resolved: !!matched });
  }
  fs.writeFileSync(path.join(__dirname, "nutrition-verified.json"), JSON.stringify(final, null, 2), "utf-8");

  const ok = final.filter((r) => r.resolved).length;
  const fixed = final.filter((r) => r.corrected).length;
  console.log(`\n해결: ${ok}/${final.length}  (Gemini 보정 ${fixed}건)`);
  console.log("─".repeat(80));
  for (const r of final) {
    if (!r.resolved) { console.log(`✗ ${r.menu} — 여전히 미해결`); continue; }
    const s = r.perServing; const tag = r.corrected ? " 🔧보정" : "";
    console.log(`${r.corrected ? "🔧" : "✓"} ${r.menu} ← ${r.matched} (via '${r.via}') 1인분 ${r.portionG}g${tag}`);
    console.log(`    ${s.kcal}kcal 탄${s.carbs} 단${s.protein} 지${s.fat} 나트륨${s.sodium} 당${s.sugar} 섬유${s.fiber}  · ${r.note}`);
  }
  console.log("─".repeat(80));
  console.log(`저장: ${path.relative(ROOT, path.join(__dirname, "nutrition-verified.json"))}`);
};
main();
