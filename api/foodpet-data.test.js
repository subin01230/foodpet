/* ============================================================================
   /api/foodpet-data 프록시 유닛 테스트 (검증 지적 반영분 고정)
   ----------------------------------------------------------------------------
   토큰 캐시·리소스 매핑·스키마 식별자 검증·페이지네이션 limit 를 검사한다.
   실제 ORDS 호출 없이 순수 함수(buildResourceUrl / getAccessToken with 주입)만.
============================================================================ */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RESOURCE_TABLE, buildResourceUrl, getAccessToken, resetTokenCache,
} from "./foodpet-data.js";

const ENV = {
  OCI_ADB_ORDS_BASE_URL: "https://adb.example.oraclecloudapps.com/ords/",
  OCI_ADB_ORDS_CLIENT_ID: "cid",
  OCI_ADB_ORDS_CLIENT_SECRET: "sec",
};

test("RESOURCE_TABLE: orders 는 원장이 아니라 메뉴 조인 뷰(검증 지적 반영)", () => {
  assert.equal(RESOURCE_TABLE.foods, "foodpet_menu");
  assert.equal(RESOURCE_TABLE.shops, "foodpet_shop");
  assert.equal(RESOURCE_TABLE.orders, "foodpet_order_enriched");
});

test("buildResourceUrl: 꼬리 슬래시 흡수 + approved 필터 + limit(페이지 절단 방지)", () => {
  const url = buildResourceUrl(ENV, "foods");
  assert.ok(url.startsWith("https://adb.example.oraclecloudapps.com/ords/foodpet/foodpet_menu/?q="));
  assert.match(url, /limit=500/);           // 기본 25행 절단 방지
  assert.match(url, /review_status.*approved/); // 승인분만
});

test("buildResourceUrl: 스키마명 식별자 검증 위반 → null (SQL/URL 주입 차단)", () => {
  assert.equal(buildResourceUrl({ ...ENV, OCI_ADB_SCHEMA: "foodpet/../admin" }, "foods"), null);
  assert.equal(buildResourceUrl({ ...ENV, OCI_ADB_SCHEMA: "bad name" }, "foods"), null);
  assert.ok(buildResourceUrl({ ...ENV, OCI_ADB_SCHEMA: "FOODPET_2" }, "foods")); // 정상 식별자는 통과
});

test("getAccessToken: 토큰 캐시 재사용 + 만료 임박 시 갱신", async () => {
  resetTokenCache();
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return { ok: true, text: async () => JSON.stringify({ access_token: `tok${calls}`, expires_in: 3600 }) };
  };
  let clock = 1_000_000;
  const now = () => clock;
  assert.equal(await getAccessToken(ENV, { fetchImpl, now }), "tok1");
  assert.equal(await getAccessToken(ENV, { fetchImpl, now }), "tok1"); // 캐시 재사용(재호출 없음)
  assert.equal(calls, 1);
  clock += 3600 * 1000; // 만료 후
  assert.equal(await getAccessToken(ENV, { fetchImpl, now }), "tok2"); // 갱신
  assert.equal(calls, 2);
  resetTokenCache();
});
