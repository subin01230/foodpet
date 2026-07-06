/* ============================================================================
   bukguShops — 광주광역시 북구 "실존" 음식점 (공공데이터 스냅샷, 자동 생성)
   ----------------------------------------------------------------------------
   ⚠️ 이 파일은 생성물입니다. 수정 대신 재생성하세요.
   출처: 공공데이터포털 15040931 "광주광역시 북구_음식점현황"
         (기준일 2025-12-29 · 총 6,393곳 · 이용허락범위 제한 없음)
   재생성: BUKGU_KEY=<data.go.kr serviceKey> node gen_bukgu.mjs <이 파일 경로>
           (키는 .env.local — 저장소에 커밋 금지)

   정직성 원칙(실존 상호이므로):
   · 평점·리뷰수·배달시간·배달비·최소주문 = 날조 금지 → 전부 null 유지
   · 메뉴는 이 파일에 없음 — shopCatalog 가 같은 카테고리 가상 템플릿을
     "시연용 예시(sample:true)"로 부착한다 (UI 에 예시 표기 필수)
   · 카테고리는 상호명 키워드 추정(콜드스타트 초벌 태깅) — 사람 검수 전 단계.
     전체 6,393곳 중 키워드 태깅 성공 2,026곳(31.7%),
     나머지는 사람 검수·벡터 유사도 태깅 대상 = AI Vector Search 서사의 실측 근거.
============================================================================ */

export const BUKGU_STATS = {
  "total": 6393,
  "tagged": 2026,
  "taggedRate": 31.7,
  "cafeLike": 687,
  "byType": {
    "일반음식점": 5026,
    "휴게음식점": 1367
  },
  "byCat": {
    "피자/양식": 116,
    "한식": 1066,
    "일식": 119,
    "치킨": 328,
    "분식": 255,
    "버거": 32,
    "건강식": 16,
    "중식": 94
  },
  "dataDate": "2025-12-29"
};

export const BUKGU_SHOPS = [
  {"id":"bk-001","name":"88바다장어","area":"운암동","address":"광주광역시 북구 대자로 48-9 (운암동 1층 )","cat":"한식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍚","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-002","name":"갈비마당","area":"오치동","address":"광주광역시 북구 서하로194번길 3 (오치동)","cat":"한식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍚","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-003","name":"갈비명가 도훈","area":"신용동","address":"광주광역시 북구 첨단연신로107번길 45-3 (신용동 1층 105호)","cat":"한식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍚","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-004","name":"경아식당(광주용봉점)","area":"용봉동","address":"광주광역시 북구 저불로69번길 19 1층 (용봉동)","cat":"한식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍚","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-005","name":"고가네복돼지","area":"본촌동","address":"광주광역시 북구 본촌마을길 157-15 1층 (본촌동)","cat":"한식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍚","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-006","name":"고향식당","area":"우산동","address":"광주광역시 북구 동문대로 89-7 1층 (우산동)","cat":"한식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍚","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-007","name":"군산아구","area":"오룡동","address":"광주광역시 북구 첨단과기로208번길 43-10 1층 148호 (오룡동)","cat":"한식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍚","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-008","name":"기막힌밥상","area":"두암동","address":"광주광역시 북구 군왕로141번길 32 1층 (두암동)","cat":"한식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍚","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-009","name":"33떡볶이&꼬마김밥","area":"운암동","address":"광주광역시 북구 비엔날레로 30 1층 (운암동)","cat":"분식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🌶️","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-010","name":"걸작떡볶이광주일곡점","area":"일곡동","address":"광주광역시 북구 일곡마을로 23 1층 (일곡동)","cat":"분식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🌶️","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-011","name":"고봉민김밥인(연제점)","area":"연제동","address":"광주광역시 북구 양일로 66 1층 (연제동)","cat":"분식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🌶️","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-012","name":"고수라김밥(오치점)","area":"오치동","address":"광주광역시 북구 설죽로 342 (오치동 1층 102호)","cat":"분식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🌶️","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-013","name":"그럴만두6호점","area":"매곡동","address":"광주광역시 북구 서하로 91 주건축물제A동 1층 108호 (매곡동)","cat":"분식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🌶️","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-014","name":"88켄터키치킨","area":"두암동","address":"광주광역시 북구 면앙로 182-1 (두암동)","cat":"치킨","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍗","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-015","name":"88켄터키치킨(매곡점)","area":"매곡동","address":"광주광역시 북구 서하로 91 A동 1층 111호 (매곡동)","cat":"치킨","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍗","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-016","name":"88켄터키치킨(연제점)","area":"연제동","address":"광주광역시 북구 양일로 51-1 (연제동 101호 102호)","cat":"치킨","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍗","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-017","name":"가마치통닭매곡점","area":"용봉동","address":"광주광역시 북구 서하로 128 주공아파트 상가동 101호 (용봉동)","cat":"치킨","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍗","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-018","name":"갓튀긴후라이드 전남대점","area":"신안동","address":"광주광역시 북구 자미로 64 1층 (신안동)","cat":"치킨","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍗","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-019","name":"가인초밥","area":"용봉동","address":"광주광역시 북구 우치로110번길 27 1층 (용봉동)","cat":"일식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍥","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-020","name":"갈라파라멘","area":"양산동","address":"광주광역시 북구 연양로 43-4 1층 (양산동)","cat":"일식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍥","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-021","name":"길동우동두암점","area":"두암동","address":"광주광역시 북구 밤실로 194 1층 (두암동)","cat":"일식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍥","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-022","name":"깡우동전남대점","area":"중흥동","address":"광주광역시 북구 호동로15번길 8 1층 (중흥동)","cat":"일식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍥","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-023","name":"돈가스부부","area":"문흥동","address":"광주광역시 북구 우치로100번길 85 1층 (문흥동)","cat":"일식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍥","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-024","name":"고기짬뽕","area":"운암동","address":"광주광역시 북구 대자로 95 (운암동 1층)","cat":"중식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍜","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-025","name":"광주용선생짬뽕첨단점","area":"신용동","address":"광주광역시 북구 첨단연신로107번길 5-12 1층 (신용동)","cat":"중식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍜","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-026","name":"도야짬뽕용봉점","area":"용봉동","address":"광주광역시 북구 용주로30번길 50 (용봉동)","cat":"중식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍜","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-027","name":"라홍방마라탕(일곡점)","area":"일곡동","address":"광주광역시 북구 설죽로 506-7 1층 (일곡동)","cat":"중식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍜","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-028","name":"려포성마라탕","area":"매곡동","address":"광주광역시 북구 하백로 8 1층 (매곡동)","cat":"중식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍜","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-029","name":"7번가피자","area":"용봉동","address":"광주광역시 북구 용봉택지로 42 (용봉동 1층)","cat":"피자/양식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍕","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-030","name":"노모어피자 첨단점","area":"신용동","address":"광주광역시 북구 첨단연신로108번길 59-9 1층 (신용동)","cat":"피자/양식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍕","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-031","name":"대디파스타","area":"운암동","address":"광주광역시 북구 서강로62번길 83 (운암동 1층)","cat":"피자/양식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍕","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-032","name":"몬스터 피자","area":"중흥동","address":"광주광역시 북구 자미로66번길 17 1층 (중흥동)","cat":"피자/양식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍕","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-033","name":"노브랜드버거광주문흥점","area":"문흥동","address":"광주광역시 북구 서하로 373 1층 (문흥동)","cat":"버거","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍔","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-034","name":"노브랜드버거광주전남대점","area":"용봉동","address":"광주광역시 북구 우치로 90 (용봉동 1층2층3층4층)","cat":"버거","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🍔","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-035","name":"고고점핑＆체온다이어트","area":"동림동","address":"광주광역시 북구 북문대로242번길 7 5층 503호 (동림동)","cat":"건강식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🥗","tint":"#EEF2F7","since":"2023"},
  {"id":"bk-036","name":"더블샐러드","area":"운암동","address":"광주광역시 북구 금호로 59 1층 (운암동)","cat":"건강식","public":true,"rating":null,"reviews":null,"eta":null,"fee":null,"minOrder":null,"badges":["공공데이터"],"thumb":"🥗","tint":"#EEF2F7","since":"2023"},
];
