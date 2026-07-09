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
import { execSync, spawnSync } from "node:child_process";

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

// 키 파일은 내용이 아니라 "존재" 자체가 사고 — 확장자로 즉시 차단(바이너리 월렛 포함).
// (.pem/.p12/.pfx/.key/.jks/.keystore/.sso, oci api key/월렛 관용 파일명)
const KEYFILE_RE = /\.(pem|p12|pfx|key|jks|keystore|sso|ppk)$|(^|\/)(ewallet\.p12|cwallet\.sso|oci_api_key|.*_private\.pem)$/i;

if (mode === "--all") {
  // 추적 파일 전수. 확장자 화이트리스트(구 방식)는 .pem/.env.local 등을 놓쳤다 →
  // git grep -I(바이너리 자동 제외)로 전 텍스트 파일을 스캔하고, 바이너리 키파일은
  // 파일명 규칙으로 별도 차단(검증 지적 반영).
  const tracked = sh("git ls-files").split("\n").filter(Boolean);
  for (const f of tracked) {
    if (KEYFILE_RE.test(f)) hits.push(`${f}: 키/월렛 파일(추적 금지)`);
  }
  for (const p of PATTERNS) {
    // -I: 바이너리 제외, -l: 파일명만, -P: PCRE(\b·(?:) 지원), -e: 선행 '-' 패턴 안전 전달.
    // git grep 종료코드: 0=매치, 1=매치없음, >1=에러. 1 은 정상(무매치), 그 외는 크래시로 처리
    // (구 버전은 에러를 catch 로 삼켜 조용히 통과 — 잡으려던 바로 그 실패였다).
    const r = spawnSync("git", ["grep", "-I", "-l", "-P", "-e", p.re.source], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (r.status > 1 || r.error) {
      console.error(`✖ check-secrets: git grep 실행 실패 (${p.name}) — ${r.stderr || r.error}`);
      process.exit(2);
    }
    for (const f of (r.stdout || "").split("\n").filter(Boolean)) hits.push(`${f}: ${p.name}`);
  }
} else {
  // 스테이징 파일: 바이너리는 diff 에 '추가 줄'이 안 잡히므로 numstat 로 먼저 검사.
  // '-\t-\tpath' = 바이너리. 키파일 확장자는 무조건 차단, 문서/이미지류 안전
  // 확장자(내용에 텍스트 시크릿이 실릴 개연성 낮음 — ERD PDF·프리뷰 이미지 등)는
  // 통과, 그 외 미지의 바이너리는 차단(월렛/키스토어 방어 유지).
  const SAFE_BINARY_RE = /\.(pdf|png|jpe?g|gif|webp|ico|woff2?)$/i;
  const numstat = sh("git diff --cached --numstat --no-color");
  for (const line of numstat.split("\n").filter(Boolean)) {
    const m = line.match(/^(\S+)\t(\S+)\t(.+)$/);
    if (!m) continue;
    const [, added, , path] = m;
    if (KEYFILE_RE.test(path)) hits.push(`${path}: 키/월렛 파일(추적 금지)`);
    else if (added === "-" && !SAFE_BINARY_RE.test(path)) {
      hits.push(`${path}: 미지의 바이너리 신규/변경 — 내용 검사 불가(수동 확인 필요)`);
    }
  }
  // 텍스트 추가 줄 패턴 검사(기존 줄 오탐 없음)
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
