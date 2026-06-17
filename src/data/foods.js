/* ============================================================================
   음식 DB (mock)
   ----------------------------------------------------------------------------
   INTEGRATION: 실제 음식 DB(Supabase)로 교체. 아래 스키마만 맞추면 됩니다.
   영양 항목 확장(#2): carbs/protein/fat/kcal + sodium(mg)/sugar(g)/fiber(g)
   알레르기 가드레일: allergens[] (아래 ALLERGENS 키)  · warm: 따뜻한 음식 여부
============================================================================ */

// 알레르기 성분 키 → 한글 라벨 (헬스케어 입력/가드레일 표시에 사용)
export const ALLERGENS = {
  dairy: "우유",
  gluten: "글루텐",
  nuts: "견과류",
  egg: "계란",
  shellfish: "갑각류",
  soy: "대두",
  sesame: "참깨",
};

export const MOCK_FOODS = [
  { id: 1, name: "닭가슴살 샐러드", cat: "건강식", carbs: 18, protein: 38, fat: 9, kcal: 320, sodium: 540, sugar: 6, fiber: 9, mood: ["피곤", "운동후"], warm: false, allergens: [] },
  { id: 2, name: "마라탕", cat: "중식", carbs: 55, protein: 22, fat: 28, kcal: 680, sodium: 1980, sugar: 9, fiber: 6, mood: ["스트레스", "심심"], warm: true, allergens: ["soy", "sesame"] },
  { id: 3, name: "김치찌개", cat: "한식", carbs: 40, protein: 24, fat: 18, kcal: 520, sodium: 1650, sugar: 7, fiber: 5, mood: ["우울", "추움", "위로"], warm: true, allergens: ["shellfish", "soy"] },
  { id: 4, name: "연어 포케", cat: "건강식", carbs: 48, protein: 30, fat: 14, kcal: 480, sodium: 720, sugar: 8, fiber: 8, mood: ["기쁨", "운동후"], warm: false, allergens: ["soy", "sesame"] },
  { id: 5, name: "치즈 떡볶이", cat: "분식", carbs: 78, protein: 14, fat: 22, kcal: 640, sodium: 1420, sugar: 18, fiber: 4, mood: ["스트레스", "심심", "위로"], warm: true, allergens: ["dairy", "gluten", "soy"] },
  { id: 6, name: "수제비", cat: "한식", carbs: 62, protein: 16, fat: 10, kcal: 430, sodium: 1180, sugar: 6, fiber: 4, mood: ["우울", "추움", "위로"], warm: true, allergens: ["gluten"] },
  { id: 7, name: "그릭요거트볼", cat: "건강식", carbs: 34, protein: 20, fat: 8, kcal: 290, sodium: 110, sugar: 16, fiber: 7, mood: ["기쁨", "아침"], warm: false, allergens: ["dairy", "nuts"] },
  { id: 8, name: "돈코츠 라멘", cat: "일식", carbs: 60, protein: 26, fat: 30, kcal: 720, sodium: 2100, sugar: 8, fiber: 3, mood: ["피곤", "위로", "추움"], warm: true, allergens: ["gluten", "soy", "egg"] },
  { id: 9, name: "비빔밥", cat: "한식", carbs: 70, protein: 20, fat: 14, kcal: 560, sodium: 900, sugar: 9, fiber: 10, mood: ["기쁨", "균형"], warm: true, allergens: ["egg", "soy", "sesame"] },
  { id: 10, name: "콩국수", cat: "한식", carbs: 66, protein: 24, fat: 12, kcal: 510, sodium: 680, sugar: 7, fiber: 8, mood: ["더움", "여름"], warm: false, allergens: ["soy", "gluten"] },
];

// INTEGRATION: Supabase 주문 내역으로 교체. order.items[].nutrition 합산만 맞으면 됨.
export const MOCK_ORDERS = [
  { id: "o1", date: "2026-06-10", name: "김치찌개", carbs: 40, protein: 24, fat: 18, kcal: 520, sodium: 1650, sugar: 7, fiber: 5 },
  { id: "o2", date: "2026-06-12", name: "치즈 떡볶이", carbs: 78, protein: 14, fat: 22, kcal: 640, sodium: 1420, sugar: 18, fiber: 4 },
  { id: "o3", date: "2026-06-14", name: "닭가슴살 샐러드", carbs: 18, protein: 38, fat: 9, kcal: 320, sodium: 540, sugar: 6, fiber: 9 },
];
