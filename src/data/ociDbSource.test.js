/* ============================================================================
   ociDbSource(보강 오버레이) 유닛 테스트 — 재정리 개정판 계약 고정
   ----------------------------------------------------------------------------
   핵심 계약:
   ① env 부재 시 보강 경로 비활성(ociDbAvailable=false), getMenuEnrichment reject
   ② groupEnrichment: 뷰 행(menu×tag, 영양 반복) → 메뉴별 { tags, nutrition }
   ③ applyEnrichment 안전 병합 의미론:
      - canonical 태그 → 엔진 mood 어휘 역매핑 union(기존 신호 보존)
      - 영양은 승인 non-null 필드만 덮어씀
      - allergens: 승인 배열(빈 배열 포함)만 교체, null(미검수)은 원본 유지
        — 안전 가드레일을 보강이 무력화하지 못하게 하는 핵심
============================================================================ */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ociDbAvailable, getMenuEnrichment, groupEnrichment, applyEnrichment, CODE_TO_MOOD,
} from "./ociDbSource.js";

test("env 부재: 보강 경로 비활성 + getMenuEnrichment 는 reject(상위가 보강 생략)", async () => {
  assert.equal(ociDbAvailable(), false); // Node 테스트 환경 = import.meta.env 없음
  await assert.rejects(() => getMenuEnrichment(), /미설정/);
});

test("groupEnrichment: menu×tag 행 → 메뉴별 tags 배열 + 영양 1회 추출", () => {
  const rows = [
    { menu_id: "11", tag_code: "EMO_COMFORT_NEEDED", tag_kind: "emotion", tag_label: "위로가 필요함", valence: "-0.4", arousal: "0.3", confidence: 1, kcal: "520", carbs: 40, protein: 24, fat: 18, sodium: 1650, sugar: 7, fiber: 5, allergens: '["shellfish","soy"]' },
    { menu_id: "11", tag_code: "SIT_COLD", tag_kind: "situation", tag_label: "춥거나 비 오는 날", valence: null, arousal: null, confidence: 1, kcal: "520", carbs: 40, protein: 24, fat: 18, sodium: 1650, sugar: 7, fiber: 5, allergens: '["shellfish","soy"]' },
    { menu_id: "12", tag_code: null, kcal: null, allergens: null }, // 태그·영양 승인 없음
  ];
  const map = groupEnrichment(rows);
  const m11 = map.get("11");
  assert.equal(m11.tags.length, 2);
  assert.deepEqual(m11.tags.map((t) => t.code), ["EMO_COMFORT_NEEDED", "SIT_COLD"]);
  assert.equal(m11.nutrition.kcal, 520);            // 문자열 → 숫자화
  assert.equal(m11.tags[0].valence, -0.4);
  assert.deepEqual(m11.nutrition.allergens, ["shellfish", "soy"]); // JSON 파싱
  const m12 = map.get("12");
  assert.deepEqual(m12.tags, []);
  assert.equal(m12.nutrition, null);                // 승인 영양 없음 → null
});

test("applyEnrichment: canonical→mood 역매핑 union + 영양 non-null 만 덮어씀", () => {
  const foods = [
    { id: 11, name: "김치찌개", mood: ["우울"], kcal: 500, sodium: 1600, allergens: ["soy"] },
    { id: 99, name: "무보강메뉴", mood: ["기쁨"], kcal: 300, allergens: [] },
  ];
  const map = groupEnrichment([
    { menu_id: "11", tag_code: "EMO_COMFORT_NEEDED", tag_kind: "emotion", tag_label: "위로가 필요함", kcal: 520, carbs: null, allergens: null },
  ]);
  const out = applyEnrichment(foods, map);
  assert.notEqual(out, foods);                       // 비파괴(새 배열)
  assert.deepEqual(out[0].mood, ["우울", "위로"]);   // union — 기존 신호 보존 + 역매핑 추가
  assert.equal(out[0].kcal, 520);                    // 승인값 덮어씀
  assert.equal(out[0].sodium, 1600);                 // null 필드는 원본 유지
  assert.deepEqual(out[0].adbTags.map((t) => t.code), ["EMO_COMFORT_NEEDED"]);
  assert.deepEqual(out[1], foods[1]);                // 보강 없는 메뉴는 불변
});

test("applyEnrichment 안전 계약: allergens null(미검수)은 원본 유지, 승인 배열만 교체", () => {
  const foods = [{ id: 1, name: "치즈버거", mood: [], allergens: ["dairy", "gluten"] }];
  // 미검수(null) → 가드레일 원본 유지
  const nullMap = groupEnrichment([{ menu_id: "1", tag_code: null, allergens: null }]);
  assert.deepEqual(applyEnrichment(foods, nullMap)[0].allergens, ["dairy", "gluten"]);
  // 승인 빈 배열(확인된 알레르겐 없음) → 교체
  const emptyMap = groupEnrichment([{ menu_id: "1", tag_code: null, kcal: 620, allergens: "[]" }]);
  assert.deepEqual(applyEnrichment(foods, emptyMap)[0].allergens, []);
  // 승인 배열 → 교체
  const arrMap = groupEnrichment([{ menu_id: "1", tag_code: null, kcal: 620, allergens: '["dairy"]' }]);
  assert.deepEqual(applyEnrichment(foods, arrMap)[0].allergens, ["dairy"]);
});

test("CODE_TO_MOOD: 사전 canonical 코드가 엔진 어휘로 전부 역매핑된다(동기 검증)", () => {
  // ddl.sql 사전 시드의 12개 코드와 동기 — 하나라도 빠지면 mood 합류가 누락된다
  const codes = [
    "EMO_COMFORT_NEEDED", "EMO_GLOOMY", "EMO_STRESSED", "EMO_LOW_ENERGY", "EMO_HAPPY",
    "EMO_BORED", "EMO_BALANCED", "EMO_REWARDING", "EMO_POST_WORKOUT",
    "SIT_MORNING", "SIT_COLD", "SIT_HOT",
  ];
  for (const c of codes) assert.ok(CODE_TO_MOOD[c], `${c} 역매핑 누락`);
});
