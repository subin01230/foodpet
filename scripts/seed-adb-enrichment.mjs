/* ============================================================================
   seed-adb-enrichment.mjs — 카탈로그 → ADB 의미화 레이어 시드 SQL 생성 (필수 산출물)
   ----------------------------------------------------------------------------
   실행: node scripts/seed-adb-enrichment.mjs  →  docs/oci/seed.sql 생성
   근거: 재정리 개정안 §8-4 — "menu_ref 를 shopCatalog.js 에서 파생 생성하는
         시드 스크립트 + 고아 태그 검증"이 menu_id 드리프트(태그·임베딩 고아화)의
         최소 방어선이다. 카탈로그가 재생성되면 이 스크립트도 재실행해야 한다.

   생성 내용:
   · FOODPET_MENU_REF      — 전체 카탈로그(가상+공공데이터 예시) 파생. 캐시 컬럼 포함
   · FOODPET_MENU_TAG      — 카탈로그 mood[] → tag_alias(MOOD_TO_CODE) → canonical.
                             source='seed', review_status='approved' (기존 검증 어휘.
                             이후 LLM 생성분은 pending 으로 들어와 검수를 거친다)
   · FOODPET_MENU_NUTRITION — 카탈로그 영양 + allergens JSON. 승인 상태로 시드
   · FOODPET_EMOTION_EVENT  — 데모 주문 3건의 감정 신호 예시(하이브리드 2계층 시연:
                             emotion_code=조인축 + emotion_raw=자유표현)
   ⚠️ MOOD_TO_CODE 는 docs/oci/ddl.sql 의 tag_alias 시드와 동기 유지할 것.
============================================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_FOODS } from "../src/data/shopCatalog.js";
import { GWANGJU_ORDERS } from "../src/data/gwangjuShops.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "docs", "oci", "seed.sql");

// ddl.sql tag_alias 시드와 동일 매핑(동기 유지)
const MOOD_TO_CODE = {
  위로: "EMO_COMFORT_NEEDED",
  우울: "EMO_GLOOMY",
  꿀꿀함: "EMO_GLOOMY",
  스트레스: "EMO_STRESSED",
  피곤: "EMO_LOW_ENERGY",
  기쁨: "EMO_HAPPY",
  심심: "EMO_BORED",
  균형: "EMO_BALANCED",
  운동후: "EMO_POST_WORKOUT",
  아침: "SIT_MORNING",
  추움: "SIT_COLD",
  더움: "SIT_HOT",
  여름: "SIT_HOT",
};

const q = (v) => (v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
const n = (v) => (typeof v === "number" && Number.isFinite(v) ? String(v) : "NULL");

const lines = [];
lines.push("-- ============================================================================");
lines.push("-- docs/oci/seed.sql — 카탈로그 파생 시드 (생성물: scripts/seed-adb-enrichment.mjs)");
lines.push(`-- 생성 기준 카탈로그: ${ALL_FOODS.length}개 메뉴. 카탈로그 재생성 시 이 파일도 재생성할 것`);
lines.push("-- (menu_id 드리프트 방지). 실행 전 ddl.sql(스키마+사전)이 먼저 적용돼 있어야 한다.");
lines.push("-- ============================================================================");
lines.push("");

// 1) MENU_REF — 전체 카탈로그 파생 (얇은 키 + 표시 캐시)
lines.push("-- 1) FOODPET_MENU_REF ---------------------------------------------------------");
const unknownMoods = new Set();
for (const f of ALL_FOODS) {
  const src = f.public ? "mock-public" : "mock";
  lines.push(
    `INSERT INTO foodpet_menu_ref (menu_id, shop_ref, shop_name_cache, name_cache, source_system, last_seen_at) ` +
    `VALUES (${q(f.id)}, ${q(f.shopId)}, ${q(f.shop)}, ${q(f.name)}, ${q(src)}, SYSTIMESTAMP);`
  );
}
lines.push("");

// 2) MENU_TAG — mood[] → canonical (중복 코드 1회)
lines.push("-- 2) FOODPET_MENU_TAG (mood → canonical, seed=approved) -----------------------");
let tagCount = 0;
for (const f of ALL_FOODS) {
  const codes = new Set();
  for (const m of f.mood || []) {
    const code = MOOD_TO_CODE[m];
    if (!code) { unknownMoods.add(m); continue; }
    codes.add(code);
  }
  for (const code of codes) {
    lines.push(
      `INSERT INTO foodpet_menu_tag (menu_id, tag_code, confidence, source, review_status, reviewed_by, reviewed_at) ` +
      `VALUES (${q(f.id)}, ${q(code)}, 1.0, 'seed', 'approved', 'seed-script', SYSTIMESTAMP);`
    );
    tagCount++;
  }
}
lines.push("");

// 3) MENU_NUTRITION — 영양 + allergens JSON (승인 시드)
lines.push("-- 3) FOODPET_MENU_NUTRITION ---------------------------------------------------");
for (const f of ALL_FOODS) {
  const allergens = JSON.stringify(Array.isArray(f.allergens) ? f.allergens : []);
  lines.push(
    `INSERT INTO foodpet_menu_nutrition (menu_id, kcal, carbs, protein, fat, sodium, sugar, fiber, allergens, source, review_status, reviewed_by, reviewed_at) ` +
    `VALUES (${q(f.id)}, ${n(f.kcal)}, ${n(f.carbs)}, ${n(f.protein)}, ${n(f.fat)}, ${n(f.sodium)}, ${n(f.sugar)}, ${n(f.fiber)}, ${q(allergens)}, ${q(f.public ? "mock-public" : "mock-catalog")}, 'approved', 'seed-script', SYSTIMESTAMP);`
  );
}
lines.push("");

// 4) EMOTION_EVENT — 데모 주문 3건의 감정 신호 예시(하이브리드 2계층 시연)
lines.push("-- 4) FOODPET_EMOTION_EVENT (데모 예시 — code=조인축, raw=자유표현) -------------");
const DEMO_UUID = "00000000-0000-4000-8000-demo00000001"; // 데모용 익명 UUID(고정)
const SAMPLE_EMOTION = [
  { code: "EMO_GLOOMY",       raw: "오늘 좀 꿀꿀하고 축 처지는 날이야" },
  { code: "EMO_STRESSED",     raw: "스트레스 받아서 매콤한 게 당겨" },
  { code: "EMO_POST_WORKOUT", raw: "운동 끝! 개운한데 든든한 게 먹고 싶어" },
];
GWANGJU_ORDERS.slice(0, 3).forEach((o, i) => {
  const menuId = String(o.id).replace(/^o-/, "");
  const s = SAMPLE_EMOTION[i] || SAMPLE_EMOTION[0];
  lines.push(
    `INSERT INTO foodpet_emotion_event (user_uuid, menu_id, order_ref, emotion_code, emotion_raw, ordered_at, source) ` +
    `VALUES (${q(DEMO_UUID)}, ${q(menuId)}, ${q(o.id)}, ${q(s.code)}, ${q(s.raw)}, TO_TIMESTAMP(${q(o.date + " 12:00:00")}, 'YYYY-MM-DD HH24:MI:SS'), 'seed');`
  );
});
lines.push("");
lines.push("COMMIT;");
lines.push("");
lines.push("-- 검증(필수): 고아 태그 0행이어야 정상 — ddl.sql 하단 검증 쿼리 실행");

fs.writeFileSync(OUT, lines.join("\n") + "\n", "utf-8");

const refCount = ALL_FOODS.length;
console.log(`menu_ref ${refCount}행, menu_tag ${tagCount}행, nutrition ${refCount}행, emotion_event 3행 → ${path.relative(ROOT, OUT)}`);
if (unknownMoods.size) {
  console.warn(`⚠️ MOOD_TO_CODE 에 없는 mood 어휘(매핑 누락 — alias 추가 필요): ${[...unknownMoods].join(", ")}`);
  process.exitCode = 1;
} else {
  console.log("✓ 카탈로그 mood 어휘 전부 canonical 매핑됨(고아 없음)");
}
