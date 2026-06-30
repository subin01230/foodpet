/* ============================================================================
   gen-shops.mjs — 가게별 메뉴 깊이 확장 (실행: node scripts/gen-shops.mjs)
   ----------------------------------------------------------------------------
   목적: "각 음식점의 여러 메뉴 중에서 펫이 골라주는" 데모를 위해, 각 가게의
         메뉴 라인업을 깊게 만든다. 기존 메뉴(식약처값 적용됨)는 보존하고,
         카테고리별 새 메뉴를 식약처 영양 + 엔진 태그(warm/meals/weather/mood/
         allergens)로 생성해 추가한다. GWANGJU_FOODS 는 자동 파생.
   안전: 현재 gwangjuShops.js 를 import 해 기존 가게/메뉴를 그대로 가져온다
         (재해석/회귀 없음). 영양은 식약처 FoodNtrCpntDbInfo02(AMT_NUM + Z10500).
============================================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GWANGJU_AREAS, GWANGJU_SHOPS } from "../src/data/gwangjuShops.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TARGET = path.join(ROOT, "src", "data", "gwangjuShops.js");
const KEY = (() => {
  for (const f of [".env.local", ".env"]) {
    try { const m = fs.readFileSync(path.join(ROOT, f), "utf-8").match(/^NUTRITION_API_KEY=(.+)$/m); if (m) return m[1].trim(); } catch { /* */ }
  }
  return process.env.NUTRITION_API_KEY || "";
})();
if (!KEY) { console.error("NUTRITION_API_KEY 없음"); process.exit(1); }
const NUT_EP = "https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo02/getFoodNtrCpntDbInq02";
const num = (v) => { const n = parseFloat(String(v).replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : null; };

// 카테고리별 추가 메뉴(이름, 검색어). 기존 35메뉴와 중복 회피.
const NEW = {
  한식: ["비빔밥","불고기","순두부찌개","갈비탕","제육볶음","육개장","닭볶음탕","된장찌개"],
  일식: ["가츠동","텐동","규동","연어초밥","미소라멘","사케동"],
  분식: ["떡볶이","김밥","라볶이","순대","모듬튀김","쫄면"],
  중식: ["볶음밥","깐풍기","마파두부","군만두","양장피"],
  치킨: ["양념치킨","간장치킨","마늘치킨","파닭"],
  "피자/양식": ["고르곤졸라피자","알리오올리오","까르보나라","안심스테이크","리조또"],
  건강식: ["두부면","곤약비빔밥","단백질볼","채소포케"],
  브런치: ["크로플","팬케이크","클럽샌드위치","베이글"],
};
// 검색 표제어 보정(식약처 DB 표제어에 맞춤)
const SYN = { 가츠동:"돈까스", 텐동:"튀김덮밥", 규동:"소고기덮밥", 미소라멘:"라면", 사케동:"연어덮밥",
  라볶이:"라볶이", 모듬튀김:"튀김", 파닭:"닭튀김", 알리오올리오:"스파게티", 까르보나라:"스파게티",
  고르곤졸라피자:"피자", 안심스테이크:"스테이크", 리조또:"리조또", 두부면:"두부", 곤약비빔밥:"비빔밥",
  단백질볼:"닭가슴살", 채소포케:"샐러드", 크로플:"와플", 팬케이크:"핫케이크", 클럽샌드위치:"샌드위치", 베이글:"베이글" };

const PORTION = { 한식:500, 일식:450, 분식:350, 중식:500, 치킨:400, "피자/양식":400, 건강식:330, 브런치:250 };

async function lookup(name, cat) {
  for (const q of [SYN[name], name].filter(Boolean)) {
    const url = `${NUT_EP}?serviceKey=${encodeURIComponent(KEY)}&pageNo=1&numOfRows=5&type=json&FOOD_NM_KR=${encodeURIComponent(q)}`;
    try {
      const d = await (await fetch(url, { headers: { "User-Agent": "foodpet/1.0" } })).json();
      let items = d?.body?.items; if (items && !Array.isArray(items)) items = items.item;
      items = Array.isArray(items) ? items : (items ? [items] : []);
      if (!items.length) continue;
      const it = items.find((x) => String(x.DB_GRP_NM || "").includes("음식")) || items[0];
      const w = num(it.Z10500); const por = (w > 30 && w < 3000) ? Math.round(w) : (PORTION[cat] || 400);
      const f = por / 100; const sv = (k) => { const v = num(it[k]); return v == null ? null : Math.round(v * f); };
      return { kcal: sv("AMT_NUM1"), carbs: sv("AMT_NUM6"), protein: sv("AMT_NUM3"), fat: sv("AMT_NUM4"),
        sodium: sv("AMT_NUM13"), sugar: sv("AMT_NUM7"), fiber: sv("AMT_NUM8") || 2, matched: it.FOOD_NM_KR };
    } catch { /* next */ }
  }
  return null;
}

// 엔진 태그 휴리스틱(이름 키워드 기반)
const has = (s, re) => re.test(s);
function tags(name, cat) {
  const n = name;
  const warm = has(n, /국|탕|찌개|볶음|구이|덮밥|면|튀김|치킨|피자|파스타|리조또|스테이크|만두|순대|떡볶|라멘|우동|국밥|전골|크로플|팬케이크/) && !has(n, /냉|샐러드|회|포케|두부면|곤약|베이글/);
  const allergens = [];
  if (has(n, /면|국수|튀김|까스|돈까스|피자|파스타|스파게티|우동|라멘|라면|만두|김밥|떡볶|버거|샌드|베이글|와플|케이크|크로플|빵/)) allergens.push("gluten");
  if (has(n, /치즈|크림|까르보|고르곤졸라|요거트|라떼|버터|그릭|크로플/)) allergens.push("dairy");
  if (has(n, /계란|에그|오므|초밥|김밥|샌드|팬케이크/)) allergens.push("egg");
  if (has(n, /새우|게|조개|해물|홍합|오징어|짬뽕|초밥|연어|회|포케/)) allergens.push("shellfish");
  if (has(n, /콩|두부|된장|간장|마라|불고기|제육|짜장|양장피|마파/)) allergens.push("soy");
  if (has(n, /깨|참깨|비빔|포케|초밥/)) allergens.push("sesame");
  const meals = [];
  if (has(n, /토스트|샌드|베이글|크로플|팬케이크|죽|시리얼/)) meals.push("breakfast");
  if (has(n, /치킨|족발|탕|전골|순대|튀김|마라|라볶/)) meals.push("late");
  meals.push("lunch", "dinner");
  let weather = ["any"];
  if (warm && has(n, /국|탕|찌개|면|국밥|라멘|우동|전골/)) weather = ["cold", "rain"];
  else if (has(n, /냉|콩국|샐러드|포케|빙수/)) weather = ["hot"];
  const MOODBY = { 한식:["위로","균형"], 일식:["기쁨"], 분식:["스트레스","심심"], 중식:["스트레스","심심"],
    치킨:["기쁨","스트레스"], "피자/양식":["기쁨","심심"], 건강식:["운동후","피곤"], 브런치:["아침","기쁨"] };
  const mood = MOODBY[cat] || ["균형"];
  return { warm, meals: [...new Set(meals)], weather, mood, allergens: [...new Set(allergens)] };
}
const priceFor = (kcal, cat) => {
  const base = { 한식:9000, 일식:11000, 분식:6000, 중식:9000, 치킨:18000, "피자/양식":17000, 건강식:11000, 브런치:10000 }[cat] || 10000;
  return Math.round((base + (kcal > 700 ? 4000 : kcal > 500 ? 1500 : 0)) / 500) * 500;
};

const ser = (o) => "{ " + Object.entries(o).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ") + " }";

// 결측 영양 보정: 식약처 일부 항목이 빈 칸으로 와 null 이 되는 경우 카테고리 평균으로 채움.
// (legit 0 — 족발 carbs 등 — 은 number 라 건드리지 않음. null/NaN 만 보정)
const CAT_AVG = {
  한식: { carbs: 60, protein: 20, fat: 15, sodium: 1500, sugar: 8, fiber: 5 },
  일식: { carbs: 70, protein: 22, fat: 14, sodium: 1200, sugar: 8, fiber: 4 },
  분식: { carbs: 75, protein: 14, fat: 12, sodium: 1300, sugar: 12, fiber: 4 },
  중식: { carbs: 80, protein: 22, fat: 18, sodium: 1600, sugar: 10, fiber: 6 },
  치킨: { carbs: 35, protein: 40, fat: 30, sodium: 1300, sugar: 3, fiber: 2 },
  버거: { carbs: 50, protein: 28, fat: 30, sodium: 1200, sugar: 10, fiber: 4 },
  "피자/양식": { carbs: 75, protein: 24, fat: 24, sodium: 1100, sugar: 8, fiber: 5 },
  피자: { carbs: 78, protein: 26, fat: 24, sodium: 1200, sugar: 9, fiber: 5 },
  양식: { carbs: 72, protein: 20, fat: 26, sodium: 1000, sugar: 7, fiber: 5 },
  건강식: { carbs: 40, protein: 28, fat: 10, sodium: 600, sugar: 6, fiber: 8 },
  브런치: { carbs: 50, protein: 18, fat: 18, sodium: 700, sugar: 6, fiber: 4 },
  _: { carbs: 60, protein: 20, fat: 15, sodium: 1000, sugar: 8, fiber: 4 },
};
const isNum = (v) => typeof v === "number" && !Number.isNaN(v);
function fixMenu(m) {
  const avg = CAT_AVG[m.cat] || CAT_AVG._;
  const n = { ...m };
  for (const k of ["carbs", "protein", "fat", "sodium", "sugar", "fiber"]) if (!isNum(n[k])) n[k] = avg[k];
  if (!isNum(n.kcal) || n.kcal <= 0) n.kcal = Math.round(n.carbs * 4 + n.protein * 4 + n.fat * 9);
  return n;
}

async function main() {
  // 1) 새 메뉴 라이브러리 생성(카테고리별)
  const lib = {}; let made = 0;
  for (const [cat, names] of Object.entries(NEW)) {
    lib[cat] = [];
    for (const name of names) {
      const n = await lookup(name, cat);
      if (!n || !n.kcal) { console.log(`  ✗ ${name} 미해결`); continue; }
      const t = tags(name, cat);
      lib[cat].push({ name, cat, carbs: n.carbs, protein: n.protein, fat: n.fat, kcal: n.kcal,
        sodium: n.sodium, sugar: n.sugar, fiber: n.fiber, warm: t.warm, meals: t.meals,
        weather: t.weather, mood: t.mood, allergens: t.allergens, price: priceFor(n.kcal, cat) });
      made++;
    }
  }
  console.log(`새 메뉴 ${made}개 생성(식약처 영양 + 태그)`);

  // 2) 각 가게에 같은 카테고리 새 메뉴 추가(기존 메뉴 보존, 중복 이름 제외) → 깊이 ↑
  const shops = GWANGJU_SHOPS.map((s) => {
    const have = new Set(s.menu.map((m) => m.name));
    const pool = lib[s.cat] || [];
    const add = pool.filter((m) => !have.has(m.name)).slice(0, 6); // 가게당 최대 +6
    return { ...s, menu: [...s.menu, ...add].map(fixMenu) }; // 결측 영양 보정(null→카테고리 평균)
  });

  // 3) 파일 직렬화(기존 구조 유지: 인라인 메뉴 + deriveFoods + ORDERS)
  const header = `/* ============================================================================
   gwangjuShops — 광주광역시 "가상" 가맹점 + 메뉴 데이터셋 (시연용)
   ----------------------------------------------------------------------------
   ⚠️ 상호/메뉴/평점/배달정보는 전부 가상. 광주 동네명만 차용.
   영양값 = 식약처 식품영양성분DB(FoodNtrCpntDbInfo02) 기준 1인분 추정.
   각 가게는 여러 메뉴를 보유 → 펫이 그 안에서 상태에 맞는 메뉴를 추천.
   (gen-shops.mjs 로 메뉴 라인업 확장. 기존 메뉴 보존 + 카테고리 새 메뉴 추가)
============================================================================ */

export const GWANGJU_AREAS = ${JSON.stringify(GWANGJU_AREAS)};

export const GWANGJU_SHOPS = [
`;
  const shopStr = shops.map((s) => {
    const meta = `    id: ${JSON.stringify(s.id)}, name: ${JSON.stringify(s.name)}, area: ${JSON.stringify(s.area)}, cat: ${JSON.stringify(s.cat)},\n` +
      `    rating: ${s.rating}, reviews: ${s.reviews}, eta: ${JSON.stringify(s.eta)}, fee: ${s.fee}, minOrder: ${s.minOrder},\n` +
      `    badges: ${JSON.stringify(s.badges)}, thumb: ${JSON.stringify(s.thumb)}, tint: ${JSON.stringify(s.tint)},`;
    const menu = s.menu.map((m) => "      " + ser(m)).join(",\n");
    return `  {\n${meta}\n    menu: [\n${menu},\n    ],\n  }`;
  }).join(",\n");

  const footer = `
];

/* 모든 가게 메뉴를 음식 카탈로그로 평탄화 + 가게 메타 부여(엔진은 그대로 통과) */
function deriveFoods(shops) {
  const out = [];
  let id = 1;
  for (const shop of shops) {
    for (const item of shop.menu) {
      out.push({ ...item, id: id++, shopId: shop.id, shop: shop.name, area: shop.area, rating: shop.rating, eta: shop.eta });
    }
  }
  return out;
}

export const GWANGJU_FOODS = deriveFoods(GWANGJU_SHOPS);

function orderOf(name, date) {
  const f = GWANGJU_FOODS.find((x) => x.name === name) || GWANGJU_FOODS[0];
  return { id: "o-" + f.id, date, name: f.name, carbs: f.carbs, protein: f.protein, fat: f.fat, kcal: f.kcal, sodium: f.sodium, sugar: f.sugar, fiber: f.fiber };
}

export const GWANGJU_ORDERS = [
  orderOf("김치찌개", "2026-06-10"),
  orderOf("치즈 떡볶이", "2026-06-12"),
  orderOf("닭가슴살 샐러드", "2026-06-14"),
];
`;
  fs.writeFileSync(TARGET, header + shopStr + footer, "utf-8");
  const total = shops.reduce((a, s) => a + s.menu.length, 0);
  console.log(`가게 ${shops.length}개, 총 메뉴 ${total}개(평균 ${(total / shops.length).toFixed(1)}/가게) → ${path.relative(ROOT, TARGET)} 작성`);
}
main();
