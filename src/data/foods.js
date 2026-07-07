/* ============================================================================
   음식 DB (mock) — 컨텍스트 추천용 "가상 템플릿" 카탈로그
   ----------------------------------------------------------------------------
   INTEGRATION: 나중에 "해당 지역 식당 메뉴"로 이 목록을 교체합니다.
   같은 스키마만 유지하면 추천 엔진/룰렛은 그대로 동작합니다.

   스키마:
     price : 1인분 가격(원) — 펫 성장 XP(주문 금액 기반)의 입력
     영양  : carbs/protein/fat/fiber/sugar (g), sodium (mg), kcal
     warm  : 따뜻한 음식 여부
     meals : ["breakfast","lunch","dinner","late"]  (어울리는 끼니대)
     weather: ["hot","cold","rain","any"]            (어울리는 날씨)
     mood  : 감정/상황 태그
     allergens: ALLERGENS 키 배열 (안전 가드레일)
============================================================================ */

export const ALLERGENS = {
  dairy: "우유",
  gluten: "글루텐",
  nuts: "견과류",
  egg: "계란",
  shellfish: "갑각류",
  soy: "대두",
  sesame: "참깨",
};

// 헬퍼 없이 읽기 쉽게 객체 그대로 나열
export const MOCK_FOODS = [
  { id: 1, name: "그릭요거트볼", cat: "건강식", carbs: 34, protein: 20, fat: 8, kcal: 290, sodium: 110, sugar: 16, fiber: 7, warm: false, meals: ["breakfast"], weather: ["any"], mood: ["기쁨", "아침"], allergens: ["dairy", "nuts"], price: 7500 },
  { id: 2, name: "아보카도 토스트", cat: "브런치", carbs: 38, protein: 12, fat: 16, kcal: 360, sodium: 480, sugar: 5, fiber: 8, warm: false, meals: ["breakfast"], weather: ["any"], mood: ["아침", "기쁨"], allergens: ["gluten"], price: 8500 },
  { id: 3, name: "전복죽", cat: "한식", carbs: 50, protein: 14, fat: 6, kcal: 360, sodium: 900, sugar: 2, fiber: 2, warm: true, meals: ["breakfast", "late"], weather: ["cold", "rain"], mood: ["위로", "피곤"], allergens: ["shellfish"], price: 12000 },
  { id: 4, name: "에그 샌드위치", cat: "브런치", carbs: 40, protein: 18, fat: 22, kcal: 470, sodium: 820, sugar: 6, fiber: 3, warm: false, meals: ["breakfast"], weather: ["any"], mood: ["아침", "피곤"], allergens: ["gluten", "egg", "dairy"], price: 6500 },
  { id: 5, name: "김밥", cat: "분식", carbs: 65, protein: 14, fat: 10, kcal: 450, sodium: 900, sugar: 6, fiber: 4, warm: false, meals: ["breakfast", "lunch"], weather: ["any"], mood: ["심심", "아침"], allergens: ["egg", "sesame", "soy"], price: 4000 },

  { id: 6, name: "닭가슴살 샐러드", cat: "건강식", carbs: 18, protein: 38, fat: 9, kcal: 320, sodium: 540, sugar: 6, fiber: 9, warm: false, meals: ["lunch", "dinner"], weather: ["hot"], mood: ["피곤", "운동후"], allergens: [], price: 9500 },
  { id: 7, name: "연어 포케", cat: "건강식", carbs: 48, protein: 30, fat: 14, kcal: 480, sodium: 720, sugar: 8, fiber: 8, warm: false, meals: ["lunch", "dinner"], weather: ["hot"], mood: ["기쁨", "운동후"], allergens: ["soy", "sesame"], price: 11000 },
  { id: 8, name: "회덮밥", cat: "일식", carbs: 60, protein: 30, fat: 12, kcal: 520, sodium: 1000, sugar: 8, fiber: 4, warm: false, meals: ["lunch", "dinner"], weather: ["hot"], mood: ["기쁨", "운동후"], allergens: ["soy", "sesame", "shellfish"], price: 13000 },
  { id: 9, name: "모듬초밥", cat: "일식", carbs: 72, protein: 26, fat: 10, kcal: 520, sodium: 1100, sugar: 10, fiber: 2, warm: false, meals: ["lunch", "dinner"], weather: ["hot", "any"], mood: ["기쁨"], allergens: ["soy", "sesame"], price: 16000 },
  { id: 10, name: "비빔밥", cat: "한식", carbs: 70, protein: 20, fat: 14, kcal: 560, sodium: 900, sugar: 9, fiber: 10, warm: true, meals: ["lunch", "dinner"], weather: ["any"], mood: ["기쁨", "균형"], allergens: ["egg", "soy", "sesame"], price: 9000 },

  { id: 11, name: "김치찌개", cat: "한식", carbs: 40, protein: 24, fat: 18, kcal: 520, sodium: 1650, sugar: 7, fiber: 5, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["우울", "추움", "위로"], allergens: ["shellfish", "soy"], price: 9000 },
  { id: 12, name: "된장찌개", cat: "한식", carbs: 38, protein: 22, fat: 14, kcal: 450, sodium: 1500, sugar: 6, fiber: 6, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["위로", "균형"], allergens: ["soy"], price: 8500 },
  { id: 13, name: "제육덮밥", cat: "한식", carbs: 75, protein: 28, fat: 22, kcal: 680, sodium: 1300, sugar: 12, fiber: 4, warm: true, meals: ["lunch", "dinner"], weather: ["any"], mood: ["스트레스", "피곤"], allergens: ["soy"], price: 9500 },
  { id: 14, name: "순대국밥", cat: "한식", carbs: 55, protein: 28, fat: 20, kcal: 600, sodium: 1800, sugar: 4, fiber: 3, warm: true, meals: ["breakfast", "lunch", "dinner", "late"], weather: ["cold", "rain"], mood: ["위로", "피곤", "추움"], allergens: [], price: 9000 },
  { id: 15, name: "부대찌개", cat: "한식", carbs: 60, protein: 26, fat: 26, kcal: 720, sodium: 2100, sugar: 10, fiber: 4, warm: true, meals: ["dinner", "late"], weather: ["cold", "rain"], mood: ["스트레스", "위로"], allergens: ["gluten", "soy", "dairy"], price: 11000 },

  { id: 16, name: "돈코츠 라멘", cat: "일식", carbs: 60, protein: 26, fat: 30, kcal: 720, sodium: 2100, sugar: 8, fiber: 3, warm: true, meals: ["lunch", "dinner", "late"], weather: ["cold", "rain"], mood: ["피곤", "위로", "추움"], allergens: ["gluten", "soy", "egg"], price: 11000 },
  { id: 17, name: "우동", cat: "일식", carbs: 74, protein: 16, fat: 8, kcal: 480, sodium: 1700, sugar: 7, fiber: 3, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["위로", "추움"], allergens: ["gluten", "soy"], price: 8500 },
  { id: 18, name: "마라탕", cat: "중식", carbs: 55, protein: 22, fat: 28, kcal: 680, sodium: 1980, sugar: 9, fiber: 6, warm: true, meals: ["lunch", "dinner", "late"], weather: ["cold"], mood: ["스트레스", "심심"], allergens: ["soy", "sesame"], price: 12000 },
  { id: 19, name: "짜장면", cat: "중식", carbs: 90, protein: 18, fat: 20, kcal: 700, sodium: 1400, sugar: 14, fiber: 5, warm: true, meals: ["lunch", "dinner"], weather: ["any"], mood: ["심심", "위로"], allergens: ["gluten", "soy"], price: 7000 },
  { id: 20, name: "짬뽕", cat: "중식", carbs: 80, protein: 24, fat: 18, kcal: 660, sodium: 2000, sugar: 8, fiber: 5, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["스트레스", "추움"], allergens: ["gluten", "shellfish", "soy"], price: 8000 },

  { id: 21, name: "탕수육", cat: "중식", carbs: 85, protein: 20, fat: 30, kcal: 780, sodium: 900, sugar: 22, fiber: 3, warm: true, meals: ["dinner", "late"], weather: ["any"], mood: ["기쁨", "스트레스"], allergens: ["gluten", "soy"], price: 18000 },
  { id: 22, name: "치즈버거", cat: "버거", carbs: 45, protein: 24, fat: 30, kcal: 620, sodium: 1100, sugar: 9, fiber: 3, warm: true, meals: ["lunch", "dinner", "late"], weather: ["any"], mood: ["스트레스", "심심"], allergens: ["gluten", "dairy", "egg"], price: 7500 },
  { id: 23, name: "페퍼로니 피자", cat: "피자", carbs: 80, protein: 26, fat: 28, kcal: 780, sodium: 1500, sugar: 10, fiber: 4, warm: true, meals: ["dinner", "late"], weather: ["any"], mood: ["기쁨", "심심"], allergens: ["gluten", "dairy"], price: 21000 },
  { id: 24, name: "크림 파스타", cat: "양식", carbs: 78, protein: 20, fat: 30, kcal: 720, sodium: 980, sugar: 8, fiber: 4, warm: true, meals: ["lunch", "dinner"], weather: ["cold"], mood: ["위로", "기쁨"], allergens: ["gluten", "dairy"], price: 13000 },
  { id: 25, name: "치즈 떡볶이", cat: "분식", carbs: 78, protein: 14, fat: 22, kcal: 640, sodium: 1420, sugar: 18, fiber: 4, warm: true, meals: ["dinner", "late"], weather: ["cold", "rain"], mood: ["스트레스", "심심", "위로"], allergens: ["dairy", "gluten", "soy"], price: 7500 },

  { id: 26, name: "후라이드 치킨", cat: "치킨", carbs: 40, protein: 35, fat: 35, kcal: 820, sodium: 1300, sugar: 4, fiber: 2, warm: true, meals: ["dinner", "late"], weather: ["any"], mood: ["기쁨", "스트레스", "심심"], allergens: ["gluten"], price: 19000 },
  { id: 27, name: "족발", cat: "한식", carbs: 10, protein: 40, fat: 28, kcal: 650, sodium: 1700, sugar: 6, fiber: 1, warm: true, meals: ["dinner", "late"], weather: ["cold"], mood: ["스트레스", "심심"], allergens: ["soy"], price: 26000 },
  { id: 28, name: "칼국수", cat: "한식", carbs: 78, protein: 18, fat: 10, kcal: 520, sodium: 1600, sugar: 5, fiber: 4, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["위로", "추움"], allergens: ["gluten", "shellfish"], price: 9000 },
  { id: 29, name: "수제비", cat: "한식", carbs: 62, protein: 16, fat: 10, kcal: 430, sodium: 1180, sugar: 6, fiber: 4, warm: true, meals: ["lunch", "dinner"], weather: ["cold", "rain"], mood: ["우울", "추움", "위로"], allergens: ["gluten"], price: 8500 },
  { id: 30, name: "쌀국수", cat: "아시안", carbs: 70, protein: 22, fat: 8, kcal: 470, sodium: 1500, sugar: 9, fiber: 3, warm: true, meals: ["lunch", "dinner"], weather: ["rain", "cold"], mood: ["위로", "피곤"], allergens: [], price: 10000 },

  { id: 31, name: "콩국수", cat: "한식", carbs: 66, protein: 24, fat: 12, kcal: 510, sodium: 680, sugar: 7, fiber: 8, warm: false, meals: ["lunch"], weather: ["hot"], mood: ["더움", "여름"], allergens: ["soy", "gluten"], price: 10000 },
  { id: 32, name: "물냉면", cat: "한식", carbs: 80, protein: 14, fat: 6, kcal: 480, sodium: 1400, sugar: 10, fiber: 3, warm: false, meals: ["lunch", "dinner"], weather: ["hot"], mood: ["더움", "여름", "기쁨"], allergens: ["gluten", "egg"], price: 9000 },
  { id: 33, name: "비빔국수", cat: "분식", carbs: 78, protein: 12, fat: 8, kcal: 470, sodium: 1100, sugar: 14, fiber: 4, warm: false, meals: ["lunch"], weather: ["hot"], mood: ["더움", "심심"], allergens: ["gluten", "egg"], price: 7000 },
];

// INTEGRATION: 실서비스에선 요기요 주문 내역 API로 교체. order.items[].nutrition 합산만 맞으면 됨.
export const MOCK_ORDERS = [
  { id: "o1", date: "2026-06-10", name: "김치찌개", price: 9000, carbs: 40, protein: 24, fat: 18, kcal: 520, sodium: 1650, sugar: 7, fiber: 5 },
  { id: "o2", date: "2026-06-12", name: "치즈 떡볶이", price: 7500, carbs: 78, protein: 14, fat: 22, kcal: 640, sodium: 1420, sugar: 18, fiber: 4 },
  { id: "o3", date: "2026-06-14", name: "닭가슴살 샐러드", price: 9500, carbs: 18, protein: 38, fat: 9, kcal: 320, sodium: 540, sugar: 6, fiber: 9 },
];
