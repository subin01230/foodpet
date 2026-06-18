/* ============================================================================
   gwangjuShops — 광주광역시 "가상" 가맹점 + 메뉴 데이터셋 (시연용)
   ----------------------------------------------------------------------------
   ⚠️ 법적 안내: 여기 상호/메뉴/평점/배달정보는 전부 **가상**입니다.
      실제 요기요 가맹점 데이터를 크롤링/복제하지 않았습니다.
      현실감을 위해 광주의 실제 "동네(상권)" 이름만 빌려 썼습니다.
      → 펫은 이 가상 데이터를 실시간으로 조회해 추천/룰렛에 사용합니다.

   설계 의도:
     각 메뉴 항목은 기존 음식 스키마(foods.js)와 100% 동일한 영양/컨텍스트/
     알레르겐 필드를 가집니다. 거기에 가게 메타(shop/area/rating/eta/price)를
     얹기 때문에, 추천 엔진(buildRecommendedPool)은 코드 변경 없이 동작하고
     결과 음식 객체가 "어느 동네 어느 가게"인지까지 그대로 들고 다닙니다.

   음식 스키마:
     영양  : carbs/protein/fat/fiber/sugar (g), sodium (mg), kcal
     warm  : 따뜻한 음식 여부
     meals : ["breakfast","lunch","dinner","late"]
     weather: ["hot","cold","rain","any"]
     mood  : 감정/상황 태그
     allergens: ALLERGENS 키 배열
     price : 원 (시연 표시용)
============================================================================ */

// 광주 상권(동네) — 표시·필터용
export const GWANGJU_AREAS = [
  "동명동", "충장로", "상무지구", "첨단", "봉선동", "수완지구", "용봉동", "양림동", "운암동", "광천동",
];

/* 가맹점 목록. 각 shop.menu[] 항목이 곧 음식 스키마.
   thumb: 카드 썸네일 대용 이모지 / tint: 썸네일 배경색 */
export const GWANGJU_SHOPS = [
  {
    id: "dm-kalguksu", name: "동명골목 옛날손칼국수", area: "동명동", cat: "한식",
    rating: 4.8, reviews: 1243, eta: "20~30", fee: 0, minOrder: 12000,
    badges: ["위생인증", "단골픽"], thumb: "🍜", tint: "#FFE8D6",
    menu: [
      { name: "손칼국수", cat: "한식", carbs: 78, protein: 18, fat: 10, kcal: 520, sodium: 1600, sugar: 5, fiber: 4, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["위로", "추움"], allergens: ["gluten", "shellfish"], price: 9000 },
      { name: "손수제비", cat: "한식", carbs: 62, protein: 16, fat: 10, kcal: 430, sodium: 1180, sugar: 6, fiber: 4, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["우울", "추움", "위로"], allergens: ["gluten"], price: 9000 },
      { name: "여름 콩국수", cat: "한식", carbs: 66, protein: 24, fat: 12, kcal: 510, sodium: 680, sugar: 7, fiber: 8, warm: false, meals: ["lunch"], weather: ["hot"], mood: ["더움", "여름"], allergens: ["soy", "gluten"], price: 10000 },
    ],
  },
  {
    id: "dm-ramen", name: "동명 라멘코지", area: "동명동", cat: "일식",
    rating: 4.6, reviews: 876, eta: "25~35", fee: 2000, minOrder: 14000,
    badges: ["신규"], thumb: "🍥", tint: "#FFF0D9",
    menu: [
      { name: "돈코츠 라멘", cat: "일식", carbs: 60, protein: 26, fat: 30, kcal: 720, sodium: 2100, sugar: 8, fiber: 3, warm: true, meals: ["lunch", "dinner", "late"], weather: ["cold", "rain"], mood: ["피곤", "위로", "추움"], allergens: ["gluten", "soy", "egg"], price: 11000 },
      { name: "가케 우동", cat: "일식", carbs: 74, protein: 16, fat: 8, kcal: 480, sodium: 1700, sugar: 7, fiber: 3, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["위로", "추움"], allergens: ["gluten", "soy"], price: 8500 },
      { name: "모듬초밥", cat: "일식", carbs: 72, protein: 26, fat: 10, kcal: 520, sodium: 1100, sugar: 10, fiber: 2, warm: false, meals: ["lunch", "dinner"], weather: ["hot", "any"], mood: ["기쁨"], allergens: ["soy", "sesame"], price: 16000 },
      { name: "회덮밥", cat: "일식", carbs: 60, protein: 30, fat: 12, kcal: 520, sodium: 1000, sugar: 8, fiber: 4, warm: false, meals: ["lunch", "dinner"], weather: ["hot"], mood: ["기쁨", "운동후"], allergens: ["soy", "sesame", "shellfish"], price: 13000 },
    ],
  },
  {
    id: "cj-bunsik", name: "충장로 청춘떡볶이", area: "충장로", cat: "분식",
    rating: 4.5, reviews: 2031, eta: "15~25", fee: 1500, minOrder: 10000,
    badges: ["단골픽"], thumb: "🌶️", tint: "#FFE0E0",
    menu: [
      { name: "치즈 떡볶이", cat: "분식", carbs: 78, protein: 14, fat: 22, kcal: 640, sodium: 1420, sugar: 18, fiber: 4, warm: true, meals: ["dinner", "late"], weather: ["cold", "rain"], mood: ["스트레스", "심심", "위로"], allergens: ["dairy", "gluten", "soy"], price: 7500 },
      { name: "충무김밥", cat: "분식", carbs: 65, protein: 14, fat: 10, kcal: 450, sodium: 900, sugar: 6, fiber: 4, warm: false, meals: ["breakfast", "lunch"], weather: ["any"], mood: ["심심", "아침"], allergens: ["egg", "sesame", "soy"], price: 5000 },
      { name: "비빔국수", cat: "분식", carbs: 78, protein: 12, fat: 8, kcal: 470, sodium: 1100, sugar: 14, fiber: 4, warm: false, meals: ["lunch"], weather: ["hot"], mood: ["더움", "심심"], allergens: ["gluten", "egg"], price: 7000 },
    ],
  },
  {
    id: "sm-pizza", name: "상무 화덕피자공방", area: "상무지구", cat: "피자/양식",
    rating: 4.7, reviews: 654, eta: "30~40", fee: 3000, minOrder: 18000,
    badges: ["프리미엄"], thumb: "🍕", tint: "#FFEFD6",
    menu: [
      { name: "페퍼로니 화덕피자", cat: "피자", carbs: 80, protein: 26, fat: 28, kcal: 780, sodium: 1500, sugar: 10, fiber: 4, warm: true, meals: ["dinner", "late"], weather: ["any"], mood: ["기쁨", "심심"], allergens: ["gluten", "dairy"], price: 19000 },
      { name: "트러플 크림 파스타", cat: "양식", carbs: 78, protein: 20, fat: 30, kcal: 720, sodium: 980, sugar: 8, fiber: 4, warm: true, meals: ["lunch", "dinner"], weather: ["cold"], mood: ["위로", "기쁨"], allergens: ["gluten", "dairy"], price: 15000 },
    ],
  },
  {
    id: "cd-bowl", name: "첨단 슬로우보울", area: "첨단", cat: "건강식",
    rating: 4.9, reviews: 412, eta: "20~30", fee: 2500, minOrder: 13000,
    badges: ["위생인증", "샐러드맛집"], thumb: "🥗", tint: "#E3F4E1",
    menu: [
      { name: "닭가슴살 샐러드", cat: "건강식", carbs: 18, protein: 38, fat: 9, kcal: 320, sodium: 540, sugar: 6, fiber: 9, warm: false, meals: ["lunch", "dinner"], weather: ["hot"], mood: ["피곤", "운동후"], allergens: [], price: 11500 },
      { name: "연어 포케", cat: "건강식", carbs: 48, protein: 30, fat: 14, kcal: 480, sodium: 720, sugar: 8, fiber: 8, warm: false, meals: ["lunch", "dinner"], weather: ["hot"], mood: ["기쁨", "운동후"], allergens: ["soy", "sesame"], price: 13500 },
      { name: "그릭요거트볼", cat: "건강식", carbs: 34, protein: 20, fat: 8, kcal: 290, sodium: 110, sugar: 16, fiber: 7, warm: false, meals: ["breakfast"], weather: ["any"], mood: ["기쁨", "아침"], allergens: ["dairy", "nuts"], price: 9000 },
    ],
  },
  {
    id: "bs-gukbap", name: "봉선동 한그릇국밥", area: "봉선동", cat: "한식",
    rating: 4.6, reviews: 1588, eta: "20~30", fee: 0, minOrder: 11000,
    badges: ["단골픽"], thumb: "🍲", tint: "#FBE6CC",
    menu: [
      { name: "순대국밥", cat: "한식", carbs: 55, protein: 28, fat: 20, kcal: 600, sodium: 1800, sugar: 4, fiber: 3, warm: true, meals: ["breakfast", "lunch", "dinner", "late"], weather: ["cold", "rain"], mood: ["위로", "피곤", "추움"], allergens: [], price: 9500 },
      { name: "얼큰 된장찌개", cat: "한식", carbs: 38, protein: 22, fat: 14, kcal: 450, sodium: 1500, sugar: 6, fiber: 6, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["위로", "균형"], allergens: ["soy"], price: 9000 },
      { name: "제육덮밥", cat: "한식", carbs: 75, protein: 28, fat: 22, kcal: 680, sodium: 1300, sugar: 12, fiber: 4, warm: true, meals: ["lunch", "dinner"], weather: ["any"], mood: ["스트레스", "피곤"], allergens: ["soy"], price: 9500 },
    ],
  },
  {
    id: "sw-china", name: "수완 행복반점", area: "수완지구", cat: "중식",
    rating: 4.4, reviews: 1972, eta: "25~35", fee: 1000, minOrder: 13000,
    badges: [], thumb: "🥢", tint: "#FFE3D1",
    menu: [
      { name: "옛날 짜장면", cat: "중식", carbs: 90, protein: 18, fat: 20, kcal: 700, sodium: 1400, sugar: 14, fiber: 5, warm: true, meals: ["lunch", "dinner"], weather: ["any"], mood: ["심심", "위로"], allergens: ["gluten", "soy"], price: 7000 },
      { name: "삼선짬뽕", cat: "중식", carbs: 80, protein: 24, fat: 18, kcal: 660, sodium: 2000, sugar: 8, fiber: 5, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["스트레스", "추움"], allergens: ["gluten", "shellfish", "soy"], price: 9000 },
      { name: "찹쌀 탕수육", cat: "중식", carbs: 85, protein: 20, fat: 30, kcal: 780, sodium: 900, sugar: 22, fiber: 3, warm: true, meals: ["dinner", "late"], weather: ["any"], mood: ["기쁨", "스트레스"], allergens: ["gluten", "soy"], price: 18000 },
      { name: "마라탕", cat: "중식", carbs: 55, protein: 22, fat: 28, kcal: 680, sodium: 1980, sugar: 9, fiber: 6, warm: true, meals: ["lunch", "dinner", "late"], weather: ["cold"], mood: ["스트레스", "심심"], allergens: ["soy", "sesame"], price: 11000 },
    ],
  },
  {
    id: "yb-chicken", name: "용봉 한입치킨", area: "용봉동", cat: "치킨",
    rating: 4.7, reviews: 3104, eta: "30~40", fee: 2000, minOrder: 16000,
    badges: ["리뷰왕"], thumb: "🍗", tint: "#FFEAC2",
    menu: [
      { name: "바삭 후라이드", cat: "치킨", carbs: 40, protein: 35, fat: 35, kcal: 820, sodium: 1300, sugar: 4, fiber: 2, warm: true, meals: ["dinner", "late"], weather: ["any"], mood: ["기쁨", "스트레스", "심심"], allergens: ["gluten"], price: 18000 },
      { name: "치즈버거 세트", cat: "버거", carbs: 45, protein: 24, fat: 30, kcal: 620, sodium: 1100, sugar: 9, fiber: 3, warm: true, meals: ["lunch", "dinner", "late"], weather: ["any"], mood: ["스트레스", "심심"], allergens: ["gluten", "dairy", "egg"], price: 8500 },
    ],
  },
  {
    id: "gc-24gukbap", name: "광천 24시 순대국", area: "광천동", cat: "한식",
    rating: 4.3, reviews: 905, eta: "25~35", fee: 0, minOrder: 10000,
    badges: ["24시간"], thumb: "🌙", tint: "#E8E2F5",
    menu: [
      { name: "야식 순대국밥", cat: "한식", carbs: 55, protein: 28, fat: 20, kcal: 600, sodium: 1800, sugar: 4, fiber: 3, warm: true, meals: ["late", "breakfast"], weather: ["cold", "rain"], mood: ["위로", "피곤", "추움"], allergens: [], price: 9000 },
      { name: "김치찌개", cat: "한식", carbs: 40, protein: 24, fat: 18, kcal: 520, sodium: 1650, sugar: 7, fiber: 5, warm: true, meals: ["lunch", "dinner", "late"], weather: ["cold", "rain"], mood: ["우울", "추움", "위로"], allergens: ["shellfish", "soy"], price: 8500 },
      { name: "얼큰 칼칼우동", cat: "일식", carbs: 74, protein: 16, fat: 8, kcal: 480, sodium: 1700, sugar: 7, fiber: 3, warm: true, meals: ["dinner", "late"], weather: ["cold", "rain"], mood: ["위로", "추움"], allergens: ["gluten", "soy"], price: 7500 },
    ],
  },
  {
    id: "yl-brunch", name: "양림 브런치하우스", area: "양림동", cat: "브런치",
    rating: 4.8, reviews: 521, eta: "25~35", fee: 2500, minOrder: 14000,
    badges: ["인스타맛집"], thumb: "🥑", tint: "#E5F0DA",
    menu: [
      { name: "아보카도 토스트", cat: "브런치", carbs: 38, protein: 12, fat: 16, kcal: 360, sodium: 480, sugar: 5, fiber: 8, warm: false, meals: ["breakfast"], weather: ["any"], mood: ["아침", "기쁨"], allergens: ["gluten"], price: 11000 },
      { name: "에그 샌드위치", cat: "브런치", carbs: 40, protein: 18, fat: 22, kcal: 470, sodium: 820, sugar: 6, fiber: 3, warm: false, meals: ["breakfast"], weather: ["any"], mood: ["아침", "피곤"], allergens: ["gluten", "egg", "dairy"], price: 9500 },
      { name: "전복죽", cat: "한식", carbs: 50, protein: 14, fat: 6, kcal: 360, sodium: 900, sugar: 2, fiber: 2, warm: true, meals: ["breakfast", "late"], weather: ["cold", "rain"], mood: ["위로", "피곤"], allergens: ["shellfish"], price: 12000 },
    ],
  },
  {
    id: "ua-naengmyeon", name: "운암동 시원냉면", area: "운암동", cat: "한식",
    rating: 4.5, reviews: 740, eta: "20~30", fee: 1500, minOrder: 11000,
    badges: ["여름시즌"], thumb: "🧊", tint: "#DDEBF7",
    menu: [
      { name: "평양 물냉면", cat: "한식", carbs: 80, protein: 14, fat: 6, kcal: 480, sodium: 1400, sugar: 10, fiber: 3, warm: false, meals: ["lunch", "dinner"], weather: ["hot"], mood: ["더움", "여름", "기쁨"], allergens: ["gluten", "egg"], price: 10000 },
      { name: "콩국수", cat: "한식", carbs: 66, protein: 24, fat: 12, kcal: 510, sodium: 680, sugar: 7, fiber: 8, warm: false, meals: ["lunch"], weather: ["hot"], mood: ["더움", "여름"], allergens: ["soy", "gluten"], price: 10000 },
      { name: "비빔냉면", cat: "한식", carbs: 78, protein: 12, fat: 8, kcal: 470, sodium: 1100, sugar: 14, fiber: 4, warm: false, meals: ["lunch", "dinner"], weather: ["hot"], mood: ["더움", "심심"], allergens: ["gluten", "egg"], price: 10000 },
    ],
  },
  {
    id: "bs-jokbal", name: "봉선 야식족발", area: "봉선동", cat: "한식",
    rating: 4.6, reviews: 1320, eta: "35~45", fee: 2000, minOrder: 17000,
    badges: ["야식인기"], thumb: "🍖", tint: "#F3E0D2",
    menu: [
      { name: "앞다리 족발", cat: "한식", carbs: 10, protein: 40, fat: 28, kcal: 650, sodium: 1700, sugar: 6, fiber: 1, warm: true, meals: ["dinner", "late"], weather: ["cold"], mood: ["스트레스", "심심"], allergens: ["soy"], price: 22000 },
      { name: "부대찌개", cat: "한식", carbs: 60, protein: 26, fat: 26, kcal: 720, sodium: 2100, sugar: 10, fiber: 4, warm: true, meals: ["dinner", "late"], weather: ["cold", "rain"], mood: ["스트레스", "위로"], allergens: ["gluten", "soy", "dairy"], price: 13000 },
    ],
  },
];

/* ----------------------------------------------------------------------------
   deriveFoods — 모든 가게의 메뉴를 "음식 카탈로그"로 평탄화.
   각 음식에 가게 메타(shop/shopId/area/rating/eta)를 부여해, 추천 결과가
   곧바로 "어느 동네 어느 가게"인지 알 수 있게 한다. (엔진은 그대로 통과)
---------------------------------------------------------------------------- */
function deriveFoods(shops) {
  const out = [];
  let id = 1;
  for (const shop of shops) {
    for (const item of shop.menu) {
      out.push({
        ...item,
        id: id++,
        shopId: shop.id,
        shop: shop.name,
        area: shop.area,
        rating: shop.rating,
        eta: shop.eta,
      });
    }
  }
  return out;
}

export const GWANGJU_FOODS = deriveFoods(GWANGJU_SHOPS);

// 음식 이름으로 찾아 주문 한 건 만들기 (mock 주문 생성용 헬퍼)
function orderOf(name, date) {
  const f = GWANGJU_FOODS.find((x) => x.name === name) || GWANGJU_FOODS[0];
  return { id: "o-" + f.id, date, name: f.name, carbs: f.carbs, protein: f.protein, fat: f.fat, kcal: f.kcal, sodium: f.sodium, sugar: f.sugar, fiber: f.fiber };
}

// 초기 누적 주문 (광주 메뉴 기반) — 펫이 이미 며칠 먹어온 상태
export const GWANGJU_ORDERS = [
  orderOf("김치찌개", "2026-06-10"),
  orderOf("치즈 떡볶이", "2026-06-12"),
  orderOf("닭가슴살 샐러드", "2026-06-14"),
];
