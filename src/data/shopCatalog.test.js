import { test } from "node:test";
import assert from "node:assert/strict";
import { BUKGU_SHOPS, BUKGU_STATS } from "./bukguShops.js";
import { ALL_SHOPS, ALL_FOODS, PUBLIC_SHOP_COUNT, templateMenusFor } from "./shopCatalog.js";
import { GWANGJU_SHOPS, GWANGJU_FOODS } from "./gwangjuShops.js";

test("공공데이터 가게: 실존 상호에 평점·리뷰·배달정보를 날조하지 않는다(전부 null)", () => {
  assert.ok(BUKGU_SHOPS.length > 0);
  for (const s of BUKGU_SHOPS) {
    assert.equal(s.public, true);
    assert.equal(s.rating, null);
    assert.equal(s.reviews, null);
    assert.equal(s.eta, null);
    assert.equal(s.fee, null);
    assert.equal(s.minOrder, null);
    assert.ok(s.badges.includes("공공데이터"));
    assert.ok(s.name && s.area && s.address);
  }
});

test("공공데이터 가게 id 는 bk- 접두사로 유일하다", () => {
  const ids = BUKGU_SHOPS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^bk-\d{3}$/);
});

test("병합 카탈로그: 합류한 실가게는 전부 예시 메뉴(sample) 1개 이상 보유", () => {
  const pub = ALL_SHOPS.filter((s) => s.public);
  assert.equal(pub.length, PUBLIC_SHOP_COUNT);
  assert.equal(ALL_SHOPS.length, GWANGJU_SHOPS.length + PUBLIC_SHOP_COUNT);
  for (const s of pub) {
    assert.ok(s.menu.length >= 1, `${s.name}: 예시 메뉴 없음`);
    for (const m of s.menu) {
      assert.equal(m.sample, true, `${s.name}/${m.name}: sample 라벨 누락`);
      assert.ok(m.kcal != null && m.price != null, `${s.name}/${m.name}: 영양·가격 템플릿 누락`);
    }
  }
});

test("ALL_FOODS: id 전역 유일 + 공공데이터 메뉴는 10001+ 오프셋(가상 카탈로그와 무충돌)", () => {
  const ids = ALL_FOODS.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  const pubFoods = ALL_FOODS.filter((f) => f.public);
  assert.ok(pubFoods.length > 0);
  for (const f of pubFoods) {
    assert.ok(f.id >= 10001);
    assert.equal(f.sample, true);
    assert.equal(f.rating, null); // 평점 비상속 확인
  }
  const maxVirtual = Math.max(...GWANGJU_FOODS.map((f) => f.id));
  assert.ok(maxVirtual < 10001);
});

test("templateMenusFor: 복합 카테고리(피자/양식)도 탭 카테고리와 매칭된다", () => {
  assert.ok(templateMenusFor("피자/양식").length >= 1);
  assert.ok(templateMenusFor("한식").length >= 1);
  assert.equal(templateMenusFor("존재하지않는카테고리").length, 0);
});

test("BUKGU_STATS: 발표용 콜드스타트 통계가 온전하다", () => {
  assert.ok(BUKGU_STATS.total >= 6000);
  assert.ok(BUKGU_STATS.tagged > 0 && BUKGU_STATS.tagged < BUKGU_STATS.total);
  assert.ok(BUKGU_STATS.taggedRate > 0 && BUKGU_STATS.taggedRate < 100);
  assert.ok(BUKGU_STATS.dataDate);
});
