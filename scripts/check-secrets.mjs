#!/usr/bin/env node
/* ============================================================================
   check-secrets — 커밋 게이트용 시크릿 스캐너 (구현계획서 §8-4 / 서버CC 검토 반영)
   ----------------------------------------------------------------------------
   .env.example 에 실키가 들어간 채 커밋될 뻔한 사고(2026-07-08)의 재발 방지.
   "커밋 전 육안 diff 확인" 같은 인적 규율 대신 커밋 시점 자동 차단이 목적.

   사용:
     node scripts/check-secrets.mjs --staged   # pre-commit 훅: 스테이징된 추가 줄만 검사
     node scripts/check-secrets.mjs --all      # 추적 중인 전체 파일 검사(demo-audit 겸용)

   설치(로컬 훅 — .git/hooks 는 커밋되지 않으므로 clone 마다 1회):
     printf '#!/bin/sh\nnode scripts/check-secrets.mjs --staged || exit 1\n' > .git/hooks/pre-commit
============================================================================ */
import { execSync } from "node:child_process";

const PATTERNS = [
  { re: /-----BEGIN[A-Z ]*PRIVATE KEY-----/, name: "PEM 개인키 헤더" },
  { re: /MII[A-Za-z0-9+/=\\]{60,}/, name: "base64 개인키 본문(MII…)" },
  { re: /ocid1\.(tenancy|user)\.oc1\.\.[a-z0-9]{30,}/, name: "실제 OCI OCID(tenancy/user)" },
  { re: /\b(?:[0-9a-f]{2}:){15}[0-9a-f]{2}\b/, name: "API key fingerprint" },
  { re: /AIza[0-9A-Za-z_-]{30,}/, name: "Google API key" },
];

function sh(cmd) {
  return execSync(cmd, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

const mode = process.argv[2] || "--staged";
const hits = [];

if (mode === "--all") {
  // 추적 파일 전수 — 바이너리 제외를 위해 텍스트 계열 확장자만
  const files = sh("git ls-files").split("\n").filter((f) =>
    /\.(js|jsx|mjs|cjs|ts|json|md|sql|ya?ml|env|example|html|css|txt)$/i.test(f)
  );
  for (const f of files) {
    let text;
    try { text = sh(`git show :"${f}"`); } catch { continue; }
    for (const p of PATTERNS) {
      if (p.re.test(text)) hits.push(`${f}: ${p.name}`);
    }
  }
} else {
  // 스테이징된 diff 의 "추가된 줄"만 검사 — 기존 줄로 인한 오탐 없음
  const diff = sh("git diff --cached --unified=0 --no-color");
  let file = "?";
  for (const line of diff.split("\n")) {
    if (line.startsWith("+++ b/")) { file = line.slice(6); continue; }
    if (!line.startsWith("+") || line.startsWith("+++")) continue;
    for (const p of PATTERNS) {
      if (p.re.test(line)) hits.push(`${file}: ${p.name}`);
    }
  }
}

if (hits.length) {
  console.error("✖ 시크릿 의심 패턴 감지 — 커밋 차단:");
  for (const h of [...new Set(hits)]) console.error("  - " + h);
  console.error("실값은 .env.local(비추적)로만. 우회가 정말 필요하면 git commit --no-verify (비권장).");
  process.exit(1);
}
console.log(`✓ check-secrets(${mode.replace("--", "")}): 시크릿 패턴 없음`);
