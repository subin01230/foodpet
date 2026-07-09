-- ============================================================================
--  docs/oci/ddl.sql — FoodPet ADB "의미화 레이어" 스키마 (재정리 개정판 v2)
-- ----------------------------------------------------------------------------
--  근거: 협의 공간 "OCI_ADB_데이터모델_재정리_개정안" §8-4(취합) + §10-3(어휘 하이브리드)
--  — primary User 승인(8-5-1/2/3, 10-5-1/2/3, 2026-07-08).
--
--  ── 설계 원칙 ──────────────────────────────────────────────────────────────
--  1) 소유권 경계: 요기요가 소유한 커머스(가게·메뉴·가격·주문)는 복제하지 않는다.
--     ADB에는 "요기요가 만들지 않는, 우리가 생성해야만 존재하는" 의미화 데이터만:
--     감성/질감 태그 · 임베딩 벡터 · 영양 보강 · 감정×주문 신호.
--     → 가게 테이블 없음(shop_name_cache 컬럼으로 검수 화면 가독성만 해결.
--       캐시 "테이블"은 언젠가 컬럼이 자라 미러로 회귀한다 — 컬럼 ≠ 테이블).
--  2) 어휘 하이브리드(§10-3, 3자 만장일치): **조인 축은 통제, 표현은 개방.**
--     emotion_code(정규)로 조인·학습하고, emotion_raw(자유표현 원문)로 펫이
--     말한다. 유일한 금기 = 태그 코드를 펫 대사에 직접 노출하는 것.
--     통제 ≠ 동결 — tag_alias 승격 루프로 어휘는 성장한다.
--  3) 검수 파이프라인: LLM 생성분은 pending → APEX 콘솔에서 사람이 approved/
--     rejected. 앱은 v_menu_enrichment(승인분 사전 조인 뷰)만 읽는다.
--  4) 익명 UUID 단일 식별. PII 컬럼 금지. 요기요 원본 키는 IP 정책 확인 전까지
--     external_menu_id 자리만 예약(기본 미사용).
--  5) 트리거 없음(로직 반입 금지 — "버릴 수 있는 검수 콘솔").
--
--  실행 대상: Oracle Autonomous Database 23ai (VECTOR 타입).
--  시드: 통제 사전·alias는 본 파일 하단(사람이 큐레이션하는 참조 데이터).
--        카탈로그 파생 시드(menu_ref/menu_tag/nutrition)는 scripts/
--        seed-adb-enrichment.mjs 가 docs/oci/seed.sql 로 생성한다(필수 산출물).
-- ============================================================================

-- ── 구 스키마(P1 초판: foodpet_shop/menu/order_meta/…) 마이그레이션 ─────────
--  구 스키마를 이미 ADB에 실행했다면 아래 블록을 1회 실행 후 진행(주석 해제).
--  아직 ADB 미연결(2026-07-08 현재)이면 그대로 두면 된다.
-- DROP VIEW  IF EXISTS foodpet_order_enriched;
-- DROP TABLE IF EXISTS foodpet_menu_embedding CASCADE CONSTRAINTS;
-- DROP TABLE IF EXISTS foodpet_menu_tag       CASCADE CONSTRAINTS;
-- DROP TABLE IF EXISTS foodpet_order_meta     CASCADE CONSTRAINTS;
-- DROP TABLE IF EXISTS foodpet_menu           CASCADE CONSTRAINTS;
-- DROP TABLE IF EXISTS foodpet_shop           CASCADE CONSTRAINTS;

-- ----------------------------------------------------------------------------
-- 1. FOODPET_MENU_REF — 얇은 참조 키 (허브). 카탈로그 복제가 아니다.
--    태그·영양·임베딩·감정신호를 걸기 위한 식별자 + 최소 provenance + 표시 캐시.
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_menu_ref (
  menu_id           VARCHAR2(64)  NOT NULL,   -- 앱 카탈로그 menu id (데모: shopCatalog 파생 / 실서비스: 요기요 ref)
  external_menu_id  VARCHAR2(64),             -- 요기요 원본 메뉴 ID — IP 정책 확인 전까지 미사용(NULL)
  shop_ref          VARCHAR2(64),             -- 가게 참조 문자열. FK 아님 — 가게는 ADB 소유 밖(요기요/mock)
  shop_name_cache   VARCHAR2(200),            -- 검수 화면 표시용 캐시. 신뢰 원본 아님
  name_cache        VARCHAR2(200),            -- 메뉴명 표시 캐시. 신뢰 원본 아님
  source_system     VARCHAR2(40)  DEFAULT 'mock' NOT NULL, -- mock | yogiyo | manual
  is_active         CHAR(1)       DEFAULT 'Y' NOT NULL,    -- 원천에서 사라진 메뉴 비활성 처리
  source_updated_at TIMESTAMP,                -- 원천 데이터 기준 시점
  last_seen_at      TIMESTAMP,                -- 시드/동기화에서 마지막 확인 시점
  created_at        TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_fp_menu_ref PRIMARY KEY (menu_id),
  CONSTRAINT ck_fp_menu_ref_active CHECK (is_active IN ('Y', 'N'))
);
COMMENT ON TABLE  foodpet_menu_ref IS
  '요기요/mock 메뉴를 가리키는 얇은 참조 키(허브). 커머스 복제 금지 — 캐시 컬럼은 검수 UI 표시 전용.';
COMMENT ON COLUMN foodpet_menu_ref.shop_name_cache IS '검수 화면 가독성용 캐시(신뢰원본 아님). 가게 테이블은 두지 않는다(개정안 8-5-1).';

-- ----------------------------------------------------------------------------
-- 2. FOODPET_TAG_DICTIONARY — 통제 어휘(조인 축). §10-3 하이브리드의 "통제" 반쪽.
--    emotion 은 valence/arousal 좌표를 가져 "비슷한 기분" 이웃 조인이 가능
--    (정확히 같은 코드가 아니어도 valence 차 ≤0.3 등으로 학습 신호 확장).
--    ⚠️ 이 코드는 조인·학습 전용 — 펫 대사에 직접 노출 금지(§10-1 금기).
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_tag_dictionary (
  tag_code    VARCHAR2(40)  NOT NULL,
  kind        VARCHAR2(20)  NOT NULL,
  label       VARCHAR2(100) NOT NULL,          -- 표시용 한국어(검수 콘솔·통계 화면용)
  valence     NUMBER(3, 2),                    -- emotion 전용: -1.0(부정)~1.0(긍정)
  arousal     NUMBER(3, 2),                    -- emotion 전용: 0.0(차분)~1.0(격앙)
  active      CHAR(1)       DEFAULT 'Y' NOT NULL,
  created_at  TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_fp_tag_dict PRIMARY KEY (tag_code),
  CONSTRAINT ck_fp_tag_dict_kind CHECK (kind IN ('emotion', 'texture', 'temperature', 'situation')),
  CONSTRAINT ck_fp_tag_dict_active CHECK (active IN ('Y', 'N')),
  -- 척도 도메인 고정(ERD 검수 지적) — valence -1~1, arousal 0~1 밖 값 차단
  CONSTRAINT ck_fp_tag_dict_valence CHECK (valence IS NULL OR valence BETWEEN -1 AND 1),
  CONSTRAINT ck_fp_tag_dict_arousal CHECK (arousal IS NULL OR arousal BETWEEN 0 AND 1)
);
COMMENT ON TABLE foodpet_tag_dictionary IS
  '통제 어휘 사전(조인 축). 표현 층(펫 대사·emotion_raw)은 이 사전에 얽매이지 않는다 — 하이브리드 2계층(§10-3).';

-- ----------------------------------------------------------------------------
-- 3. FOODPET_TAG_ALIAS — 자유표현 → canonical 매핑. "통제 ≠ 동결"의 통로.
--    LLM/사용자의 자유표현("꿀꿀함","현타옴")이 pending 으로 쌓이고, APEX 에서
--    사람이 승인하며, 빈도 임계(예: 10회)를 넘는 군집은 새 canonical 로 승격.
--    → 검수 콘솔이 "단순 CRUD"가 아니라 제품 어휘 큐레이션 도구가 되는 지점.
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_tag_alias (
  alias_id    NUMBER        GENERATED ALWAYS AS IDENTITY,
  alias_text  VARCHAR2(200) NOT NULL,          -- 자유표현 원문("꿀꿀함")
  tag_code    VARCHAR2(40)  NOT NULL,
  source      VARCHAR2(20)  DEFAULT 'llm' NOT NULL,   -- llm | human | embedding
  confidence  NUMBER(3, 2),
  status      VARCHAR2(20)  DEFAULT 'pending' NOT NULL,
  created_at  TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at  TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_fp_tag_alias PRIMARY KEY (alias_id),
  CONSTRAINT fk_fp_alias_dict FOREIGN KEY (tag_code) REFERENCES foodpet_tag_dictionary (tag_code),
  CONSTRAINT uq_fp_alias UNIQUE (alias_text, tag_code),
  CONSTRAINT ck_fp_alias_source CHECK (source IN ('llm', 'human', 'embedding')),
  CONSTRAINT ck_fp_alias_status CHECK (status IN ('pending', 'approved', 'rejected'))
);

-- ----------------------------------------------------------------------------
-- 4. FOODPET_MENU_TAG — 메뉴 감성/상황 태그 (본체 #1). dictionary 참조.
--    LLM 생성분은 pending → 검수. UNIQUE 로 재생성 중복 차단(서버CC 지적).
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_menu_tag (
  tag_id        NUMBER        GENERATED ALWAYS AS IDENTITY,
  menu_id       VARCHAR2(64)  NOT NULL,
  tag_code      VARCHAR2(40)  NOT NULL,
  confidence    NUMBER(3, 2),                  -- LLM 확신도(검수 우선순위 정렬용)
  source        VARCHAR2(40)  DEFAULT 'llm' NOT NULL,  -- llm | seed | manual
  review_status VARCHAR2(20)  DEFAULT 'pending' NOT NULL,
  reviewed_by   VARCHAR2(80),                  -- 검수 이력(발표 스토리: "검수가 남는다")
  reviewed_at   TIMESTAMP,
  created_at    TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at    TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_fp_menu_tag PRIMARY KEY (tag_id),
  CONSTRAINT fk_fp_mtag_ref  FOREIGN KEY (menu_id)  REFERENCES foodpet_menu_ref (menu_id),
  CONSTRAINT fk_fp_mtag_dict FOREIGN KEY (tag_code) REFERENCES foodpet_tag_dictionary (tag_code),
  CONSTRAINT uq_fp_menu_tag UNIQUE (menu_id, tag_code),
  CONSTRAINT ck_fp_mtag_review CHECK (review_status IN ('pending', 'approved', 'rejected'))
);

-- ----------------------------------------------------------------------------
-- 5. FOODPET_MENU_NUTRITION — 영양 보강 (본체 #2). 1:1, 요기요 불완전분 보강.
--    알레르겐은 안전 가드레일 — approved 행은 반드시 채운다(빈 배열=없음,
--    NULL=미검수). 검수 UI 에서 알레르겐은 별도 강조 처리.
--    알려진 제약(문서화): 단일 행 구조라 "현재 승인값"과 "수정 제안(pending)"을
--    동시에 보관할 수 없다 — 해커톤 범위에서 수용.
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_menu_nutrition (
  menu_id       VARCHAR2(64)  NOT NULL,
  kcal          NUMBER(7, 1),
  carbs         NUMBER(7, 1),
  protein       NUMBER(7, 1),
  fat           NUMBER(7, 1),
  sodium        NUMBER(8, 1),
  sugar         NUMBER(7, 1),
  fiber         NUMBER(7, 1),
  allergens     VARCHAR2(400),                 -- JSON 배열: ["dairy","gluten",…]
  source        VARCHAR2(40)  DEFAULT 'mock-catalog' NOT NULL, -- mock-catalog | mfds-api | llm | manual
  review_status VARCHAR2(20)  DEFAULT 'pending' NOT NULL,
  reviewed_by   VARCHAR2(80),
  reviewed_at   TIMESTAMP,
  updated_at    TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_fp_menu_nut PRIMARY KEY (menu_id),
  CONSTRAINT fk_fp_nut_ref FOREIGN KEY (menu_id) REFERENCES foodpet_menu_ref (menu_id),
  CONSTRAINT ck_fp_nut_allergens CHECK (allergens IS NULL OR allergens IS JSON),
  CONSTRAINT ck_fp_nut_review CHECK (review_status IN ('pending', 'approved', 'rejected'))
);
COMMENT ON COLUMN foodpet_menu_nutrition.allergens IS
  '알레르겐 JSON 배열 — 안전 가드레일. approved 행은 필수(빈 배열=알레르겐 없음, NULL=미검수). 검수 UI 별도 강조.';

-- ----------------------------------------------------------------------------
-- 6. FOODPET_MENU_EMBEDDING — 임베딩 (본체 #3). Vector Search 의 실체.
--    content_hash 로 원문(태그·영양 합성문) 변경 감지 → 태그 승인/수정 시 해당
--    행 is_current='N' 마킹 → 배치 재생성(운영 규칙: 검수 후 재생성 1회 실행).
--    차원은 임베딩 모델 확정 후 VECTOR(차원, FLOAT32) 로 고정한다
--    (예: cohere.embed-v4.0 → 1024. 미고정 시 모델 혼재로 검색 런타임 파손).
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_menu_embedding (
  embedding_id    NUMBER        GENERATED ALWAYS AS IDENTITY,
  menu_id         VARCHAR2(64)  NOT NULL,
  embedding_text  CLOB,                        -- 임베딩 입력 원문 보존(재생성·디버깅 근거)
  embedding_model VARCHAR2(120),
  content_hash    VARCHAR2(64),                -- 원문 SHA-256 — stale 감지 키
  is_current      CHAR(1)       DEFAULT 'Y' NOT NULL,
  embedding       VECTOR,                      -- 모델 확정 후 VECTOR(차원, FLOAT32) 고정
  created_at      TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_fp_menu_emb PRIMARY KEY (embedding_id),
  CONSTRAINT fk_fp_emb_ref FOREIGN KEY (menu_id) REFERENCES foodpet_menu_ref (menu_id),
  CONSTRAINT uq_fp_emb UNIQUE (menu_id, embedding_model),  -- 메뉴당 모델당 1행(활성 관리는 is_current)
  CONSTRAINT ck_fp_emb_current CHECK (is_current IN ('Y', 'N'))
);

-- ----------------------------------------------------------------------------
-- 7. FOODPET_EMOTION_EVENT — 감정×주문 신호 (본체 #4, 구 order_emotion 개명).
--    하이브리드 2계층의 핵심 구현: emotion_code(조인·통제) + emotion_raw(표현·개방).
--    주문 원장은 요기요 소유 → order_ref 는 얇은 참조 문자열(FK 아님).
--    UNIQUE(order_ref, menu_id): 주문 1건에 메뉴가 여럿이면 메뉴별 감정 신호를
--    허용하되 (주문×메뉴) 중복만 차단(ERD 검수 지적 — 구 UNIQUE(order_ref)는
--    다품목 주문에서 감정 1건만 허용하는 오류였다). NULL order_ref 는 복수 허용.
-- ----------------------------------------------------------------------------
CREATE TABLE foodpet_emotion_event (
  event_id     NUMBER        GENERATED ALWAYS AS IDENTITY,
  user_uuid    VARCHAR2(36)  NOT NULL,         -- 익명 UUID. PII 금지
  menu_id      VARCHAR2(64)  NOT NULL,
  order_ref    VARCHAR2(64),                   -- 요기요 주문 참조(FK 아님, 소유 밖)
  emotion_code VARCHAR2(40),                   -- [조인 층·통제] dictionary 참조. NULLABLE(표현만 있는 이벤트 허용)
  emotion_raw  VARCHAR2(400),                  -- [표현 층·개방] 사용자/LLM 원문 — 펫 대사 생성 재료
  ordered_at   TIMESTAMP,
  source       VARCHAR2(40)  DEFAULT 'app' NOT NULL,
  created_at   TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT pk_fp_emo_event PRIMARY KEY (event_id),
  CONSTRAINT fk_fp_emo_ref  FOREIGN KEY (menu_id)      REFERENCES foodpet_menu_ref (menu_id),
  CONSTRAINT fk_fp_emo_dict FOREIGN KEY (emotion_code) REFERENCES foodpet_tag_dictionary (tag_code),
  CONSTRAINT uq_fp_emo_order UNIQUE (order_ref, menu_id)
);
COMMENT ON TABLE foodpet_emotion_event IS
  '감정×주문 신호(우리만의 자산). emotion_code 로 조인·학습, emotion_raw 로 펫이 표현. 코드 라벨의 대사 노출 금지.';

-- ----------------------------------------------------------------------------
-- 8. V_MENU_ENRICHMENT — 소비 뷰(단일 소비 표면). approved 만 사전 조인.
--    행 단위: (menu × approved tag) — 영양은 각 행에 반복. 클라 어댑터가
--    menu_id 로 group 한다. approved-only 규칙이 뷰 정의에 강제됨(서버CC 채택).
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_menu_enrichment AS
  SELECT
    r.menu_id,
    r.name_cache,
    r.shop_ref,
    r.shop_name_cache,
    t.tag_code,
    d.kind          AS tag_kind,
    d.label         AS tag_label,
    d.valence,
    d.arousal,
    t.confidence,
    n.kcal, n.carbs, n.protein, n.fat, n.sodium, n.sugar, n.fiber,
    n.allergens
  FROM foodpet_menu_ref r
  LEFT JOIN foodpet_menu_tag t
    ON t.menu_id = r.menu_id AND t.review_status = 'approved'
  LEFT JOIN foodpet_tag_dictionary d
    ON d.tag_code = t.tag_code AND d.active = 'Y'
  LEFT JOIN foodpet_menu_nutrition n
    ON n.menu_id = r.menu_id AND n.review_status = 'approved'
  WHERE r.is_active = 'Y';

-- ----------------------------------------------------------------------------
-- 인덱스 — 조인·검수 필터 경로. (PK/UNIQUE 인덱스는 자동)
-- ----------------------------------------------------------------------------
CREATE INDEX idx_fp_mtag_menu    ON foodpet_menu_tag      (menu_id, review_status);
CREATE INDEX idx_fp_mtag_code    ON foodpet_menu_tag      (tag_code);
CREATE INDEX idx_fp_alias_status ON foodpet_tag_alias     (status);
CREATE INDEX idx_fp_emo_user     ON foodpet_emotion_event (user_uuid, ordered_at DESC);
CREATE INDEX idx_fp_emo_menu     ON foodpet_emotion_event (menu_id, emotion_code);
CREATE INDEX idx_fp_emb_menu     ON foodpet_menu_embedding (menu_id, is_current);
-- 메뉴당 current 임베딩 1건 강제(ERD 검수 지적 — is_current 유일성) :
--   함수 기반 유니크 인덱스(is_current='Y' 행만 menu_id 유일). 'N'/NULL 은 NULL 로 무시.
CREATE UNIQUE INDEX uq_fp_emb_current
  ON foodpet_menu_embedding (CASE WHEN is_current = 'Y' THEN menu_id END);
-- 벡터 인덱스는 의도적 생략(현 규모 풀스캔이 더 쌈). 확장 시:
-- CREATE VECTOR INDEX idx_fp_emb_vec ON foodpet_menu_embedding (embedding)
--   ORGANIZATION INMEMORY NEIGHBOR GRAPH DISTANCE COSINE;

-- ============================================================================
-- 9. 통제 사전 시드 — canonical 감정 축(음식 선택 연계 9종 + 상황 3종, §10-5-2)
--    valence/arousal 은 "비슷한 기분" 이웃 조인용 좌표. 사람이 큐레이션하는
--    참조 데이터라 (생성 스크립트가 아닌) 본 DDL 에 둔다.
-- ============================================================================
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label, valence, arousal) VALUES
  ('EMO_COMFORT_NEEDED', 'emotion',   '위로가 필요함',   -0.4, 0.3);
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label, valence, arousal) VALUES
  ('EMO_GLOOMY',         'emotion',   '우울·처짐',       -0.7, 0.2);
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label, valence, arousal) VALUES
  ('EMO_STRESSED',       'emotion',   '스트레스',        -0.6, 0.7);
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label, valence, arousal) VALUES
  ('EMO_LOW_ENERGY',     'emotion',   '피곤·기운 없음',  -0.3, 0.1);
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label, valence, arousal) VALUES
  ('EMO_HAPPY',          'emotion',   '기분 좋음',        0.8, 0.6);
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label, valence, arousal) VALUES
  ('EMO_BORED',          'emotion',   '심심함',          -0.1, 0.2);
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label, valence, arousal) VALUES
  ('EMO_BALANCED',       'emotion',   '차분·균형',        0.3, 0.2);
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label, valence, arousal) VALUES
  ('EMO_REWARDING',      'emotion',   '보상받고 싶음',    0.2, 0.6);
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label, valence, arousal) VALUES
  ('EMO_POST_WORKOUT',   'emotion',   '운동 후 개운함',   0.4, 0.5);
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label) VALUES
  ('SIT_MORNING',        'situation', '아침 시간대');
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label) VALUES
  ('SIT_COLD',           'situation', '춥거나 비 오는 날');
INSERT INTO foodpet_tag_dictionary (tag_code, kind, label) VALUES
  ('SIT_HOT',            'situation', '덥거나 여름 날');

-- ── alias 시드: 기존 엔진(mock 카탈로그 mood 어휘) → canonical 매핑 ─────────
--  기존 앱 어휘가 alias 로 흡수됨을 보여주는 첫 사례(승격 파이프라인의 씨앗).
--  ⚠️ scripts/seed-adb-enrichment.mjs 의 MOOD_TO_CODE 맵과 동기 유지할 것.
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('위로',   'EMO_COMFORT_NEEDED', 'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('우울',   'EMO_GLOOMY',         'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('꿀꿀함', 'EMO_GLOOMY',         'human', 0.9, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('스트레스', 'EMO_STRESSED',     'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('피곤',   'EMO_LOW_ENERGY',     'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('기쁨',   'EMO_HAPPY',          'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('심심',   'EMO_BORED',          'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('균형',   'EMO_BALANCED',       'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('운동후', 'EMO_POST_WORKOUT',   'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('아침',   'SIT_MORNING',        'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('추움',   'SIT_COLD',           'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('더움',   'SIT_HOT',            'human', 1.0, 'approved');
INSERT INTO foodpet_tag_alias (alias_text, tag_code, source, confidence, status) VALUES ('여름',   'SIT_HOT',            'human', 1.0, 'approved');
COMMIT;

-- ── 고아 태그 검증 쿼리(필수 산출물 — menu_id 드리프트 감지, 시드 후 실행) ──
--  결과가 0행이어야 정상. 행이 나오면 mock 카탈로그와 ADB menu_id 가 어긋난 것.
-- SELECT t.menu_id, COUNT(*) AS orphan_tags
--   FROM foodpet_menu_tag t
--   LEFT JOIN foodpet_menu_ref r ON r.menu_id = t.menu_id AND r.is_active = 'Y'
--  WHERE r.menu_id IS NULL
--  GROUP BY t.menu_id;
