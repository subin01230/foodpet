/* ============================================================================
   build-menu-embeddings.mjs — 메뉴 임베딩 생성 skeleton
   (실행: node scripts/build-menu-embeddings.mjs [--live] · 구현계획서 P2-2, 체크리스트 §3)
   ----------------------------------------------------------------------------
   FOODPET_MENU_EMBEDDING(ADB Vector Search) 적재용 임베딩의 "원천 텍스트"를
   카탈로그에서 만들어낸다. 기본은 dry-run(텍스트만 JSON 출력, 사람 검수용)이고,
   실제 임베딩 호출(--live)과 insert SQL 생성은 TODO 로 자리만 잡아둔다.

   ⚠ 원칙(체크리스트 §3-1):
     · 임베딩 "생성"은 서버/스크립트 전용 — 클라이언트 반입 금지(키·비용·정합성).
     · 현 규모(메뉴 109개)엔 실시간 벡터 검색은 과투자 — 지금은 확장 설계로만
       깔아두고, 카탈로그가 실데이터(북구 6,393곳 등)로 커질 때 켠다.
     · ADB/APEX 는 "버릴 수 있는 검수 콘솔" — 비즈니스 로직 반입 금지. 이 스크립트의
       산출물은 검수·적재용일 뿐, 앱 런타임은 벡터 테이블을 모른다.
     · 요기요 원본 매핑 외부키는 IP 정책 확인 전까지 최소화 — 내부 카탈로그 id 만 사용.

   파이프라인:
     1) shopCatalog.ALL_FOODS (가상 가맹점 + 공공데이터 실가게 평탄화 카탈로그)
     2) buildEmbeddingText(food): 메뉴명·카테고리·감정 태그·식감 태그(엔진 sensory
        초안 재사용)·영양 요약·알레르겐 → 한국어 한 문단 (순수함수, export)
     3) 기본 dry-run: scripts/menu-embeddings.preview.json 출력 + 콘솔 요약
     4) --live: OCI GenAI embedText 호출(TODO, 경로 A) / ADB DBMS_VECTOR 대안(경로 B)
     5) FOODPET_MENU_EMBEDDING insert SQL 생성(TODO)

   ⚠ 시크릿: 실 OCID/키 하드코딩 절대 금지 — env "이름"만 참조(oci-genai.js 규약).
============================================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_FOODS } from "../src/data/shopCatalog.js";
import { ALLERGENS } from "../src/data/foods.js";
import { deriveSensory } from "../src/engine/foodFeatures.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PREVIEW_PATH = path.join(__dirname, "menu-embeddings.preview.json");

// --live 에 필요한 env 이름(oci-genai.js 의 SIGNING_ENV + 임베딩 모델). 값은 여기 없다.
const REQUIRED_LIVE_ENV = [
  "OCI_TENANCY_OCID", "OCI_USER_OCID", "OCI_KEY_FINGERPRINT", "OCI_PRIVATE_KEY",
  "OCI_REGION", "OCI_COMPARTMENT_OCID", "OCI_GENAI_EMBED_MODEL_ID",
];

// 엔진 통제어휘(TEXTURE_VOCAB) → 한국어 라벨. 문단에 자연스럽게 붙는 수식형으로.
const TEXTURE_KO = {
  soup: "국물이 있는", soft: "부드러운", chewy: "쫄깃한", crispy: "바삭한",
  creamy: "크리미한", fresh: "신선한", rice: "밥 종류의", noodle: "면 종류의",
  fried: "튀긴", saucy: "소스가 진한",
};

/* ── buildEmbeddingText(food) — 임베딩 원천 텍스트 (순수함수) ────────────────
   메뉴 한 개를 "검색 질의와 의미가 닿는" 한국어 한 문단으로 편다.
   · 감정 태그 = food.mood(카탈로그 원본), 식감 태그 = deriveSensory(엔진 초안 재사용
     — 별도 태깅 체계를 새로 만들지 않는다. 사람 검수 sensory 가 있으면 그쪽 우선)
   · 결측 필드는 그 문장만 조용히 생략(빈 카탈로그에도 안전). */
export function buildEmbeddingText(food = {}) {
  const parts = [];
  const sensory = deriveSensory(food);

  // ① 메뉴명 + 카테고리 + 온도/식감 태그
  const temp = sensory.temperature === "warm" ? "따뜻한" : sensory.temperature === "cold" ? "차가운" : "";
  const textures = (sensory.textures || []).map((t) => TEXTURE_KO[t]).filter(Boolean);
  const feel = [temp, ...textures].filter(Boolean).join(", ");
  parts.push(`${food.name || "이름 미상 메뉴"}는 ${food.cat ? `${food.cat} 카테고리의 ` : ""}${feel ? `${feel} ` : ""}메뉴다.`);

  // ② 감정 태그 (추천 엔진의 mood 축 — 검색 질의 "위로되는 음식" 류와 만나는 지점)
  if (Array.isArray(food.mood) && food.mood.length) {
    parts.push(`${food.mood.join(", ")} 같은 기분·상황에 어울린다.`);
  }

  // ③ 영양 요약 (1인분 기준, 있는 값만)
  const nut = [
    food.kcal != null && `약 ${food.kcal}kcal`,
    food.protein != null && `단백질 ${food.protein}g`,
    food.carbs != null && `탄수화물 ${food.carbs}g`,
    food.fat != null && `지방 ${food.fat}g`,
    food.sodium != null && `나트륨 ${food.sodium}mg`,
  ].filter(Boolean);
  if (nut.length) parts.push(`1인분 기준 ${nut.join(", ")}.`);

  // ④ 알레르겐 (안전 가드 — foods.js ALLERGENS 한국어 라벨 재사용)
  if (Array.isArray(food.allergens) && food.allergens.length) {
    parts.push(`알레르기 유발 성분: ${food.allergens.map((k) => ALLERGENS[k] || k).join(", ")}.`);
  } else {
    parts.push("등록된 알레르기 유발 성분 없음.");
  }

  return parts.join(" ");
}

/* ── (TODO · --live 경로 A) OCI GenAI embedText 직접 호출 ────────────────────
   · 모델: cohere.embed-v4.0 — 오사카(ap-osaka-1) 온디맨드 제공(2026-07 확인).
     모델 ID 는 env OCI_GENAI_EMBED_MODEL_ID 로만 주입(코드에 실 ID 고정 금지).
   · 엔드포인트: POST https://inference.generativeai.${OCI_REGION}.oci.oraclecloud.com
                 /20231130/actions/embedText  (body: { inputs: [...], servingMode, compartmentId })
   · 요청 서명: api/oci-genai.js 의 bodySha256/buildSigningString/signString/authHeader
     를 import 해 재사용한다(draft-cavage 규약 동일 — 재구현 금지).
   · 배치: inputs 상한(96개/호출) 기준, 현 카탈로그(publicShops 켜면 213건)도 3회면 충분.

   ── (TODO · --live 경로 B, 대안) ADB 내장 DBMS_VECTOR ────────────────────────
   · 이 스크립트는 preview JSON(텍스트)까지만 만들고, 임베딩은 ADB 안에서
     VECTOR_EMBEDDING() / DBMS_VECTOR.UTL_TO_EMBEDDING 으로 생성하는 분기.
   · 장점: 스크립트에 서명·키가 아예 불필요, 검수 콘솔(APEX) 안에서 완결.
   · 단, ADB 는 "버릴 수 있는 검수 콘솔" 원칙 — 여기에 로직을 축적하지 않는다.
     (경로 선택은 해커톤 크레딧·리전 상황 보고 결정. 기본 권장은 A.)

   ── (TODO) FOODPET_MENU_EMBEDDING insert SQL 생성 ──────────────────────────
   임베딩 결과가 붙으면 아래 형태의 SQL 을 scripts/menu-embeddings.sql 로 출력:
     INSERT INTO FOODPET_MENU_EMBEDDING (MENU_ID, MENU_NAME, EMBED_TEXT, EMBEDDING, EMBED_MODEL)
     VALUES (:id, :name, :text, TO_VECTOR(:vec), :model);
   ※ MENU_ID = 내부 카탈로그 id(요기요 원본 외부키 아님 — IP 정책 확인 전 최소화). */
async function runLive() {
  const missing = REQUIRED_LIVE_ENV.filter((k) => !process.env[k]);
  if (missing.length) {
    // 서버 코드의 "env 미설정 → 501 { error, missing }" 패턴의 스크립트판: 이름만 알려주고 중단
    console.error(`--live 실행 불가 — env 미설정: ${missing.join(", ")}`);
    process.exit(1);
  }
  console.error("--live 는 아직 skeleton 입니다 — 위 TODO(경로 A/B) 구현 후 사용하세요.");
  process.exit(1);
}

// ── dry-run(기본): 텍스트만 생성해 preview JSON 으로 — 사람 검수 후 --live 진행 ──
function runDry() {
  const items = ALL_FOODS.map((f) => ({
    id: f.id,
    name: f.name,
    cat: f.cat,
    shop: f.shop || null,
    sample: !!f.sample,   // 공공데이터 실가게에 부착된 "시연용 예시 메뉴" 여부
    public: !!f.public,   // 공공데이터(북구) 유래 여부
    text: buildEmbeddingText(f),
  }));

  const out = {
    generatedAt: new Date().toISOString(),
    count: items.length,
    embedModel: null, // dry-run — 임베딩 미생성
    items,
  };
  fs.writeFileSync(PREVIEW_PATH, JSON.stringify(out, null, 2), "utf-8");

  const avgLen = Math.round(items.reduce((s, it) => s + it.text.length, 0) / (items.length || 1));
  console.log(`\n임베딩 텍스트 생성(dry-run): ${items.length}건 · 평균 ${avgLen}자`);
  console.log("─".repeat(78));
  for (const it of items.slice(0, 3)) console.log(`✓ [${it.id}] ${it.text}`);
  if (items.length > 3) console.log(`… 외 ${items.length - 3}건`);
  console.log("─".repeat(78));
  console.log(`전체 결과 저장: scripts/${path.basename(PREVIEW_PATH)}  (검수 후 --live 로 임베딩 생성)`);
}

// 직접 실행일 때만 동작 — buildEmbeddingText 를 import 하는 테스트에 부작용 없게
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--live")) await runLive();
  else runDry();
}
