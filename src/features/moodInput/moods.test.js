import test from "node:test";
import assert from "node:assert/strict";
import { MOODS, moodReply } from "./moods.js";
import { EMOTIONS } from "../../engine/emotionPrior.js";

test("MOODS 는 6감정, key 는 emotionPrior EMOTIONS 와 일치", () => {
  assert.equal(MOODS.length, 6);
  const keys = MOODS.map((m) => m.key).sort();
  assert.deepEqual(keys, [...EMOTIONS].sort());
});

test("각 mood 는 emoji/label/reply 보유", () => {
  for (const m of MOODS) {
    assert.ok(m.emoji && m.label && m.reply);
  }
});

test("moodReply 는 해당 공감 문구, 없으면 null", () => {
  assert.equal(moodReply("슬픔"), MOODS.find((m) => m.key === "슬픔").reply);
  assert.equal(moodReply("없음"), null);
});
