import { test } from "node:test";
import assert from "node:assert/strict";
import { winnerIndex } from "./rouletteWheel.js";

test("winnerIndex 는 빈 룰렛에서 -1", () => {
  assert.equal(winnerIndex(0, 1.23), -1);
});

test("winnerIndex 는 항상 [0, count) 범위", () => {
  for (let count = 1; count <= 8; count++) {
    for (let k = 0; k < 50; k++) {
      const idx = winnerIndex(count, Math.random() * 100);
      assert.ok(idx >= 0 && idx < count, `count=${count} idx=${idx}`);
    }
  }
});

test("winnerIndex 는 각도가 한 칸 돌면 인접 칸을 가리킨다", () => {
  const count = 6;
  const arc = (2 * Math.PI) / count;
  const base = winnerIndex(count, 0);
  const next = winnerIndex(count, arc); // 한 칸만큼 회전
  // 포인터 기준 회전 방향상 인덱스가 1칸 이동(모듈러)해야 함
  assert.equal((base - next + count) % count, 1);
});
