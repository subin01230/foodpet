# FoodPet — OCI Functions + API Gateway + Vault 배포 설계 (P2-5/P2-6)

> 작성일: 2026-07-08 · 작성: 노트북 측 Claude Code
> 대상: `test/oci-swap-demo` 브랜치 — `functions/oci-genai-proxy/` (skeleton) · 배포 도메인 `foodpet-murex.vercel.app`
> 목적: 현재 동작 중인 Vercel 서버리스 프록시(`/api/oci-genai`)를 **OCI 네이티브 경로**(API Gateway → Functions → GenAI, 비밀은 Vault)로 옮기는 배포 설계. **발표 증거물 겸 실행 절차서.**
> ⚠ 본 문서의 OCID·URL 은 전부 `<플레이스홀더>` 다. 실값은 절대 커밋 금지 — `scripts/check-secrets.mjs` pre-commit 훅이 실키 패턴을 차단한다.

---

## 0. 요약 (TL;DR)

- **계약은 그대로**: 클라(ociProvider)가 보는 인터페이스는 `POST { variant, system, user } → { text }`, 실패 시 `4xx/5xx { error, ... }`, env 미설정 시 `501 { error, missing }` → mock 폴백. Vercel 판(`api/oci-genai.js`)과 바이트 단위로 동일한 계약이다.
- **바뀌는 것은 비밀 보관뿐**: Vercel env 평문(PEM 통째) → **OCI Vault Secret** + 함수의 **리소스 프린시펄** 조회. env 에는 Secret OCID "포인터"만 남는다.
- **클라 전환은 env 1개**: `VITE_OCI_GENAI_PROXY` 를 Vercel 경로에서 Gateway URL 로 바꾸고 재배포(§5). 실패 시 원복이 곧 롤백.
- **삭감 1순위 방어 문구**: *시간 부족 시 Vercel 프록시가 이미 "OCI GenAI 를 서명 호출한다"는 동작 증거이며, 본 경로(Functions+Gateway+Vault)는 이 문서로 대체 가능하다(삭감 1순위).* 심사 질문("프로덕션이라면 키 관리는?")에 대한 답이 이 문서다.

---

## 1. 아키텍처

```
브라우저 (ociProvider)
   │  POST { variant, system, user }
   ▼
API Gateway  /oci-genai                ← CORS: https://foodpet-murex.vercel.app 만 허용
   │  Function backend
   ▼
OCI Functions  oci-genai-proxy         ← functions/oci-genai-proxy/func.js
   │  ① Vault Secret 조회 (리소스 프린시펄, 웜 컨테이너 메모리 캐시)
   │  ② draft-cavage 요청 서명 (api/_oci-core.js 공통 모듈)
   ▼
OCI Generative AI  /20231130/actions/chat  (gemini | cohere 이원 variant)
```

설계 원칙(구현계획서 준수):

- 함수는 **서명 프록시만** 한다 — 추천/펫 로직 등 비즈니스 로직 반입 금지(ADB/APEX "버릴 수 있는 검수 콘솔" 원칙과 동일 계열).
- 서명·본문·파싱 코드는 `api/_oci-core.js` **공통 모듈 하나**를 Vercel 판과 공유한다(별도 커밋에서 `api/oci-genai.js` 로부터 추출). 두 프록시의 동작 차이 = 비밀 조달 방식 차이뿐임을 코드로 증명.
- 사용자 식별자·요기요 원본 키는 이 경로를 지나지 않는다(익명 UUID 원칙, IP 정책 확인 전 외부키 최소화).

---

## 2. Vault 설계

### 2-1. 구성 요소

| 구성 | 값/정책 | 비고 |
|---|---|---|
| Vault | `foodpet-vault` (가상 프라이빗 볼트 불필요 — 기본) | 해커톤 규모 |
| MEK (Master Encryption Key) | AES 소프트웨어 보호 키 1개 | HSM 보호는 과투자 — 비용/데모 규모 |
| Secret ① | `foodpet-oci-private-key` — API 서명용 개인키 PEM 전체 | 함수 env `OCI_PRIVATE_KEY_SECRET_OCID` 가 가리킴 |
| Secret ② | `foodpet-oci-key-fingerprint` — 키 핑거프린트 | 함수 env `OCI_KEY_FINGERPRINT_SECRET_OCID` 가 가리킴 |

> 핑거프린트는 비밀성이 낮지만 **"서명 재료는 전부 Vault"** 라는 단일 원칙이 발표·감사에 명확해서 함께 넣는다(평문 env 로 둬도 보안상 문제는 없음).

### 2-2. dynamic group + policy 예시 (실 OCID 커밋 금지 — 플레이스홀더)

```text
# dynamic group: foodpet-fn-dg — 해당 컴파트먼트의 Functions 리소스만 포함
ALL {resource.type = 'fnfunc', resource.compartment.id = '<compartment-ocid>'}

# policy: Secret 번들 "읽기"만 — 최소 권한
Allow dynamic-group foodpet-fn-dg to read secret-bundles in compartment <compartment-name>
```

- 더 좁히려면 `where target.secret.id = '<secret-ocid>'` 조건으로 Secret 단위 제한.
- **주의(설계 사실)**: GenAI 호출 서명은 여전히 "사용자 API 키"(draft-cavage)다. 리소스 프린시펄은 **Vault 접근 전용**이고, Vault 는 그 사용자 키의 보관처다.
  - 확장 옵션: policy 를 `use generative-ai-family` 로 넓히고 oci-sdk 로 GenAI 를 리소스 프린시펄 직접 호출하면 사용자 키 자체를 제거할 수 있다 — oci-sdk 도입(func.js TODO) 이후 검토. 현 단계에선 공통 모듈 재사용이 우선.

---

## 3. Functions 배포 절차

```bash
# 0) fn CLI + context (region 예: ap-osaka-1)
fn create context foodpet --provider oracle
fn use context foodpet
#    context 에 compartment/registry 설정 후:

# 1) 애플리케이션 생성 (VCN public/private 서브넷 지정)
fn create app foodpet-app --annotation oracle.com/oci/subnetIds='["<subnet-ocid>"]'

# 2) ⚠ 공통 모듈 복사 — fn build 는 함수 디렉터리만 이미지에 담는다.
#    repo 가독성을 위해 func.js 는 ../../api/_oci-core.js 상대경로를 유지하므로,
#    배포 직전 복사 + import 경로 치환(또는 복사 스크립트)이 필요하다.
cp api/_oci-core.js functions/oci-genai-proxy/_oci-core.js
#    (func.js 의 import 를 "./_oci-core.js" 로 바꾸는 sed 한 줄을 배포 스크립트에 포함)

# 3) 배포
cd functions/oci-genai-proxy && fn deploy --app foodpet-app

# 4) 구성 주입 — 이름만 코드에, 값은 콘솔/CLI 로만
fn config function foodpet-app oci-genai-proxy OCI_TENANCY_OCID '<tenancy-ocid>'
fn config function foodpet-app oci-genai-proxy OCI_USER_OCID '<user-ocid>'
fn config function foodpet-app oci-genai-proxy OCI_REGION 'ap-osaka-1'
fn config function foodpet-app oci-genai-proxy OCI_COMPARTMENT_OCID '<compartment-ocid>'
fn config function foodpet-app oci-genai-proxy OCI_GENAI_MODEL_ID_GEMINI '<model-ocid-or-name>'
fn config function foodpet-app oci-genai-proxy OCI_GENAI_MODEL_ID_COHERE '<model-ocid-or-name>'
fn config function foodpet-app oci-genai-proxy OCI_PRIVATE_KEY_SECRET_OCID '<secret-ocid>'
fn config function foodpet-app oci-genai-proxy OCI_KEY_FINGERPRINT_SECRET_OCID '<secret-ocid>'
```

- `func.yaml`: `timeout: 120`(GenAI 장문 응답 대비 — 서버CC 검토 반영, 기본 30초는 부족), `memory: 256`(경량 프록시).
- Vercel 판과 달리 `OCI_PRIVATE_KEY`/`OCI_KEY_FINGERPRINT` **평문 env 가 없다** — Vault 포인터 2개로 대체된 것이 이 트랙의 요지.

---

## 4. API Gateway

| 항목 | 설정 | 근거 |
|---|---|---|
| Gateway | Public, `<region>` | 브라우저 직접 호출 대상 |
| Deployment route | `POST /oci-genai` → Function backend (`oci-genai-proxy`) | Vercel 경로명(`/api/oci-genai`)과 유사하게 유지해 클라 코드 변경 없이 URL 교체만 |
| CORS | **allowed origins = `https://foodpet-murex.vercel.app` 만.** methods `POST`, headers `Content-Type` | 임의 사이트에서의 호출(토큰 도용) 차단. 로컬 개발 시 `http://localhost:5173` 을 임시 추가했다가 제거 |
| 응답 크기/타임아웃 | Gateway 기본 | 함수 timeout 120초와 함께 §7-7 스모크에서 확인 |

강화 옵션(택 1, 해커톤 필수 아님):

- **API key(usage plan)**: Gateway 사용 요금제 + 키 발급. 단 `VITE_` env 는 번들에 노출되므로 이 키는 "비밀"이 아니라 **rate-limit 식별자** 역할까지만 기대할 것.
- **request header allowlist**: 커스텀 헤더 요구로 단순 스캐너 차단(같은 한계).
- 현 데모 규모에선 CORS 제한 + 함수 본문 상한(64KB) + variant 화이트리스트로 충분하다 — 과투자 금지 원칙.

---

## 5. Vercel → Gateway 전환 절차 (`VITE_OCI_GENAI_PROXY` 교체)

1. Gateway 배포 후 invoke URL 확보: `https://<gw-hash>.apigateway.<region>.oci.customer-oci.com/oci-genai`
2. **직접 스모크** (브라우저 이전 curl 로): §7 의 1·3·4 시나리오가 Gateway URL 에서 통과하는지 확인.
3. Vercel 프로젝트 환경변수 변경: `VITE_OCI_GENAI_PROXY` 를 `/api/oci-genai` → `https://<gateway-url>/oci-genai` 로 교체.
4. **재배포 필수** — `VITE_` 는 빌드타임 주입이라 env 변경만으로는 반영되지 않는다.
5. 배포 후 실기기에서 §7-1(gemini)·§7-2(cohere) 확인.
6. **롤백**: env 를 `/api/oci-genai` 로 원복 + 재배포. **Vercel 프록시(`api/oci-genai.js`)는 삭제하지 않고 병행 유지** — 즉시 롤백 경로이자 발표용 이중 증거.

---

## 6. 이원 variant env (계획서 §11)

- `OCI_GENAI_MODEL_ID_GEMINI` / `OCI_GENAI_MODEL_ID_COHERE` — Vercel 판과 **동일한 이름**을 `fn config` 로 주입한다(공통 모듈 `resolveVariantModel` 이 그대로 동작).
- 한쪽 variant 의 env 만 미설정이면 **그 variant 만 501** → 클라가 규칙 폴백. 부분 실패 격리로 데모 중 한 모델 장애가 전체 UX 를 죽이지 않는다.

---

## 7. 스모크 시나리오 (체크리스트 §4)

| # | 시나리오 | 기대 결과 |
|---|---|---|
| 1 | 정상 `variant:"gemini"` | `200 { text }` |
| 2 | 정상 `variant:"cohere"` | `200 { text }` |
| 3 | `variant:"unknown"` | `400 { error: "unknown variant" }` |
| 4 | 모델 env 1종 제거 | 해당 variant 만 `501 { error, missing }` → 클라 규칙 폴백, 타 variant 정상 |
| 5 | 타 origin(예: codepen)에서 fetch | 브라우저 CORS 차단(preflight 실패) — Gateway 설정 증거 |
| 6 | **§4-6 Vault 권한 제거** — policy detach(또는 dynamic group 에서 제외) 후 콜드 호출 | 함수가 `502 { error: "Vault secret unavailable", detail }` (skeleton 단계는 `501`) — **비밀 에코 없이 명확한 오류**, 클라는 mock/규칙 폴백으로 UX 유지 확인. 검증 후 policy 원복 |
| 7 | 장문 생성(타임아웃) | 120초 내 응답. 초과 시 Gateway `504` → 클라 폴백 (fn 상한 300초, 필요 시 func.yaml 상향) |

> 6번은 "실키가 코드·env 어디에도 없고 Vault 권한이 곧 스위치"라는 발표 포인트를 실증하는 시나리오다. 웜 컨테이너 캐시 때문에 권한 제거 직후엔 성공할 수 있으므로 **함수 재배포 후(콜드)** 확인한다.

---

## 8. 삭감(디스코프) 전략 — 발표 방어

- **시간 부족 시 Vercel 프록시가 증거, 본 경로는 문서로 대체 가능(삭감 1순위).**
- Vercel 프록시는 이미 OCI GenAI 서명 호출·이원 variant·501 폴백까지 라이브로 동작한다. 본 트랙이 더하는 것은 "키를 OCI Vault 로, 엣지를 OCI Gateway 로" 라는 **운영 스토리**이며, 그 설계·정책·절차·스모크는 본 문서가 전부 담고 있다.
- 따라서 발표 시나리오: (라이브) Vercel 프록시 데모 → (슬라이드) 본 문서의 아키텍처 그림 §1 + Vault 정책 §2 로 "프로덕션 전환 경로" 답변. Functions 배포가 완료되면 §7 스모크 결과 스크린샷을 증거로 추가한다.
