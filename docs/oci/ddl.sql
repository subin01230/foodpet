-- ============================================================================
--  docs/oci/ddl.sql — FoodPet Oracle Autonomous Database(23ai) DDL
-- ----------------------------------------------------------------------------
--  목적: 구현계획서 P1-1(메뉴/가게/주문메타/태그) + P2-1(임베딩) 스키마 정의.
--  ADB/APEX 는 "버릴 수 있는 검수 콘솔"이다 — LLM 이 생성한 영양값·태그를
--  사람이 승인/반려하는 용도까지만 쓰고, 비즈니스 로직(추천·성장 계산)은
--  절대 이 DB 로 반입하지 않는다(로직은 클라이언트/서버리스 함수가 소유).
--
--  ── 데이터 정책 (파일 전체에 적용) ─────────────────────────────────────────
--  · 요기요 원본 매핑 외부키 최소화: 해커톤 IP 정책 확인 전까지 요기요 내부
--    식별자(원본 가게/메뉴/주문 ID) 컬럼을 의도적으로 두지 않는다. 정책 확인
--    후 필요해지면 ALTER TABLE 로 nullable 컬럼을 추가한다(스키마 재작성 금지).
--  · 사용자 식별은 익명 UUID 단일 원칙: FOODPET_ORDER_META.user_uuid 만 허용.
--    실명/전화/주소 등 개인식별 컬럼은 어떤 테이블에도 만들지 않는다.
--  · 검수 파이프라인: source(데이터 출처) + review_status(pending→approved/
--    rejected) 컬럼이 검수 콘솔의 전부다. APEX 화면은 이 두 컬럼만 조작한다.
--  · updated_at 은 DB 트리거 없이 앱/APEX 갱신 시점에 함께 써 넣는다
--    (트리거 = 로직 반입이므로 두지 않는다).
--
--  실행 대상: Oracle Autonomous Database 23ai (VECTOR 타입 필요).
--  재실행이 필요하면 아래 DROP 블록의 주석을 해제해 사용한다(기본은 비활성 —
--  검수 콘솔이라도 실수로 검수 이력을 날리지 않기 위함).
-- ============================================================================

-- 재실행용 정리 블록 (필요 시 주석 해제; 23ai 의 IF EXISTS 문법)
-- DROP TABLE IF EXISTS foodpet_menu_embedding CASCADE CONSTRAINTS;
-- DROP TABLE IF EXISTS foodpet_menu_tag       CASCADE CONSTRAINTS;
-- DROP TABLE IF EXISTS foodpet_order_meta     CASCADE CONSTRAINTS;
-- DROP TABLE IF EXISTS foodpet_menu           CASCADE CONSTRAINTS;
-- DROP TABLE IF EXISTS foodpet_shop           CASCADE CONSTRAINTS;

-- ----------------------------------------------------------------------------
-- 1. FOODPET_SHOP — 가게 (mock: gwangjuShops.js 가상 가맹점 + 북구 공공데이터)
--    shop_id 는 mock 의 슬러그("dm-kalguksu" 등)를 그대로 적재할 수 있게 문자형.
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_shop (
  shop_id        VARCHAR2(64)   NOT NULL,
  name           VARCHAR2(200)  NOT NULL,
  area           VARCHAR2(100),                 -- 상권/동 단위 지역명(예: 동명동)
  category       VARCHAR2(100),                 -- 업종(한식/분식/치킨 …)
  source         VARCHAR2(40)   DEFAULT 'mock' NOT NULL,
  review_status  VARCHAR2(20)   DEFAULT 'pending' NOT NULL,
  created_at     TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at     TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_foodpet_shop PRIMARY KEY (shop_id),
  CONSTRAINT ck_foodpet_shop_review
    CHECK (review_status IN ('pending', 'approved', 'rejected'))
);

COMMENT ON TABLE  foodpet_shop IS
  '가게 마스터. 요기요 원본 가게 ID 는 IP 정책 확인 전까지 저장하지 않는다(파일 머리 주석 참조).';
COMMENT ON COLUMN foodpet_shop.shop_id       IS '가게 식별자(내부 슬러그). 요기요 원본 키 아님.';
COMMENT ON COLUMN foodpet_shop.source        IS '데이터 출처: mock / public-data / yogiyo / manual 등.';
COMMENT ON COLUMN foodpet_shop.review_status IS '검수 상태: pending(기본) / approved / rejected. APEX 검수 콘솔이 갱신.';
COMMENT ON COLUMN foodpet_shop.updated_at    IS '갱신 시각. 트리거 없이 앱/APEX 가 갱신 시 함께 기록.';

-- ----------------------------------------------------------------------------
-- 2. FOODPET_MENU — 메뉴 + 영양값 (현재 109개; 체크리스트 P1-1 예시 컬럼 그대로)
--    영양값은 LLM/공공데이터로 채워지므로 전부 nullable — 검수(review_status)
--    를 통과해야 신뢰 데이터로 취급한다.
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_menu (
  menu_id        VARCHAR2(64)   NOT NULL,
  shop_id        VARCHAR2(64)   NOT NULL,
  name           VARCHAR2(200)  NOT NULL,
  category       VARCHAR2(100),                 -- 메뉴 분류(국밥/샐러드 …)
  kcal           NUMBER(7, 1),                  -- 열량(kcal)
  carbs          NUMBER(7, 1),                  -- 탄수화물(g)
  protein        NUMBER(7, 1),                  -- 단백질(g)
  fat            NUMBER(7, 1),                  -- 지방(g)
  sodium         NUMBER(8, 1),                  -- 나트륨(mg)
  sugar          NUMBER(7, 1),                  -- 당류(g)
  fiber          NUMBER(7, 1),                  -- 식이섬유(g)
  source         VARCHAR2(40)   DEFAULT 'mock' NOT NULL,
  review_status  VARCHAR2(20)   DEFAULT 'pending' NOT NULL,
  created_at     TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at     TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_foodpet_menu PRIMARY KEY (menu_id),
  CONSTRAINT fk_foodpet_menu_shop
    FOREIGN KEY (shop_id) REFERENCES foodpet_shop (shop_id),
  CONSTRAINT ck_foodpet_menu_review
    CHECK (review_status IN ('pending', 'approved', 'rejected'))
);

COMMENT ON TABLE  foodpet_menu IS
  '메뉴 + 영양값. LLM 생성 영양값은 review_status=pending 으로 들어와 APEX 검수 후 approved 로 승격.';
COMMENT ON COLUMN foodpet_menu.menu_id       IS '메뉴 식별자(내부). 요기요 원본 메뉴 키 아님.';
COMMENT ON COLUMN foodpet_menu.source        IS '영양값 출처: mock / mfds-api(식약처) / llm / manual 등.';
COMMENT ON COLUMN foodpet_menu.review_status IS '검수 상태: pending(기본) / approved / rejected.';

-- ----------------------------------------------------------------------------
-- 3. FOODPET_ORDER_META — 주문 메타 (감정×주문 데이터 자산의 원장)
--    사용자는 익명 UUID 로만 식별한다. 실명/전화/주소 컬럼 금지(파일 머리 주석).
--    주문 원본은 요기요 소유이므로 여기는 "펫 성장/감정 기록에 필요한 메타"만.
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_order_meta (
  order_meta_id  NUMBER         GENERATED ALWAYS AS IDENTITY,
  user_uuid      VARCHAR2(36)   NOT NULL,       -- 익명 사용자 UUID(클라 생성) — 유일한 사용자 식별자
  menu_id        VARCHAR2(64)   NOT NULL,
  ordered_at     TIMESTAMP,                     -- 주문 시각(펫 성장 타임라인 축)
  price          NUMBER(10),                    -- 주문 금액(원) — 통계용, nullable
  emotion        VARCHAR2(40),                  -- 주문 시점 사용자 감정 입력(기뻐/피곤 …)
  source         VARCHAR2(40)   DEFAULT 'mock' NOT NULL,
  review_status  VARCHAR2(20)   DEFAULT 'pending' NOT NULL,
  created_at     TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at     TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_foodpet_order_meta PRIMARY KEY (order_meta_id),
  CONSTRAINT fk_foodpet_order_menu
    FOREIGN KEY (menu_id) REFERENCES foodpet_menu (menu_id),
  CONSTRAINT ck_foodpet_order_review
    CHECK (review_status IN ('pending', 'approved', 'rejected'))
);

COMMENT ON TABLE  foodpet_order_meta IS
  '주문 메타(감정×주문 자산). 개인식별정보 없음 — user_uuid(익명) 외 사용자 컬럼 추가 금지.';
COMMENT ON COLUMN foodpet_order_meta.user_uuid     IS '익명 사용자 UUID. 실명/전화/주소 등 PII 매핑 금지.';
COMMENT ON COLUMN foodpet_order_meta.emotion       IS '주문 시점 감정 태그(사용자 입력). 추천 근거 데이터.';
COMMENT ON COLUMN foodpet_order_meta.source        IS '데이터 출처: mock / app(실사용 기록) 등.';
COMMENT ON COLUMN foodpet_order_meta.review_status IS '검수 상태: pending(기본) / approved / rejected. 이상치(중복 적재 등) 반려용.';

-- ----------------------------------------------------------------------------
-- 4. FOODPET_MENU_TAG — 메뉴 감성/질감 태그 (LLM 생성 → APEX 검수 대상의 본체)
--    한 메뉴에 여러 태그 행 허용(감정별·질감별 분리 적재).
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_menu_tag (
  tag_id           NUMBER        GENERATED ALWAYS AS IDENTITY,
  menu_id          VARCHAR2(64)  NOT NULL,
  emotion_tag      VARCHAR2(40),                -- 어울리는 감정(위로/축하/해장 …)
  texture_tag      VARCHAR2(40),                -- 질감(바삭/쫄깃/부드러움 …)
  temperature_tag  VARCHAR2(40),                -- 온도감(뜨끈/시원 …)
  heaviness_tag    VARCHAR2(40),                -- 포만감(든든/가벼움 …)
  source           VARCHAR2(40)  DEFAULT 'llm' NOT NULL,
  review_status    VARCHAR2(20)  DEFAULT 'pending' NOT NULL,
  created_at       TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at       TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_foodpet_menu_tag PRIMARY KEY (tag_id),
  CONSTRAINT fk_foodpet_tag_menu
    FOREIGN KEY (menu_id) REFERENCES foodpet_menu (menu_id),
  CONSTRAINT ck_foodpet_tag_review
    CHECK (review_status IN ('pending', 'approved', 'rejected'))
);

COMMENT ON TABLE  foodpet_menu_tag IS
  '메뉴 감성 태그. LLM 이 생성(pending) → APEX 검수 콘솔에서 approved/rejected 처리. 승인분만 추천에 사용.';
COMMENT ON COLUMN foodpet_menu_tag.emotion_tag   IS '이 메뉴가 어울리는 감정 상황 태그.';
COMMENT ON COLUMN foodpet_menu_tag.texture_tag   IS '질감 태그(바삭/쫄깃 등).';
COMMENT ON COLUMN foodpet_menu_tag.source        IS '태그 출처: llm / manual 등.';
COMMENT ON COLUMN foodpet_menu_tag.review_status IS '검수 상태: pending(기본) / approved / rejected.';

-- ----------------------------------------------------------------------------
-- 5. FOODPET_MENU_EMBEDDING — 메뉴 임베딩 (P2-1, Vector Search 확장 설계)
--    ⚠️ 현 109개 메뉴에는 Vector Search 가 과투자다 — 이 테이블은 "확장 시
--    스키마 재작성이 없도록" 미리 정의만 해 둔다. 벡터 인덱스(HNSW/IVF)도
--    데이터가 늘기 전까지 만들지 않는다(109행은 풀스캔이 더 싸다).
--    임베딩 차원은 모델 확정 후 지정한다 — 확정되면 VECTOR(차원, FLOAT32) 로
--    ALTER 하거나 재생성한다(예: cohere.embed-multilingual-v3 → VECTOR(1024, FLOAT32)).
--    review_status/updated_at 없음(예외 허용): 임베딩은 검수 대상이 아니라
--    파생물이므로, 갱신 대신 모델·원문 단위로 새 행을 쌓고 교체한다.
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_menu_embedding (
  embedding_id     NUMBER         GENERATED ALWAYS AS IDENTITY,
  menu_id          VARCHAR2(64)   NOT NULL,
  embedding_text   CLOB,                        -- 임베딩 입력 원문 보존(메뉴명+태그+설명 합성문) — 재임베딩·디버깅용
  embedding_model  VARCHAR2(120),               -- 생성 모델 식별자(env 의 모델명 기록; 모델 교체 시 행 구분 키)
  embedding        VECTOR,                      -- 23ai VECTOR. 차원·포맷은 모델 확정 후 고정(위 주석 참조)
  created_at       TIMESTAMP      DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_foodpet_menu_embedding PRIMARY KEY (embedding_id),
  CONSTRAINT fk_foodpet_emb_menu
    FOREIGN KEY (menu_id) REFERENCES foodpet_menu (menu_id)
);

COMMENT ON TABLE  foodpet_menu_embedding IS
  '메뉴 임베딩(확장 설계). 원문(embedding_text)을 함께 보존해 모델 교체 시 재임베딩 가능. 벡터 인덱스는 데이터 확장 시 추가.';
COMMENT ON COLUMN foodpet_menu_embedding.embedding_text  IS '임베딩 입력 원문(CLOB). 어떤 텍스트로 만든 벡터인지 추적하는 근거.';
COMMENT ON COLUMN foodpet_menu_embedding.embedding_model IS '임베딩 생성 모델명. 서로 다른 모델의 벡터를 섞어 검색하지 않기 위한 구분 키.';
COMMENT ON COLUMN foodpet_menu_embedding.embedding       IS '23ai VECTOR 타입. 차원은 임베딩 모델 확정 후 VECTOR(차원, FLOAT32) 로 지정.';

-- ----------------------------------------------------------------------------
-- 인덱스 — FK(menu_id/shop_id) 조인 경로 + 검수 콘솔의 review_status 필터.
--    (PK 인덱스는 자동 생성이므로 별도 정의 없음)
-- ----------------------------------------------------------------------------
CREATE INDEX idx_fp_menu_shop     ON foodpet_menu           (shop_id);
CREATE INDEX idx_fp_menu_review   ON foodpet_menu           (review_status);
CREATE INDEX idx_fp_shop_review   ON foodpet_shop           (review_status);
CREATE INDEX idx_fp_order_menu    ON foodpet_order_meta     (menu_id);
CREATE INDEX idx_fp_order_user    ON foodpet_order_meta     (user_uuid);
CREATE INDEX idx_fp_order_review  ON foodpet_order_meta     (review_status);
CREATE INDEX idx_fp_tag_menu      ON foodpet_menu_tag       (menu_id);
CREATE INDEX idx_fp_tag_review    ON foodpet_menu_tag       (review_status);
CREATE INDEX idx_fp_emb_menu      ON foodpet_menu_embedding (menu_id);

-- 벡터 인덱스는 의도적으로 생략(109행 규모 과투자 금지). 확장 시 예:
-- CREATE VECTOR INDEX idx_fp_emb_vec ON foodpet_menu_embedding (embedding)
--   ORGANIZATION INMEMORY NEIGHBOR GRAPH DISTANCE COSINE;
