/* ============================================================================
   dataSource 회귀 테스트 (구현계획서 §8-4 채택 항목)
   ----------------------------------------------------------------------------
   "env 부재(데모 기본) 상태에서 기존 mock 동작이 완전 불변인지"를 고정한다.
   Node 테스트 환경에선 import.meta.env 가 undefined → USING_OCI_DB/USING_REMOTE
   가 모두 false → baseSource=mockSource 여야 한다. 이후 어떤 수정에서 선택 로직
   (dataSource.js 삼항)이 뒤집혀도 이 테스트가 회귀를 잡는다.
============================================================================ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dataSource, USING_OCI_DB, USING_REMOTE } from "./dataSource.js";
import { ALL_FOODS, ALL_SHOPS } from "./shopCatalog.js";
import { GWANGJU_ORDERS } from "./gwangjuShops.js";

test("env 부재: OCI ADB·원격 플래그가 모두 false (mock 경로 고정)", () => {
  assert.equal(USING_OCI_DB, false);
  assert.equal(USING_REMOTE, false);
});

test("env 부재: getFoods 가 mock 카탈로그와 동일(개수·대표 항목 불변)", async () => {
  const foods = await dataSource.getFoods();
  assert.equal(foods.length, ALL_FOODS.length);
  // 카탈로그는 이미 영양값이 채워져 있어 enrichFoods 가 원본을 그대로 통과시킨다.
  assert.deepEqual(foods.map((f) => f.id), ALL_FOODS.map((f) => f.id));
});

test("env 부재: getShops/getOrders 도 mock 원본과 동일 개수", async () => {
  assert.equal((await dataSource.getShops()).length, ALL_SHOPS.length);
  assert.equal((await dataSource.getOrders()).length, GWANGJU_ORDERS.length);
});
