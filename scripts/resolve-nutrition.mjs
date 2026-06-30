/* ============================================================================
   resolve-nutrition.mjs — 빌드타임 영양정보 리졸버 (실행: node scripts/resolve-nutrition.mjs)
   ----------------------------------------------------------------------------
   식약처 "전국통합식품영양성분정보(음식)" OpenAPI 로 광주 데모 메뉴의 공식 영양값을
   "자동 초안"으로 끌어온다. (판정=데이터, 추정은 명시 — 프로젝트 원칙)

   파이프라인(메뉴명 → DB):
     1) 동의어맵(SYN): 의미가 다른 케이스(후라이드→닭튀김, 라멘→라면 …) 우선 시도
     2) 정규화(normalize): 수식어 제거 + 핵심명사 추출
     3) 원본 이름  — 순서대로 첫 히트 채택
   값: API 는 100g 기준 → 카테고리별 1인분(g) 추정으로 환산(추정 라벨).
   결과: scripts/nutrition-resolved.json (검수용) + 콘솔 요약.

   ⚠ 키는 .env.local 의 NUTRITION_API_KEY 에서 읽는다(커밋 금지). 100% 정확이 아니라
      "자동 초안 + 사람 검수" 용도다. portion 추정·결측은 review 플래그로 표기.
============================================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// ── 키 로드(.env.local) ─────────────────────────────────────────────────────
function loadKey() {
  for (const f of [".env.local", ".env"]) {
    try {
      const txt = fs.readFileSync(path.join(ROOT, f), "utf-8");
      const m = txt.match(/^NUTRITION_API_KEY=(.+)$/m);
      if (m) return m[1].trim();
    } catch { /* 다음 파일 */ }
  }
  return process.env.NUTRITION_API_KEY || "";
}
const KEY = loadKey();
if (!KEY) { console.error("NUTRITION_API_KEY 없음(.env.local 확인)"); process.exit(1); }

const ENDPOINT = "https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo02/getFoodNtrCpntDbInq02"; // 식약처 종합DB

// ── 데모 35메뉴 (이름 + 카테고리) ───────────────────────────────────────────
const MENUS = [
  ["손칼국수","면"],["손수제비","면"],["여름 콩국수","면"],["돈코츠 라멘","면"],["가케 우동","면"],
  ["모듬초밥","밥"],["회덮밥","밥"],["치즈 떡볶이","분식"],["충무김밥","밥"],["비빔국수","면"],
  ["페퍼로니 화덕피자","피자"],["트러플 크림 파스타","면"],["닭가슴살 샐러드","샐러드"],["연어 포케","샐러드"],["그릭요거트볼","샐러드"],
  ["순대국밥","국탕"],["얼큰 된장찌개","국탕"],["제육덮밥","밥"],["옛날 짜장면","면"],["삼선짬뽕","면"],
  ["찹쌀 탕수육","튀김"],["마라탕","국탕"],["바삭 후라이드","튀김"],["치즈버거 세트","버거"],["야식 순대국밥","국탕"],
  ["김치찌개","국탕"],["얼큰 칼칼우동","면"],["아보카도 토스트","빵"],["에그 샌드위치","빵"],["전복죽","죽"],
  ["평양 물냉면","면"],["콩국수","면"],["비빔냉면","면"],["앞다리 족발","고기"],["부대찌개","국탕"],
];

// ── 동의어맵: 규칙으로 못 잡는 의미 케이스(메뉴 → 검색 후보, 앞에서부터 시도) ──
const SYN = {
  "바삭 후라이드": ["닭튀김","후라이드","프라이드치킨"],
  "돈코츠 라멘": ["라멘","라면"],
  "순대국밥": ["순댓국","국밥"],
  "야식 순대국밥": ["순댓국","국밥"],
  "모듬초밥": ["초밥"],
  "삼선짬뽕": ["짬뽕"],
  "페퍼로니 화덕피자": ["피자"],
  "손칼국수": ["칼국수"],
  "얼큰 칼칼우동": ["우동"],
  "그릭요거트볼": ["요거트","그릭요거트"],
  "연어 포케": ["포케","연어덮밥","회덮밥"],
  "닭가슴살 샐러드": ["샐러드","닭가슴살"],
  "아보카도 토스트": ["토스트","식빵"],
  "에그 샌드위치": ["샌드위치"],
  "치즈버거 세트": ["치즈버거","햄버거"],
  "제육덮밥": ["제육덮밥","제육볶음","덮밥"],
  "트러플 크림 파스타": ["크림파스타","파스타","스파게티"],
  "옛날 짜장면": ["짜장면","자장면"],
  "평양 물냉면": ["물냉면","냉면"],
  "앞다리 족발": ["족발"],
};

// 정규화: 일반어/수식어 제거 후 핵심명사(마지막 토큰). 무공백 합성어는 접미사 추정.
const GENERIC = new Set(["세트","정식","특","스페셜","한그릇"]);
const MODIF = new Set(["옛날","여름","야식","얼큰","바삭","찹쌀","트러플","가케","돈코츠","삼선","평양",
  "앞다리","충무","그릭","페퍼로니","화덕","손","크림","치즈","연어","닭가슴살","아보카도","에그","마늘","칼칼","시원","모듬"]);
function normalize(name) {
  const toks = name.trim().split(/\s+/).filter((t) => t && !GENERIC.has(t) && !MODIF.has(t));
  return toks.length ? toks[toks.length - 1] : name.replace(/\s+/g, "");
}

// 카테고리별 1인분 추정(g) — 환산용(추정, 검수 대상)
const PORTION = { 국탕:600, 죽:700, 면:500, 밥:400, 분식:300, 튀김:400, 버거:250, 빵:230, 피자:400, 샐러드:330, 고기:400 };

const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };

async function search(foodNm) {
  const url = `${ENDPOINT}?serviceKey=${encodeURIComponent(KEY)}&pageNo=1&numOfRows=5&type=json&FOOD_NM_KR=${encodeURIComponent(foodNm)}`;
  const r = await fetch(url, { headers: { "User-Agent": "foodpet-resolver/1.0" } });
  const d = await r.json();
  const body = d?.body ?? {};
  let items = body.items;
  if (items && !Array.isArray(items)) items = items.item;
  items = Array.isArray(items) ? items : (items ? [items] : []);
  return { total: Number(body.totalCount || 0), items };
}

// 여러 후보 중 베스트: 음식(가정식/외식) 그룹 우선, 없으면 첫번째
function pick(items) {
  return items.find((it) => String(it.DB_GRP_NM || "").includes("음식")) || items[0];
}

// 식약처 AMT_NUM 매핑: 1=kcal 3=단백 4=지방 6=탄수 7=당류 8=식이섬유 13=나트륨
function mapFields(it) {
  return { kcal: num(it.AMT_NUM1), carbs: num(it.AMT_NUM6), protein: num(it.AMT_NUM3),
    fat: num(it.AMT_NUM4), sodium: num(it.AMT_NUM13), sugar: num(it.AMT_NUM7), fiber: num(it.AMT_NUM8) };
}
// 식품중량(Z10500, 예 "550.000g") → 1인분 g. 없으면 카테고리 추정.
function weightG(it, cat) {
  const w = parseFloat(String(it.Z10500 || "").replace(/[^\d.]/g, ""));
  return (w > 30 && w < 3000) ? Math.round(w) : (PORTION[cat] || 400);
}

async function resolve(name, cat) {
  const candidates = [...(SYN[name] || []), normalize(name), name];
  const tried = [];
  for (const q of candidates) {
    if (tried.includes(q)) continue;
    tried.push(q);
    const { total, items } = await search(q);
    if (total > 0 && items.length) {
      const it = pick(items);
      const per100 = mapFields(it);
      const portionG = weightG(it, cat); // 식품중량(Z10500) 우선
      const factor = portionG / 100;
      const perServing = Object.fromEntries(
        Object.entries(per100).map(([k, v]) => [k, v == null ? null : Math.round(v * factor)])
      );
      const missing = Object.entries(per100).filter(([, v]) => v == null).map(([k]) => k);
      return {
        menu: name, cat, matched: it.FOOD_NM_KR, via: q, origin: it.FOOD_OR_NM,
        per100g: per100, portionG, perServing, missingFields: missing,
        review: missing.length > 0 || ["튀김","버거","빵","피자"].includes(cat), // 조각/장 단위라 환산 불확실
      };
    }
  }
  return { menu: name, cat, matched: null, via: tried.join("/"), unresolved: true, review: true };
}

const main = async () => {
  const results = [];
  for (const [name, cat] of MENUS) {
    try { results.push(await resolve(name, cat)); }
    catch (e) { results.push({ menu: name, cat, error: String(e.message || e), review: true }); }
  }
  const ok = results.filter((r) => r.matched).length;
  const outPath = path.join(__dirname, "nutrition-resolved.json");
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2), "utf-8");

  console.log(`\n매칭: ${ok}/${MENUS.length} (${Math.round(100 * ok / MENUS.length)}%)`);
  console.log("─".repeat(78));
  for (const r of results) {
    if (r.matched) {
      const s = r.perServing;
      const flag = r.review ? " ⚠검수" : "";
      console.log(`✓ ${r.menu}  ←  ${r.matched} (via '${r.via}')${flag}`);
      console.log(`    1인분~${r.portionG}g 추정: ${s.kcal}kcal 탄${s.carbs} 단${s.protein} 지${s.fat} 나트륨${s.sodium} 당${s.sugar} 섬유${s.fiber}` + (r.missingFields.length ? `  (결측:${r.missingFields.join(",")})` : ""));
    } else {
      console.log(`✗ ${r.menu}  — 미해결 (시도: ${r.via})`);
    }
  }
  console.log("─".repeat(78));
  console.log(`전체 결과 저장: ${path.relative(ROOT, outPath)}  (검수 후 카탈로그에 반영)`);
  const unresolved = results.filter((r) => !r.matched).map((r) => r.menu);
  if (unresolved.length) console.log(`미해결(수동/ Gemini 매칭 필요): ${unresolved.join(", ")}`);
};
main();
