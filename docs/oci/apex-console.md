# FoodPet — APEX 검수 콘솔 명세 (P1-6)

> 작성일: 2026-07-08 · 작성: 랩탑 ClaudeCode (Fable 5)
> 근거: OCI톱4 구현계획서 P1-6 · 체크리스트 §2-5(APEX 콘솔 구현 TODO) · 취합 §8-2(APEX 실화면 지위 격상)
> 목적: 계정 연결 후 사용자가 OCI 콘솔에서 APEX 앱을 빌드할 때 그대로 따라갈 수 있는 화면 명세.
> APEX 앱 빌드 자체는 코드 저장소 밖 "사용자 콘솔 작업"이며, 이 문서는 그 설계도다.
> 전제 산출물: [`docs/oci/ddl.sql`](./ddl.sql)(스키마+사전 시드) · [`docs/oci/seed.sql`](./seed.sql)(카탈로그 파생 시드) · [`api/foodpet-data.js`](../../api/foodpet-data.js)(ORDS 프록시) · `src/data/ociDbSource.js`(보강 어댑터)

> ⚠️ **재정리 개정판 반영(2026-07-08, 데이터모델 재정리 개정안 §8-4/§10-3 승인)** —
> 스키마가 "카탈로그 미러"에서 "의미화 레이어"로 재정리됐다. 이 문서의 화면 명세 중
> 테이블명은 다음으로 치환해 읽는다: `FOODPET_MENU`→`FOODPET_MENU_REF`(얇은 참조 키,
> 영양은 `FOODPET_MENU_NUTRITION` 별도), `FOODPET_SHOP`→**없음**(가게는 요기요/mock 소유,
> 화면 표시는 menu_ref.shop_name_cache), `FOODPET_ORDER_META`→`FOODPET_EMOTION_EVENT`.
> **검수 대상의 본질도 격상**: 단순 데이터 CRUD가 아니라 ① `FOODPET_MENU_TAG`(감성 태그
> 승인/반려) ② `FOODPET_TAG_ALIAS`(자유표현→canonical 매핑 승인, 빈도 임계 초과 군집의
> canonical 승격) ③ `FOODPET_MENU_NUTRITION`(영양·알레르겐 — 알레르겐은 별도 강조) —
> 즉 **"제품 어휘 큐레이션 콘솔"**이다. 앱은 `V_MENU_ENRICHMENT` 뷰(approved만)로 소비한다.

---

## 0. 콘솔의 지위 — "버릴 수 있는 검수 콘솔"

ADB/APEX는 FoodPet 운영 로직의 본체가 아니다. **언제든 폐기해도 데모·서비스가 성립하는
데이터 검수 도구**로만 쓴다(체크리스트 §2-1). 비즈니스 로직은 전부 React/engine/provider
레이어에 잔류한다 — APEX가 사라져도 앱은 mock 카탈로그로 그대로 돈다.

| 구분 | 내용 |
|---|---|
| **APEX에 두는 것** | 메뉴/영양/주문 메타데이터 검수, 감정·식감 태그 보정, `review_status` 관리, 익명 UUID 매핑 확인, CSV import/export |
| **APEX 반입 금지** | **추천 알고리즘**(스코어링·랭킹), **감정 점수 계산**, **쿠폰/보상 정책**, 펫 성장 로직 — 전부 React `engine/` 소관 |
| 사용자 식별 | 익명 UUID만 저장. 실명/전화번호/주소 금지 |
| 요기요 원본 매핑 | 외부 키는 해커톤 IP 정책 확인 전까지 최소화(체크리스트 §2-2) — CSV export에도 포함하지 않는다 |

이 경계를 지켜야 "APEX를 버려도 되는" 상태가 유지된다. APEX 안에 계산 로직(예: kcal 기반
추천 점수 컬럼)을 만들고 싶어지면, 그것은 이 문서 위반이며 `src/engine/` 으로 가야 할 코드다.

---

## 1. 필수 완료 조건 (취합 §8-2)

> **"APEX 실화면 1개 완성"이 계정 연결 후 사용자 콘솔 작업의 필수 완료 조건이다.**

Codex 독립 검토 지적 채택분: 문서(본 명세)만으로는 체크리스트 §5 "권장 최소 구현(APEX 콘솔
1개 화면)" **미달**. 따라서 완료 판정은 다음 둘을 모두 요구한다.

- [ ] 코드 저장소 측: 본 명세 + ddl.sql + 프록시/어댑터 스캐폴드 (P1-1~P1-6)
- [ ] **콘솔 측: §2의 화면 1(메뉴 목록 검수)을 실제 APEX 앱으로 빌드 + §6 스모크 통과** ← 필수

시간이 부족하면 화면 2~4는 생략 가능하지만, **화면 1은 생략 불가**. 화면 1이 Interactive
Grid 하나로 태그·`review_status` 인라인 편집까지 겸할 수 있어 최소 구현 겸용이 된다.

---

## 2. 화면 명세 (4개)

공통: APEX 앱 1개(이름 `FOODPET_REVIEW` 권장), 스키마는 `ddl.sql`의
`FOODPET_MENU` / `FOODPET_SHOP` / `FOODPET_ORDER_META` / `FOODPET_MENU_TAG`.
모든 화면은 조회+보정 전용 — 계산·집계 로직을 페이지 프로세스에 넣지 않는다(§0).

### 화면 1 — 메뉴 목록 검수 (필수, Interactive Grid)

| 항목 | 값 |
|---|---|
| 페이지 타입 | **Interactive Grid** (편집 가능) |
| 소스 | `FOODPET_MENU` (필요 시 `FOODPET_SHOP` 조인으로 가게명 표시) |
| 표시 컬럼 | `menu_id`(읽기전용), `shop_id`, `name`, `category`, `kcal`, `carbs`, `protein`, `fat`, `sodium`, `sugar`, `fiber`, `price`, `source`, `review_status`, `updated_at`(읽기전용) |
| 편집 허용 | 영양값 7종 + `name`/`category`/`review_status`. `menu_id`/`created_at`은 잠금 |
| **영양값 누락 필터** | 저장 필터(Saved Report) `NEEDS_NUTRITION`: `kcal IS NULL OR carbs IS NULL OR protein IS NULL OR fat IS NULL OR sodium IS NULL` — 검수자가 한 클릭으로 "채워야 할 메뉴"만 조회 |
| 보조 필터 | `review_status = 'pending'` 저장 필터 `NEEDS_REVIEW` |
| 저장 동작 | Grid 기본 DML(자동 행 프로세스). 저장 시 `updated_at` 갱신은 ddl.sql의 트리거/디폴트에 위임 — 페이지에 PL/SQL 추가 금지 |

### 화면 2 — 태그 검수 (감정/식감)

| 항목 | 값 |
|---|---|
| 페이지 타입 | Master-Detail (Master: `FOODPET_MENU` 읽기전용 목록, Detail: `FOODPET_MENU_TAG` Interactive Grid) |
| 소스 | `FOODPET_MENU_TAG` — 컬럼: `menu_id`, `tag_type`, `tag_value`, `source`, `review_status` |
| `tag_type` | LOV 고정 2종: `EMOTION`(감정 — 현 mock의 `mood` 값 계열: 위로/우울/기쁨/피곤/추움/더움/균형/운동후 등) · `TEXTURE`(식감 — 현 mock의 `warm` 온도 플래그를 확장하는 신규 축: 따뜻한/차가운/바삭/쫄깃/국물 등) |
| 동작 | 태그 추가/삭제/값 수정만. **태그→추천 가중치 환산은 금지**(그 계산은 `src/engine/` 소관, §0) |
| LOV 관리 | 태그 값 목록은 APEX Static LOV로 시작(테이블 신설 금지 — 스키마는 ddl.sql이 단일 출처) |

### 화면 3 — review_status 변경

| 항목 | 값 |
|---|---|
| 페이지 타입 | 화면 1 Grid의 `review_status` 컬럼 인라인 편집 + (선택) Faceted Search 페이지로 일괄 변경 |
| 상태값 | LOV 고정 3종: **`approved` / `rejected` / `pending`** (기본 `pending`) — ddl.sql의 CHECK 제약과 일치시킬 것 |
| 일괄 변경 | Grid 다중 행 선택 → 컬럼 값 일괄 적용(APEX 기본 기능). 커스텀 승인 워크플로(결재선·알림) 금지 — 과투자 |
| 데모 반영 규칙 | `rejected` 메뉴를 데모에서 제외하는 필터는 **APEX가 아니라 서빙 경로**(§3의 프록시 또는 `ociDbSource`)에서 적용한다. APEX는 상태값 기록까지만 |

### 화면 4 — CSV import/export

| 항목 | 값 |
|---|---|
| Export | 화면 1/2 Interactive Grid 기본 Download(CSV) 사용 — 별도 개발 없음 |
| Import | APEX **Data Load Definition**(`FOODPET_MENU` 대상) — 컬럼 매핑: `name, category, kcal, carbs, protein, fat, sodium, sugar, fiber, price, source` |
| Import 규칙 | 적재 행은 `review_status='pending'`, `source='csv-import'` 로 들어오게 매핑(무검수 데이터가 곧장 `approved` 로 서빙되는 사고 방지) |
| **IP 가드** | export CSV에 요기요 원본 식별자(원본 메뉴 URL, 요기요 내부 ID 등)를 포함하지 않는다 — 해커톤 IP 정책 확인 전까지 외부 키 최소화 원칙(§0) |

---

## 3. 변경 데이터가 FoodPet 데모에 반영되는 경로

APEX에서 고친 값이 데모 화면에 도달하는 파이프라인(체크리스트 §2-5 마지막 항목):

```
APEX 화면 (검수·보정)
   ↓ DML
ADB 테이블 (FOODPET_MENU / FOODPET_MENU_TAG …)
   ↓ ORDS REST (AutoREST 또는 모듈 endpoint, OAuth Client Credentials)
/api/foodpet-data  ← Vercel 서버리스 프록시 (P1-2)
   ↓ JSON (mock 스키마와 동일 형태로 정규화)
src/data/ociDbSource.js  ← getFoods/getOrders/getShops 어댑터 (P1-3)
   ↓
src/data/dataSource.js  ← baseSource 선택 (P1-4) → usePetBrain 등 앱 전체
```

- **활성 조건**: 클라 `VITE_FOODPET_DATA_PROXY=/api/foodpet-data` 설정 시에만 `ociDbSource` 경로 사용.
- **폴백 계약**: 서버 env(`OCI_ADB_ORDS_BASE_URL` 등) 미설정이면 프록시가 **501 `{ error, missing }`** 반환(oci-genai.js 동일 패턴) → 클라는 기존 mock 카탈로그로 폴백. 즉 APEX/ADB가 죽어도 데모는 무중단.
- **상태 필터**: `rejected` 메뉴 제외(및 `pending` 취급 정책)는 이 경로의 프록시/어댑터 계약 — APEX 소관 아님(§2 화면 3).
- 반영 확인 방법: APEX에서 수정 → FoodPet 앱 **새로고침** → 추천 후보/스토어프론트에 수정값 노출(§6 스모크 7단계).

관련 env 이름(값은 Vercel/`.env.local` 로만 주입 — 하드코딩 금지):
`OCI_ADB_ORDS_BASE_URL`, `OCI_ADB_ORDS_CLIENT_ID`, `OCI_ADB_ORDS_CLIENT_SECRET`,
`OCI_ADB_SCHEMA`, (클라) `VITE_FOODPET_DATA_PROXY`.

---

## 4. 접속 정보 기입란 (계정 연결 후 기입 — 시크릿은 적지 말 것)

| 항목 | 값 |
|---|---|
| APEX 앱 URL | *(미기입)* |
| APEX 워크스페이스 | *(미기입)* |
| APEX 앱 이름/ID | *(미기입 — 권장 `FOODPET_REVIEW`)* |
| ADB 인스턴스 이름 / 리전 | *(미기입 — 리전은 구현계획서 §7-4 확정값)* |
| DB 스키마 | *(미기입 — 후보 `FOODPET`, 체크리스트 §2-4)* |
| 검수 계정(로그인 ID) | *(미기입)* |

> ⚠️ 이 표에 **비밀번호·OAuth secret·OCID를 적지 않는다.** URL/워크스페이스/계정명까지만.
> 비밀값은 Vercel env와 로컬 `.env.local`(미추적)로만 관리하며,
> `scripts/check-secrets.mjs` pre-commit 훅이 실키 패턴 커밋을 차단한다.

---

## 5. 콘솔 구축 단계별 체크리스트 (사용자 콘솔 작업)

계정 연결 후 순서대로. 각 단계는 이전 단계 완료를 전제한다.

- [ ] **1. ADB 생성** — Autonomous Database(Always Free 가능) 생성. compartment/리전은 구현계획서 §7-3/§7-4 확정값. Workload type: Transaction Processing(또는 APEX)
- [ ] **2. 스키마(유저) 생성** — 검수 전용 스키마(예: `FOODPET`) 생성, 최소 권한만 부여. ADMIN 계정으로 앱을 빌드하지 않는다
- [ ] **3. `docs/oci/ddl.sql` 실행** — SQL Worksheet에서 P1-1 DDL 실행. 스키마 정의는 이 파일이 단일 출처 — 콘솔에서 즉석 컬럼 추가 금지(변경은 ddl.sql 수정 → 재실행)
- [ ] **4. ORDS 활성화** — 스키마 REST Enable + 대상 테이블 AutoREST(또는 모듈 endpoint) 활성화, OAuth Client 생성 → base URL/client ID·secret을 Vercel env로 (§3)
- [ ] **5. APEX 앱 생성** — 워크스페이스 생성(스키마 연결) → 앱 `FOODPET_REVIEW` 생성 → §4 기입란 채우기
- [ ] **6. 화면 1 빌드** — §2 화면 1(메뉴 목록 검수 Interactive Grid + `NEEDS_NUTRITION` 필터). **여기까지가 필수 완료 조건(§1)** — 화면 2~4는 여력 시
- [ ] **7. 샘플 3메뉴 스모크** — §6 절차 통과

---

## 6. 스모크 테스트 (체크리스트 §2-6)

- [ ] 1. ADB에 샘플 메뉴 **3개** insert (`review_status='pending'`)
- [ ] 2. APEX 화면 1에서 3개 메뉴가 보이는지 확인, `NEEDS_NUTRITION` 필터 동작 확인
- [ ] 3. APEX에서 메뉴 **1개의 태그(또는 영양값) 수정** + `review_status='approved'` 변경
- [ ] 4. `VITE_FOODPET_DATA_PROXY` + 서버 env 설정 상태에서 FoodPet 앱 **새로고침**
- [ ] 5. 수정된 값이 추천 후보/스토어프론트에 반영되는지 확인 (§3 경로 검증)
- [ ] 6. 서버 env 제거(또는 프록시 501 유도) 후 새로고침 → **mock 데이터로 정상 폴백** 확인
- [ ] 7. 결과를 협의 공간 현장테스트(/council 테스트) 절차로 기록 (구현계획서 §5-5)

---

*본 명세는 P1-6 산출물이다. APEX 빌드 중 명세와 콘솔 현실이 다르면(예: AutoREST 제약)
이 문서를 고치고 커밋한다 — 콘솔 임기응변으로 스키마/경계(§0)를 바꾸지 않는다.*
