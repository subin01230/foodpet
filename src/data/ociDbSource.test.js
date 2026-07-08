/* ============================================================================
   ociDbSource.test.js — 원격 ADB 어댑터 단위 테스트 (node:test, 계획서 P1-3)
   ----------------------------------------------------------------------------
   Node 테스트 환경에는 import.meta.env 가 없다(undefined) — 어댑터의 ?. 가드
   덕분에 PROXY="" 상태로 로드되므로, 이 파일은 그 상태(=env 부재)를 그대로
   "상위 dataSource mock 폴백 계약" 검증에 활용한다. fetch 는 호출되지 않는다.
============================================================================ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ociDbSource, ociDbAvailable, mapMenuRow, mapShopRow, mapOrderRow } from "./ociDbSource.js";

test("ociDbAvailable: env(VITE_FOODPET_DATA_PROXY) 부재 시 false — mock 폴백 전제", () => {
  assert.equal(ociDbAvailable(), false);
});

test("mapMenuRow: DDL 소문자 row → 앱 스키마 (kcal 숫자화, 누락 스칼라 null, 배열 [])", () => {
  // FOODPET_MENU 대표 row — ORDS 는 숫자를 문자열로 줄 수 있다
  const row = {
    menu_id: "m-0001", shop_id: "s-0001", name: "김치찌개", category: "한식",
    kcal: "520", carbs: 40, protein: 24, fat: 18, sodium: 1650, sugar: 7, fiber: 5,
    source: "seed", review_status: "approved",
    // price/warm/meals/weather/mood/allergens 컬럼 누락 시나리오
  };
  const f = mapMenuRow(row);
  assert.equal(f.id, "m-0001");
  assert.equal(f.shopId, "s-0001");
  assert.equal(f.name, "김치찌개");
  assert.equal(f.cat, "한식"); // category → cat
  assert.equal(f.kcal, 520);   // "520" → 520
  assert.equal(typeof f.kcal, "number");
  assert.equal(f.price, null); // 누락 스칼라 → null (날조 금지)
  assert.equal(f.warm, null);
  assert.deepEqual(f.meals, []); // 배열 필드는 엔진 .includes 안전을 위해 []
  assert.deepEqual(f.allergens, []);
  assert.equal(f.reviewStatus, "approved");
});

test("mapMenuRow: 태그류는 배열/JSON 문자열/CSV 전부 수용, 비정상 숫자는 null", () => {
  const f = mapMenuRow({
    menu_id: 7, name: "우동", kcal: "abc",
    meals: ["lunch", "dinner"],           // 배열 그대로
    mood: '["위로","추움"]',              // JSON 문자열
    allergens: "gluten, soy",             // CSV 문자열
  });
  assert.equal(f.id, "7");        // id 는 문자열 통일(varchar2)
  assert.equal(f.kcal, null);     // 숫자화 실패 → null
  assert.deepEqual(f.meals, ["lunch", "dinner"]);
  assert.deepEqual(f.mood, ["위로", "추움"]);
  assert.deepEqual(f.allergens, ["gluten", "soy"]);
});

test("mapShopRow/mapOrderRow: 가게·주문 row 매핑 — 평점 누락 null 통과, 날짜 YYYY-MM-DD", () => {
  const s = mapShopRow({ shop_id: "s-0001", name: "동명골목 옛날손칼국수", category: "한식", min_order: "12000" });
  assert.equal(s.id, "s-0001");
  assert.equal(s.cat, "한식");
  assert.equal(s.minOrder, 12000);
  assert.equal(s.rating, null);   // 평점 날조 금지 — null 그대로
  assert.deepEqual(s.menu, []);   // 평면 응답 — 메뉴 조립은 상위(P1-4) 몫

  const o = mapOrderRow({ order_id: "o-0001", ordered_at: "2026-07-08T12:34:56Z", menu_name: "김치찌개", price: 9000, kcal: "520" });
  assert.equal(o.id, "o-0001");
  assert.equal(o.date, "2026-07-08"); // timestamp → mock 주문과 동일 표기
  assert.equal(o.name, "김치찌개");
  assert.equal(o.kcal, 520);
  assert.equal(o.sodium, null);   // 누락 → null
});

test("PROXY 부재 시 getFoods/getOrders/getShops 는 reject — 상위 mock 폴백 계약", async () => {
  await assert.rejects(() => ociDbSource.getFoods(), /VITE_FOODPET_DATA_PROXY/);
  await assert.rejects(() => ociDbSource.getOrders(), /VITE_FOODPET_DATA_PROXY/);
  await assert.rejects(() => ociDbSource.getShops(), /VITE_FOODPET_DATA_PROXY/);
});
