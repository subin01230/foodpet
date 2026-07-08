import { test } from "node:test";
import assert from "node:assert/strict";
import { ociProvider, ociCohereProvider, mockRankedIds, MOCK_RERANK_REASON, parseRerankJson } from "./ociProvider.js";
import { applyRerank } from "./geminiProvider.js";
import { getAIProvider } from "./index.js";
import { OCI, resolveAIProvider, AI_PROVIDER } from "../config.js";
import { computeStats } from "../engine/petEngine.js";
import { MOCK_FOODS, MOCK_ORDERS } from "../data/foods.js";

const stats = computeStats(MOCK_ORDERS);

const pool = [
  { id: 11, name: "김치찌개", _contrib: { base: 1 }, _emotionWhy: null },
  { id: 12, name: "된장찌개", _contrib: { base: 1 }, _emotionWhy: null },
  { id: 17, name: "우동", _contrib: { base: 1 }, _emotionWhy: null },
];

test("mockRankedIds+applyRerank: 환각 id(-1)는 버려지고 결과는 항상 순열(안전셋 불변)", () => {
  const out = applyRerank(pool, mockRankedIds(pool));
  assert.equal(out.length, pool.length);
  assert.deepEqual([...out.map((f) => f.id)].sort((a, b) => a - b), [11, 12, 17]);
  assert.deepEqual(out.map((f) => f.id), [12, 17, 11]); // 좌회전 1칸, -1(환각)은 무시
});

test("ociProvider: 프록시·mock 없으면 규칙 base + aiFallback (throw 없음 = 무중단)", async () => {
  const res = await ociProvider.respond({
    text: "룰렛 돌려줘", stats, foods: MOCK_FOODS, context: null, allergies: [],
  });
  assert.equal(res.intent, "roulette");
  assert.ok(res.pool.length > 0);
  assert.equal(res.aiFallback, true);
  assert.equal(res.rerankReason, undefined);
});

test("ociProvider(mock): 재정렬 결과는 base 풀의 순열 + [모의] 라벨 명시(정직 표시)", async () => {
  OCI.mock = true; // 테스트 훅 — VITE_OCI_MOCK=1 과 동일 상태
  try {
    const res = await ociProvider.respond({
      text: "룰렛 돌려줘", stats, foods: MOCK_FOODS, context: null, allergies: [],
    });
    assert.equal(res.rerankReason, MOCK_RERANK_REASON);
    assert.ok(res.pool.length > 1);
    const ids = res.pool.map((f) => f.id);
    assert.equal(new Set(ids).size, ids.length); // 중복 없음 = 순열 유지
    assert.equal(res.aiFallback, undefined);     // mock 은 폴백이 아니라 시연 경로
  } finally {
    OCI.mock = false;
  }
});

test("resolveAIProvider: 비브라우저 환경(오버라이드 소스 없음)에선 상수로 폴백", () => {
  assert.equal(resolveAIProvider(), AI_PROVIDER);
});

test("선택기에 'oci' 가 동일 인터페이스로 등록되어 있다", () => {
  assert.equal(ociProvider.id, "oci");
  assert.equal(ociProvider.variant, "gemini"); // 이원: 기존 oci = Gemini 경로(하위호환)
  assert.equal(typeof ociProvider.respond, "function");
  assert.ok(getAIProvider()); // 등록 맵 로드가 깨지지 않음(현재 환경 기본값 반환)
});

test("이원 등록(계획서 §11): 'oci-cohere' 도 동일 인터페이스·동일 폴백 규약", async () => {
  assert.equal(ociCohereProvider.id, "oci-cohere");
  assert.equal(ociCohereProvider.variant, "cohere");
  const res = await ociCohereProvider.respond({
    text: "룰렛 돌려줘", stats, foods: MOCK_FOODS, context: null, allergies: [],
  });
  assert.equal(res.intent, "roulette");
  assert.equal(res.aiFallback, true); // 프록시 없음 → 규칙 폴백 (gemini 경로와 동일 무중단)
});

test("parseRerankJson: 순수 JSON·코드펜스·서두 섞임 모두 추출, 실패는 {}", () => {
  assert.deepEqual(parseRerankJson('{"rankedIds":[3,1],"reason":"따뜻"}'), { rankedIds: [3, 1], reason: "따뜻" });
  // 모델이 서두·코드펜스를 붙여도 첫 { … } 블록을 파싱
  assert.deepEqual(parseRerankJson('네 결과는:\n```json\n{"rankedIds":[2],"reason":"r"}\n```').rankedIds, [2]);
  assert.deepEqual(parseRerankJson("설명만 하고 JSON 없음"), {});
  assert.deepEqual(parseRerankJson(""), {});
});
