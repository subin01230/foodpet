/* ============================================================================
   gen-menus-offline.mjs — 가게별 메뉴 10개 채우기 (오프라인, 식약처 API 불필요)
   ----------------------------------------------------------------------------
   목적: "각 음식점의 10개 메뉴 중에서 펫이 골라주는" 데모 + ADB 시드용으로,
         각 광주 가상 가맹점의 메뉴를 10개까지 채운다(기존 메뉴 보존, 중복 이름
         제외). 카테고리 풀이 10개 이상이 되면 북구 공공데이터 실가게도 카테고리
         예시 메뉴 10개(sample 라벨)를 받을 수 있다(shopCatalog.templateMenusFor).
   ⚠️ 상호·메뉴는 전부 가상. 영양값은 1인분 추정(식약처 기준 스타일). 실가게에
      구체 메뉴를 날조하지 않는다 — 실가게는 이 가상 템플릿을 sample 로만 쓴다.
   ⚠️ 버거 카테고리는 광주 가상 가맹점에 없어 북구 버거 2곳이 예시 메뉴를 못 받는다
      → 가상 버거집 1곳(수완 브루클린버거)을 추가해 템플릿 소스를 확보한다.
============================================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GWANGJU_AREAS, GWANGJU_SHOPS } from "../src/data/gwangjuShops.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TARGET = path.join(ROOT, "src", "data", "gwangjuShops.js");
const TARGET_COUNT = 10;

/* 카테고리별 추가 메뉴 풀(1인분 추정 영양). 기존 메뉴와 이름 겹치면 자동 제외.
   충분히 넉넉히 둬서 어느 가게든 10개까지 채울 수 있게 한다. */
const POOL = {
  분식: [
    { name: "라면", kcal: 500, carbs: 73, protein: 13, fat: 17, sodium: 1800, sugar: 6, fiber: 4 },
    { name: "국물떡볶이", kcal: 420, carbs: 80, protein: 9, fat: 8, sodium: 1300, sugar: 15, fiber: 4 },
    { name: "치즈라볶이", kcal: 620, carbs: 88, protein: 18, fat: 22, sodium: 1600, sugar: 10, fiber: 5 },
    { name: "참치김밥", kcal: 480, carbs: 62, protein: 16, fat: 18, sodium: 900, sugar: 4, fiber: 4 },
    { name: "어묵우동", kcal: 430, carbs: 70, protein: 14, fat: 9, sodium: 1700, sugar: 5, fiber: 3 },
  ],
  "피자/양식": [
    { name: "마르게리타피자", kcal: 500, carbs: 62, protein: 21, fat: 18, sodium: 900, sugar: 8, fiber: 4 },
    { name: "하와이안피자", kcal: 540, carbs: 66, protein: 22, fat: 20, sodium: 1100, sugar: 12, fiber: 4 },
    { name: "봉골레파스타", kcal: 480, carbs: 70, protein: 20, fat: 12, sodium: 1200, sugar: 5, fiber: 4 },
    { name: "토마토파스타", kcal: 460, carbs: 72, protein: 15, fat: 11, sodium: 900, sugar: 10, fiber: 6 },
    { name: "함박스테이크", kcal: 620, carbs: 40, protein: 34, fat: 36, sodium: 1100, sugar: 9, fiber: 4 },
    { name: "감바스", kcal: 380, carbs: 12, protein: 26, fat: 26, sodium: 1000, sugar: 3, fiber: 3 },
  ],
  건강식: [
    { name: "퀴노아 샐러드", kcal: 340, carbs: 42, protein: 14, fat: 12, sodium: 480, sugar: 7, fiber: 9 },
    { name: "아사이볼", kcal: 320, carbs: 58, protein: 8, fat: 8, sodium: 90, sugar: 24, fiber: 10 },
    { name: "그릴드치킨보울", kcal: 420, carbs: 44, protein: 38, fat: 10, sodium: 620, sugar: 6, fiber: 8 },
    { name: "두부 스테이크", kcal: 300, carbs: 20, protein: 22, fat: 15, sodium: 560, sugar: 5, fiber: 6 },
    { name: "오트밀볼", kcal: 350, carbs: 55, protein: 12, fat: 9, sodium: 150, sugar: 14, fiber: 8 },
    { name: "샐러드 파스타", kcal: 380, carbs: 52, protein: 16, fat: 12, sodium: 700, sugar: 8, fiber: 7 },
  ],
  중식: [
    { name: "유린기", kcal: 560, carbs: 40, protein: 30, fat: 32, sodium: 1200, sugar: 12, fiber: 3 },
    { name: "팔보채", kcal: 420, carbs: 24, protein: 32, fat: 22, sodium: 1400, sugar: 8, fiber: 5 },
    { name: "짬뽕밥", kcal: 680, carbs: 95, protein: 26, fat: 20, sodium: 2100, sugar: 9, fiber: 6 },
    { name: "잡채밥", kcal: 640, carbs: 100, protein: 18, fat: 18, sodium: 1300, sugar: 14, fiber: 5 },
    { name: "고추잡채", kcal: 480, carbs: 34, protein: 24, fat: 26, sodium: 1200, sugar: 9, fiber: 4 },
  ],
  치킨: [
    { name: "반반치킨", kcal: 900, carbs: 48, protein: 55, fat: 52, sodium: 1600, sugar: 10, fiber: 3 },
    { name: "로제치킨", kcal: 950, carbs: 52, protein: 50, fat: 58, sodium: 1500, sugar: 12, fiber: 3 },
    { name: "허니치킨", kcal: 920, carbs: 60, protein: 48, fat: 50, sodium: 1300, sugar: 22, fiber: 2 },
    { name: "순살강정", kcal: 780, carbs: 66, protein: 40, fat: 38, sodium: 1200, sugar: 20, fiber: 2 },
    { name: "뿌링클치킨", kcal: 940, carbs: 55, protein: 47, fat: 56, sodium: 1500, sugar: 11, fiber: 3 },
    { name: "갈릭치킨", kcal: 880, carbs: 45, protein: 52, fat: 50, sodium: 1450, sugar: 8, fiber: 3 },
  ],
  브런치: [
    { name: "프렌치토스트", kcal: 480, carbs: 62, protein: 14, fat: 18, sodium: 520, sugar: 22, fiber: 3 },
    { name: "에그베네딕트", kcal: 520, carbs: 40, protein: 22, fat: 30, sodium: 980, sugar: 5, fiber: 3 },
    { name: "그래놀라볼", kcal: 380, carbs: 58, protein: 12, fat: 12, sodium: 140, sugar: 20, fiber: 8 },
    { name: "아메리칸 브렉퍼스트", kcal: 640, carbs: 48, protein: 26, fat: 38, sodium: 1200, sugar: 8, fiber: 5 },
    { name: "리코타 팬케이크", kcal: 560, carbs: 68, protein: 16, fat: 24, sodium: 620, sugar: 26, fiber: 3 },
    { name: "프렌치 오믈렛", kcal: 420, carbs: 12, protein: 24, fat: 30, sodium: 780, sugar: 4, fiber: 2 },
  ],
  일식: [ // 정확히 10개(라멘코지)라 여유분 확보 — 카테고리 풀 두께용
    { name: "가라아게동", kcal: 720, carbs: 88, protein: 32, fat: 26, sodium: 1400, sugar: 8, fiber: 3 },
    { name: "우나기동", kcal: 650, carbs: 90, protein: 30, fat: 18, sodium: 1300, sugar: 14, fiber: 2 },
    { name: "타코야끼", kcal: 380, carbs: 42, protein: 12, fat: 18, sodium: 900, sugar: 6, fiber: 2 },
  ],
  한식: [ // 넉넉하나 대부분 기존과 겹칠 수 있음 — 새 이름 위주
    { name: "김치볶음밥", kcal: 560, carbs: 82, protein: 16, fat: 18, sodium: 1400, sugar: 6, fiber: 5 },
    { name: "돌솥비빔밥", kcal: 620, carbs: 90, protein: 20, fat: 16, sodium: 1100, sugar: 5, fiber: 9 },
    { name: "삼겹살덮밥", kcal: 720, carbs: 78, protein: 28, fat: 34, sodium: 1300, sugar: 8, fiber: 4 },
  ],
};

// 버거 카테고리 신규 가상 가맹점(북구 버거 2곳 템플릿 소스)
const BURGER_POOL = [
  { name: "클래식버거", kcal: 560, carbs: 44, protein: 26, fat: 30, sodium: 1050, sugar: 9, fiber: 3 },
  { name: "치즈버거", kcal: 620, carbs: 45, protein: 30, fat: 34, sodium: 1200, sugar: 9, fiber: 3 },
  { name: "더블패티버거", kcal: 820, carbs: 46, protein: 46, fat: 52, sodium: 1500, sugar: 10, fiber: 3 },
  { name: "베이컨버거", kcal: 700, carbs: 45, protein: 34, fat: 42, sodium: 1400, sugar: 9, fiber: 3 },
  { name: "불고기버거", kcal: 580, carbs: 52, protein: 26, fat: 28, sodium: 1150, sugar: 14, fiber: 3 },
  { name: "새우버거", kcal: 520, carbs: 50, protein: 20, fat: 26, sodium: 1000, sugar: 8, fiber: 3 },
  { name: "치킨버거", kcal: 600, carbs: 48, protein: 30, fat: 30, sodium: 1100, sugar: 8, fiber: 3 },
  { name: "아보카도버거", kcal: 640, carbs: 46, protein: 28, fat: 38, sodium: 1050, sugar: 8, fiber: 5 },
  { name: "머쉬룸버거", kcal: 590, carbs: 45, protein: 27, fat: 32, sodium: 1080, sugar: 8, fiber: 4 },
  { name: "스파이시버거", kcal: 610, carbs: 46, protein: 28, fat: 33, sodium: 1300, sugar: 9, fiber: 3 },
];

/* 엔진 태그 휴리스틱(gen-shops.mjs 와 동일 규칙 + 버거 보강) */
const has = (s, re) => re.test(s);
function tags(name, cat) {
  const n = name;
  const warm = has(n, /국|탕|찌개|볶음|구이|덮밥|면|튀김|치킨|피자|파스타|리조또|스테이크|만두|순대|떡볶|라멘|우동|국밥|전골|크로플|팬케이크|버거|토스트|오믈렛|그라탕/) && !has(n, /냉|샐러드|회|포케|두부면|곤약|베이글|아사이|그래놀라|오트밀|퀴노아/);
  const allergens = [];
  if (has(n, /면|국수|튀김|까스|돈까스|피자|파스타|스파게티|우동|라멘|라면|만두|김밥|떡볶|버거|샌드|베이글|와플|케이크|크로플|토스트|팬케이크|빵/)) allergens.push("gluten");
  if (has(n, /치즈|크림|까르보|고르곤졸라|요거트|라떼|버터|그릭|크로플|리코타|로제/)) allergens.push("dairy");
  if (has(n, /계란|에그|오므|오믈렛|초밥|김밥|샌드|팬케이크|토스트|베네딕트/)) allergens.push("egg");
  if (has(n, /새우|게|조개|해물|홍합|오징어|짬뽕|초밥|연어|회|포케|팔보|감바스|봉골레/)) allergens.push("shellfish");
  if (has(n, /콩|두부|된장|간장|마라|불고기|제육|짜장|양장피|마파|잡채|유린|고추잡채/)) allergens.push("soy");
  if (has(n, /깨|참깨|비빔|포케|초밥/)) allergens.push("sesame");
  const meals = [];
  if (has(n, /토스트|샌드|베이글|크로플|팬케이크|죽|시리얼|오믈렛|브렉퍼스트|그래놀라|오트밀|베네딕트/)) meals.push("breakfast");
  if (has(n, /치킨|족발|탕|전골|순대|튀김|마라|라볶|버거|강정/)) meals.push("late");
  meals.push("lunch", "dinner");
  let weather = ["any"];
  if (warm && has(n, /국|탕|찌개|면|국밥|라멘|우동|전골/)) weather = ["cold", "rain"];
  else if (has(n, /냉|콩국|샐러드|포케|빙수|아사이/)) weather = ["hot"];
  const MOODBY = {
    한식: ["위로", "균형"], 일식: ["기쁨"], 분식: ["스트레스", "심심"], 중식: ["스트레스", "심심"],
    치킨: ["기쁨", "스트레스"], "피자/양식": ["기쁨", "심심"], 버거: ["스트레스", "심심"],
    건강식: ["운동후", "피곤"], 브런치: ["아침", "기쁨"],
  };
  const mood = MOODBY[cat] || ["균형"];
  return { warm, meals: [...new Set(meals)], weather, mood, allergens: [...new Set(allergens)] };
}
const priceFor = (kcal, cat) => {
  const base = { 한식: 9000, 일식: 11000, 분식: 6000, 중식: 9000, 치킨: 18000, "피자/양식": 17000, 버거: 7500, 건강식: 11000, 브런치: 10000 }[cat] || 10000;
  return Math.round((base + (kcal > 700 ? 4000 : kcal > 500 ? 1500 : 0)) / 500) * 500;
};
function buildMenu(base, cat) {
  const t = tags(base.name, cat);
  return {
    name: base.name, cat, carbs: base.carbs, protein: base.protein, fat: base.fat, kcal: base.kcal,
    sodium: base.sodium, sugar: base.sugar, fiber: base.fiber,
    warm: t.warm, meals: t.meals, weather: t.weather, mood: t.mood, allergens: t.allergens,
    price: priceFor(base.kcal, cat),
  };
}

const ser = (o) => "{ " + Object.entries(o).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ") + " }";

// "피자/양식" 같은 복합 카테고리 매칭(shopCatalog.templateMenusFor 와 동일 규칙)
const catMatch = (a, b) =>
  a === b || String(a).split("/").includes(String(b)) || String(b).split("/").includes(String(a));

// 1) 각 가게가 "카테고리 매칭 메뉴 10개"를 갖도록 채움(기존 메뉴 보존, 중복 이름 제외).
//    ※ 카테고리 기준: templateMenusFor 가 카테고리로 예시 메뉴를 뽑으므로, 실가게가
//      10개를 받으려면 그 카테고리 매칭 메뉴가 10개 이상이어야 한다(off-cat 항목
//      예: 치킨집의 '치즈버거 세트'는 치킨 템플릿 수에 안 잡힌다).
const shops = GWANGJU_SHOPS.map((s) => {
  const inCat = s.menu.filter((m) => catMatch(m.cat, s.cat)).length;
  const need = TARGET_COUNT - inCat;
  if (need <= 0) return s;
  const have = new Set(s.menu.map((m) => m.name));
  const pool = (POOL[s.cat] || []).filter((m) => !have.has(m.name));
  const add = pool.slice(0, need).map((m) => buildMenu(m, s.cat));
  return { ...s, menu: [...s.menu, ...add] };
});

// 2) 버거 가상 가맹점 추가(북구 버거 템플릿 소스)
shops.push({
  id: "sw-burger", name: "수완 브루클린버거", area: "수완지구", cat: "버거",
  rating: 4.5, reviews: 512, eta: "25~35", fee: 2000, minOrder: 12000,
  badges: ["신규"], thumb: "🍔", tint: "#FFEFD0",
  menu: BURGER_POOL.map((m) => buildMenu(m, "버거")),
});

// 3) 파일 직렬화(기존 구조 유지)
const header = `/* ============================================================================
   gwangjuShops — 광주광역시 "가상" 가맹점 + 메뉴 데이터셋 (시연용)
   ----------------------------------------------------------------------------
   ⚠️ 상호/메뉴/평점/배달정보는 전부 가상. 광주 동네명만 차용.
   영양값 = 식약처 식품영양성분DB 기준 1인분 추정(신규 메뉴는 오프라인 추정치).
   각 가게는 메뉴 10개 이상 보유 → 펫이 그 안에서 상태에 맞는 메뉴를 추천.
   (gen-menus-offline.mjs 로 10개까지 확장. 기존 메뉴 보존 + 카테고리 새 메뉴 추가)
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
console.log(`가게 ${shops.length}개, 총 메뉴 ${total}개(평균 ${(total / shops.length).toFixed(1)}/가게)`);
console.log("가게별:", shops.map((s) => `${s.name}=${s.menu.length}`).join(", "));
