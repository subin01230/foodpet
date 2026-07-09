/* ============================================================================
   gwangjuShops — 광주광역시 "가상" 가맹점 + 메뉴 데이터셋 (시연용)
   ----------------------------------------------------------------------------
   ⚠️ 상호/메뉴/평점/배달정보는 전부 가상. 광주 동네명만 차용.
   영양값 = 식약처 식품영양성분DB 기준 1인분 추정(신규 메뉴는 오프라인 추정치).
   각 가게는 메뉴 10개 이상 보유 → 펫이 그 안에서 상태에 맞는 메뉴를 추천.
   (gen-menus-offline.mjs 로 10개까지 확장. 기존 메뉴 보존 + 카테고리 새 메뉴 추가)
============================================================================ */

export const GWANGJU_AREAS = ["동명동","충장로","상무지구","첨단","봉선동","수완지구","용봉동","양림동","운암동","광천동"];

export const GWANGJU_SHOPS = [
  {
    id: "dm-kalguksu", name: "동명골목 옛날손칼국수", area: "동명동", cat: "한식",
    rating: 4.8, reviews: 1243, eta: "20~30", fee: 0, minOrder: 12000,
    badges: ["위생인증","단골픽"], thumb: "🍜", tint: "#FFE8D6",
    menu: [
      { name: "손칼국수", cat: "한식", carbs: 140, protein: 19, fat: 2, kcal: 679, sodium: 1288, sugar: 2, fiber: 6, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","추움"], allergens: ["gluten","shellfish"], price: 9000 },
      { name: "손수제비", cat: "한식", carbs: 78, protein: 16, fat: 4, kcal: 406, sodium: 994, sugar: 0, fiber: 8, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["우울","추움","위로"], allergens: ["gluten"], price: 9000 },
      { name: "여름 콩국수", cat: "한식", carbs: 71, protein: 28, fat: 9, kcal: 490, sodium: 1113, sugar: 5, fiber: 16, warm: false, meals: ["lunch"], weather: ["hot"], mood: ["더움","여름"], allergens: ["soy","gluten"], price: 10000 },
      { name: "비빔밥", cat: "한식", carbs: 85, protein: 31, fat: 19, kcal: 639, sodium: 1044, sugar: 0, fiber: 9, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["sesame"], price: 10500 },
      { name: "불고기", cat: "한식", carbs: 108, protein: 26, fat: 21, kcal: 728, sodium: 1012, sugar: 0, fiber: 11, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 13000 },
      { name: "순두부찌개", cat: "한식", carbs: 4, protein: 6, fat: 3, kcal: 70, sodium: 302, sugar: 1, fiber: 2, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "갈비탕", cat: "한식", carbs: 3, protein: 57, fat: 14, kcal: 362, sodium: 1333, sugar: 1, fiber: 13, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "제육볶음", cat: "한식", carbs: 12, protein: 30, fat: 35, kcal: 488, sodium: 1253, sugar: 1, fiber: 9, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "육개장", cat: "한식", carbs: 7, protein: 16, fat: 4, kcal: 132, sodium: 884, sugar: 3, fiber: 5, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "닭볶음탕", cat: "한식", carbs: 26, protein: 36, fat: 10, kcal: 333, sodium: 1128, sugar: 1, fiber: 5, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "된장찌개", cat: "한식", carbs: 9, protein: 7, fat: 3, kcal: 92, sodium: 636, sugar: 0, fiber: 3, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
    ],
  },
  {
    id: "dm-ramen", name: "동명 라멘코지", area: "동명동", cat: "일식",
    rating: 4.6, reviews: 876, eta: "25~35", fee: 2000, minOrder: 14000,
    badges: ["신규"], thumb: "🍥", tint: "#FFF0D9",
    menu: [
      { name: "돈코츠 라멘", cat: "일식", carbs: 85, protein: 11, fat: 18, kcal: 553, sodium: 406, sugar: 0, fiber: 5, warm: true, meals: ["lunch","dinner","late"], weather: ["cold","rain"], mood: ["피곤","위로","추움"], allergens: ["gluten","soy","egg"], price: 11000 },
      { name: "가케 우동", cat: "일식", carbs: 89, protein: 15, fat: 8, kcal: 497, sodium: 1890, sugar: 2, fiber: 5, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","추움"], allergens: ["gluten","soy"], price: 8500 },
      { name: "모듬초밥", cat: "일식", carbs: 72, protein: 26, fat: 10, kcal: 520, sodium: 1100, sugar: 10, fiber: 2, warm: false, meals: ["lunch","dinner"], weather: ["hot","any"], mood: ["기쁨"], allergens: ["soy","sesame"], price: 16000 },
      { name: "회덮밥", cat: "일식", carbs: 103, protein: 30, fat: 17, kcal: 685, sodium: 745, sugar: 11, fiber: 8, warm: false, meals: ["lunch","dinner"], weather: ["hot"], mood: ["기쁨","운동후"], allergens: ["soy","sesame","shellfish"], price: 13000 },
      { name: "가츠동", cat: "일식", carbs: 70, protein: 128, fat: 14, kcal: 3084, sodium: 4163, sugar: 40, fiber: 2, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨"], allergens: [], price: 15000 },
      { name: "텐동", cat: "일식", carbs: 109, protein: 19, fat: 44, kcal: 904, sodium: 1425, sugar: 12, fiber: 2, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨"], allergens: [], price: 15000 },
      { name: "규동", cat: "일식", carbs: 70, protein: 24, fat: 17, kcal: 520, sodium: 1112, sugar: 12, fiber: 2, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨"], allergens: [], price: 12500 },
      { name: "연어초밥", cat: "일식", carbs: 40, protein: 3, fat: 0, kcal: 175, sodium: 15, sugar: 17, fiber: 2, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨"], allergens: ["egg","shellfish","sesame"], price: 11000 },
      { name: "미소라멘", cat: "일식", carbs: 75, protein: 9, fat: 13, kcal: 451, sodium: 1557, sugar: 0, fiber: 6, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["기쁨"], allergens: ["gluten"], price: 11000 },
      { name: "사케동", cat: "일식", carbs: 48, protein: 16, fat: 16, kcal: 386, sodium: 943, sugar: 7, fiber: 2, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨"], allergens: [], price: 11000 },
    ],
  },
  {
    id: "cj-bunsik", name: "충장로 청춘떡볶이", area: "충장로", cat: "분식",
    rating: 4.5, reviews: 2031, eta: "15~25", fee: 1500, minOrder: 10000,
    badges: ["단골픽"], thumb: "🌶️", tint: "#FFE0E0",
    menu: [
      { name: "치즈 떡볶이", cat: "분식", carbs: 104, protein: 14, fat: 12, kcal: 576, sodium: 1564, sugar: 18, fiber: 4, warm: true, meals: ["dinner","late"], weather: ["cold","rain"], mood: ["스트레스","심심","위로"], allergens: ["dairy","gluten","soy"], price: 7500 },
      { name: "충무김밥", cat: "분식", carbs: 82, protein: 18, fat: 4, kcal: 438, sodium: 972, sugar: 13, fiber: 6, warm: false, meals: ["breakfast","lunch"], weather: ["any"], mood: ["심심","아침"], allergens: ["egg","sesame","soy"], price: 5000 },
      { name: "비빔국수", cat: "분식", carbs: 67, protein: 16, fat: 8, kcal: 415, sodium: 1250, sugar: 7, fiber: 4, warm: false, meals: ["lunch"], weather: ["hot"], mood: ["더움","심심"], allergens: ["gluten","egg"], price: 7000 },
      { name: "떡볶이", cat: "분식", carbs: 47, protein: 6, fat: 5, kcal: 259, sodium: 704, sugar: 8, fiber: 2, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 6000 },
      { name: "김밥", cat: "분식", carbs: 46, protein: 11, fat: 10, kcal: 322, sodium: 706, sugar: 0, fiber: 3, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten","egg"], price: 6000 },
      { name: "라볶이", cat: "분식", carbs: 40, protein: 6, fat: 9, kcal: 268, sodium: 622, sugar: 2, fiber: 4, warm: false, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: [], price: 6000 },
      { name: "순대", cat: "분식", carbs: 93, protein: 29, fat: 21, kcal: 675, sodium: 1134, sugar: 2, fiber: 12, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: [], price: 7500 },
      { name: "모듬튀김", cat: "분식", carbs: 53, protein: 7, fat: 26, kcal: 468, sodium: 117, sugar: 1, fiber: 6, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 6000 },
      { name: "쫄면", cat: "분식", carbs: 128, protein: 18, fat: 14, kcal: 710, sodium: 1375, sugar: 19, fiber: 9, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 10000 },
      { name: "라면", cat: "분식", carbs: 73, protein: 13, fat: 17, kcal: 500, sodium: 1800, sugar: 6, fiber: 4, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 6000 },
    ],
  },
  {
    id: "sm-pizza", name: "상무 화덕피자공방", area: "상무지구", cat: "피자/양식",
    rating: 4.7, reviews: 654, eta: "30~40", fee: 3000, minOrder: 18000,
    badges: ["프리미엄"], thumb: "🍕", tint: "#FFEFD6",
    menu: [
      { name: "페퍼로니 화덕피자", cat: "피자", carbs: 63, protein: 23, fat: 14, kcal: 459, sodium: 537, sugar: 9, fiber: 5, warm: true, meals: ["dinner","late"], weather: ["any"], mood: ["기쁨","심심"], allergens: ["gluten","dairy"], price: 19000 },
      { name: "트러플 크림 파스타", cat: "양식", carbs: 84, protein: 16, fat: 16, kcal: 552, sodium: 208, sugar: 6, fiber: 4, warm: true, meals: ["lunch","dinner"], weather: ["cold"], mood: ["위로","기쁨"], allergens: ["gluten","dairy"], price: 15000 },
      { name: "고르곤졸라피자", cat: "피자/양식", carbs: 51, protein: 21, fat: 29, kcal: 548, sodium: 882, sugar: 10, fiber: 5, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨","심심"], allergens: ["gluten","dairy"], price: 18500 },
      { name: "알리오올리오", cat: "피자/양식", carbs: 88, protein: 37, fat: 44, kcal: 900, sodium: 1090, sugar: 4, fiber: 14, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨","심심"], allergens: [], price: 21000 },
      { name: "까르보나라", cat: "피자/양식", carbs: 88, protein: 37, fat: 44, kcal: 900, sodium: 1090, sugar: 4, fiber: 14, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨","심심"], allergens: ["dairy"], price: 21000 },
      { name: "안심스테이크", cat: "피자/양식", carbs: 0, protein: 60, fat: 16, kcal: 388, sodium: 268, sugar: 0, fiber: 2, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨","심심"], allergens: [], price: 17000 },
      { name: "리조또", cat: "피자/양식", carbs: 75, protein: 14, fat: 24, kcal: 357, sodium: 665, sugar: 6, fiber: 2, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨","심심"], allergens: [], price: 17000 },
      { name: "마르게리타피자", cat: "피자/양식", carbs: 62, protein: 21, fat: 18, kcal: 500, sodium: 900, sugar: 8, fiber: 4, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨","심심"], allergens: ["gluten","shellfish"], price: 17000 },
      { name: "하와이안피자", cat: "피자/양식", carbs: 66, protein: 22, fat: 20, kcal: 540, sodium: 1100, sugar: 12, fiber: 4, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨","심심"], allergens: ["gluten"], price: 18500 },
      { name: "봉골레파스타", cat: "피자/양식", carbs: 70, protein: 20, fat: 12, kcal: 480, sodium: 1200, sugar: 5, fiber: 4, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨","심심"], allergens: ["gluten","shellfish"], price: 17000 },
    ],
  },
  {
    id: "cd-bowl", name: "첨단 슬로우보울", area: "첨단", cat: "건강식",
    rating: 4.9, reviews: 412, eta: "20~30", fee: 2500, minOrder: 13000,
    badges: ["위생인증","샐러드맛집"], thumb: "🥗", tint: "#E3F4E1",
    menu: [
      { name: "닭가슴살 샐러드", cat: "건강식", carbs: 18, protein: 38, fat: 9, kcal: 320, sodium: 540, sugar: 6, fiber: 9, warm: false, meals: ["lunch","dinner"], weather: ["hot"], mood: ["피곤","운동후"], allergens: [], price: 11500 },
      { name: "연어 포케", cat: "건강식", carbs: 83, protein: 24, fat: 13, kcal: 548, sodium: 596, sugar: 9, fiber: 6, warm: false, meals: ["lunch","dinner"], weather: ["hot"], mood: ["기쁨","운동후"], allergens: ["soy","sesame"], price: 13500 },
      { name: "그릭요거트볼", cat: "건강식", carbs: 34, protein: 20, fat: 8, kcal: 290, sodium: 110, sugar: 16, fiber: 7, warm: false, meals: ["breakfast"], weather: ["any"], mood: ["기쁨","아침"], allergens: ["dairy","nuts"], price: 9000 },
      { name: "두부면", cat: "건강식", carbs: 3, protein: 6, fat: 7, kcal: 102, sodium: 354, sugar: 0, fiber: 3, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["운동후","피곤"], allergens: ["gluten","soy"], price: 11000 },
      { name: "곤약비빔밥", cat: "건강식", carbs: 85, protein: 31, fat: 19, kcal: 639, sodium: 1044, sugar: 0, fiber: 9, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["운동후","피곤"], allergens: ["sesame"], price: 12500 },
      { name: "단백질볼", cat: "건강식", carbs: 48, protein: 28, fat: 27, kcal: 552, sodium: 1007, sugar: 7, fiber: 6, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["운동후","피곤"], allergens: [], price: 12500 },
      { name: "채소포케", cat: "건강식", carbs: 18, protein: 2, fat: 12, kcal: 189, sodium: 354, sugar: 6, fiber: 3, warm: false, meals: ["lunch","dinner"], weather: ["hot"], mood: ["운동후","피곤"], allergens: ["shellfish","sesame"], price: 11000 },
      { name: "퀴노아 샐러드", cat: "건강식", carbs: 42, protein: 14, fat: 12, kcal: 340, sodium: 480, sugar: 7, fiber: 9, warm: false, meals: ["lunch","dinner"], weather: ["hot"], mood: ["운동후","피곤"], allergens: [], price: 11000 },
      { name: "아사이볼", cat: "건강식", carbs: 58, protein: 8, fat: 8, kcal: 320, sodium: 90, sugar: 24, fiber: 10, warm: false, meals: ["lunch","dinner"], weather: ["hot"], mood: ["운동후","피곤"], allergens: [], price: 11000 },
      { name: "그릴드치킨보울", cat: "건강식", carbs: 44, protein: 38, fat: 10, kcal: 420, sodium: 620, sugar: 6, fiber: 8, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["운동후","피곤"], allergens: [], price: 11000 },
    ],
  },
  {
    id: "bs-gukbap", name: "봉선동 한그릇국밥", area: "봉선동", cat: "한식",
    rating: 4.6, reviews: 1588, eta: "20~30", fee: 0, minOrder: 11000,
    badges: ["단골픽"], thumb: "🍲", tint: "#FBE6CC",
    menu: [
      { name: "순대국밥", cat: "한식", carbs: 51, protein: 24, fat: 7, kcal: 364, sodium: 2016, sugar: 0, fiber: 9, warm: true, meals: ["breakfast","lunch","dinner","late"], weather: ["cold","rain"], mood: ["위로","피곤","추움"], allergens: [], price: 9500 },
      { name: "얼큰 된장찌개", cat: "한식", carbs: 18, protein: 14, fat: 7, kcal: 184, sodium: 1272, sugar: 0, fiber: 6, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "제육덮밥", cat: "한식", carbs: 29, protein: 61, fat: 42, kcal: 755, sodium: 1100, sugar: 15, fiber: 4, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["스트레스","피곤"], allergens: ["soy"], price: 9500 },
      { name: "비빔밥", cat: "한식", carbs: 85, protein: 31, fat: 19, kcal: 639, sodium: 1044, sugar: 0, fiber: 9, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["sesame"], price: 10500 },
      { name: "불고기", cat: "한식", carbs: 108, protein: 26, fat: 21, kcal: 728, sodium: 1012, sugar: 0, fiber: 11, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 13000 },
      { name: "순두부찌개", cat: "한식", carbs: 4, protein: 6, fat: 3, kcal: 70, sodium: 302, sugar: 1, fiber: 2, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "갈비탕", cat: "한식", carbs: 3, protein: 57, fat: 14, kcal: 362, sodium: 1333, sugar: 1, fiber: 13, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "제육볶음", cat: "한식", carbs: 12, protein: 30, fat: 35, kcal: 488, sodium: 1253, sugar: 1, fiber: 9, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "육개장", cat: "한식", carbs: 7, protein: 16, fat: 4, kcal: 132, sodium: 884, sugar: 3, fiber: 5, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "닭볶음탕", cat: "한식", carbs: 26, protein: 36, fat: 10, kcal: 333, sodium: 1128, sugar: 1, fiber: 5, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "된장찌개", cat: "한식", carbs: 9, protein: 7, fat: 3, kcal: 92, sodium: 636, sugar: 0, fiber: 3, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
    ],
  },
  {
    id: "sw-china", name: "수완 행복반점", area: "수완지구", cat: "중식",
    rating: 4.4, reviews: 1972, eta: "25~35", fee: 1000, minOrder: 13000,
    badges: [], thumb: "🥢", tint: "#FFE3D1",
    menu: [
      { name: "옛날 짜장면", cat: "중식", carbs: 175, protein: 32, fat: 15, kcal: 918, sodium: 2466, sugar: 17, fiber: 19, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["심심","위로"], allergens: ["gluten","soy"], price: 7000 },
      { name: "삼선짬뽕", cat: "중식", carbs: 104, protein: 30, fat: 9, kcal: 602, sodium: 1365, sugar: 7, fiber: 12, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["스트레스","추움"], allergens: ["gluten","shellfish","soy"], price: 9000 },
      { name: "찹쌀 탕수육", cat: "중식", carbs: 34, protein: 20, fat: 13, kcal: 339, sodium: 438, sugar: 10, fiber: 2, warm: true, meals: ["dinner","late"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: ["gluten","soy"], price: 18000 },
      { name: "마라탕", cat: "중식", carbs: 31, protein: 23, fat: 20, kcal: 396, sodium: 2148, sugar: 2, fiber: 6, warm: true, meals: ["lunch","dinner","late"], weather: ["cold"], mood: ["스트레스","심심"], allergens: ["soy","sesame"], price: 11000 },
      { name: "볶음밥", cat: "중식", carbs: 119, protein: 19, fat: 10, kcal: 641, sodium: 742, sugar: 0, fiber: 6, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: [], price: 10500 },
      { name: "깐풍기", cat: "중식", carbs: 30, protein: 24, fat: 14, kcal: 342, sodium: 252, sugar: 6, fiber: 5, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: [], price: 9000 },
      { name: "마파두부", cat: "중식", carbs: 9, protein: 12, fat: 10, kcal: 174, sodium: 563, sugar: 4, fiber: 4, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["soy"], price: 9000 },
      { name: "군만두", cat: "중식", carbs: 56, protein: 15, fat: 25, kcal: 515, sodium: 847, sugar: 6, fiber: 8, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 10500 },
      { name: "양장피", cat: "중식", carbs: 24, protein: 16, fat: 15, kcal: 293, sodium: 1091, sugar: 1, fiber: 4, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["soy"], price: 9000 },
      { name: "유린기", cat: "중식", carbs: 40, protein: 30, fat: 32, kcal: 560, sodium: 1200, sugar: 12, fiber: 3, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["soy"], price: 10500 },
    ],
  },
  {
    id: "yb-chicken", name: "용봉 한입치킨", area: "용봉동", cat: "치킨",
    rating: 4.7, reviews: 3104, eta: "30~40", fee: 2000, minOrder: 16000,
    badges: ["리뷰왕"], thumb: "🍗", tint: "#FFEAC2",
    menu: [
      { name: "바삭 후라이드", cat: "치킨", carbs: 24, protein: 65, fat: 26, kcal: 620, sodium: 1476, sugar: 1, fiber: 1, warm: true, meals: ["dinner","late"], weather: ["any"], mood: ["기쁨","스트레스","심심"], allergens: ["gluten"], price: 18000 },
      { name: "치즈버거 세트", cat: "버거", carbs: 78, protein: 55, fat: 66, kcal: 1125, sodium: 1615, sugar: 26, fiber: 9, warm: true, meals: ["lunch","dinner","late"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten","dairy","egg"], price: 8500 },
      { name: "양념치킨", cat: "치킨", carbs: 35, protein: 29, fat: 30, kcal: 658, sodium: 1277, sugar: 20, fiber: 2, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: [], price: 19500 },
      { name: "간장치킨", cat: "치킨", carbs: 29, protein: 7, fat: 12, kcal: 271, sodium: 399, sugar: 2, fiber: 2, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: ["soy"], price: 18000 },
      { name: "마늘치킨", cat: "치킨", carbs: 35, protein: 25, fat: 30, kcal: 660, sodium: 1578, sugar: 12, fiber: 2, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: [], price: 19500 },
      { name: "파닭", cat: "치킨", carbs: 21, protein: 34, fat: 33, kcal: 514, sodium: 538, sugar: 0, fiber: 2, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: [], price: 19500 },
      { name: "반반치킨", cat: "치킨", carbs: 48, protein: 55, fat: 52, kcal: 900, sodium: 1600, sugar: 10, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: [], price: 22000 },
      { name: "로제치킨", cat: "치킨", carbs: 52, protein: 50, fat: 58, kcal: 950, sodium: 1500, sugar: 12, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: ["dairy"], price: 22000 },
      { name: "허니치킨", cat: "치킨", carbs: 60, protein: 48, fat: 50, kcal: 920, sodium: 1300, sugar: 22, fiber: 2, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: [], price: 22000 },
      { name: "순살강정", cat: "치킨", carbs: 66, protein: 40, fat: 38, kcal: 780, sodium: 1200, sugar: 20, fiber: 2, warm: false, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: [], price: 22000 },
      { name: "뿌링클치킨", cat: "치킨", carbs: 55, protein: 47, fat: 56, kcal: 940, sodium: 1500, sugar: 11, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["기쁨","스트레스"], allergens: [], price: 22000 },
    ],
  },
  {
    id: "gc-24gukbap", name: "광천 24시 순대국", area: "광천동", cat: "한식",
    rating: 4.3, reviews: 905, eta: "25~35", fee: 0, minOrder: 10000,
    badges: ["24시간"], thumb: "🌙", tint: "#E8E2F5",
    menu: [
      { name: "야식 순대국밥", cat: "한식", carbs: 51, protein: 24, fat: 7, kcal: 364, sodium: 2016, sugar: 0, fiber: 9, warm: true, meals: ["late","breakfast"], weather: ["cold","rain"], mood: ["위로","피곤","추움"], allergens: [], price: 9000 },
      { name: "김치찌개", cat: "한식", carbs: 12, protein: 15, fat: 15, kcal: 244, sodium: 1964, sugar: 3, fiber: 8, warm: true, meals: ["lunch","dinner","late"], weather: ["cold","rain"], mood: ["우울","추움","위로"], allergens: ["shellfish","soy"], price: 8500 },
      { name: "얼큰 칼칼우동", cat: "일식", carbs: 89, protein: 15, fat: 8, kcal: 497, sodium: 1890, sugar: 2, fiber: 5, warm: true, meals: ["dinner","late"], weather: ["cold","rain"], mood: ["위로","추움"], allergens: ["gluten","soy"], price: 7500 },
      { name: "비빔밥", cat: "한식", carbs: 85, protein: 31, fat: 19, kcal: 639, sodium: 1044, sugar: 0, fiber: 9, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["sesame"], price: 10500 },
      { name: "불고기", cat: "한식", carbs: 108, protein: 26, fat: 21, kcal: 728, sodium: 1012, sugar: 0, fiber: 11, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 13000 },
      { name: "순두부찌개", cat: "한식", carbs: 4, protein: 6, fat: 3, kcal: 70, sodium: 302, sugar: 1, fiber: 2, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "갈비탕", cat: "한식", carbs: 3, protein: 57, fat: 14, kcal: 362, sodium: 1333, sugar: 1, fiber: 13, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "제육볶음", cat: "한식", carbs: 12, protein: 30, fat: 35, kcal: 488, sodium: 1253, sugar: 1, fiber: 9, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "육개장", cat: "한식", carbs: 7, protein: 16, fat: 4, kcal: 132, sodium: 884, sugar: 3, fiber: 5, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "닭볶음탕", cat: "한식", carbs: 26, protein: 36, fat: 10, kcal: 333, sodium: 1128, sugar: 1, fiber: 5, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "된장찌개", cat: "한식", carbs: 9, protein: 7, fat: 3, kcal: 92, sodium: 636, sugar: 0, fiber: 3, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
    ],
  },
  {
    id: "yl-brunch", name: "양림 브런치하우스", area: "양림동", cat: "브런치",
    rating: 4.8, reviews: 521, eta: "25~35", fee: 2500, minOrder: 14000,
    badges: ["인스타맛집"], thumb: "🥑", tint: "#E5F0DA",
    menu: [
      { name: "아보카도 토스트", cat: "브런치", carbs: 102, protein: 19, fat: 5, kcal: 528, sodium: 936, sugar: 3, fiber: 7, warm: false, meals: ["breakfast"], weather: ["any"], mood: ["아침","기쁨"], allergens: ["gluten"], price: 11000 },
      { name: "에그 샌드위치", cat: "브런치", carbs: 40, protein: 18, fat: 22, kcal: 470, sodium: 820, sugar: 6, fiber: 3, warm: false, meals: ["breakfast"], weather: ["any"], mood: ["아침","피곤"], allergens: ["gluten","egg","dairy"], price: 9500 },
      { name: "전복죽", cat: "한식", carbs: 51, protein: 10, fat: 5, kcal: 296, sodium: 580, sugar: 0, fiber: 2, warm: true, meals: ["breakfast","late"], weather: ["cold","rain"], mood: ["위로","피곤"], allergens: ["shellfish"], price: 12000 },
      { name: "크로플", cat: "브런치", carbs: 50, protein: 5, fat: 18, kcal: 546, sodium: 160, sugar: 38, fiber: 2, warm: true, meals: ["breakfast","lunch","dinner"], weather: ["any"], mood: ["아침","기쁨"], allergens: ["gluten","dairy"], price: 11500 },
      { name: "팬케이크", cat: "브런치", carbs: 68, protein: 10, fat: 11, kcal: 428, sodium: 753, sugar: 12, fiber: 2, warm: true, meals: ["breakfast","lunch","dinner"], weather: ["any"], mood: ["아침","기쁨"], allergens: ["gluten","egg"], price: 10000 },
      { name: "클럽샌드위치", cat: "브런치", carbs: 48, protein: 28, fat: 27, kcal: 552, sodium: 1007, sugar: 7, fiber: 6, warm: false, meals: ["breakfast","lunch","dinner"], weather: ["any"], mood: ["아침","기쁨"], allergens: ["gluten","egg"], price: 11500 },
      { name: "베이글", cat: "브런치", carbs: 64, protein: 12, fat: 7, kcal: 367, sodium: 834, sugar: 5, fiber: 3, warm: false, meals: ["breakfast","lunch","dinner"], weather: ["any"], mood: ["아침","기쁨"], allergens: ["gluten"], price: 10000 },
      { name: "프렌치토스트", cat: "브런치", carbs: 62, protein: 14, fat: 18, kcal: 480, sodium: 520, sugar: 22, fiber: 3, warm: true, meals: ["breakfast","lunch","dinner"], weather: ["any"], mood: ["아침","기쁨"], allergens: ["gluten","egg"], price: 10000 },
      { name: "에그베네딕트", cat: "브런치", carbs: 40, protein: 22, fat: 30, kcal: 520, sodium: 980, sugar: 5, fiber: 3, warm: false, meals: ["breakfast","lunch","dinner"], weather: ["any"], mood: ["아침","기쁨"], allergens: ["egg"], price: 11500 },
      { name: "그래놀라볼", cat: "브런치", carbs: 58, protein: 12, fat: 12, kcal: 380, sodium: 140, sugar: 20, fiber: 8, warm: false, meals: ["breakfast","lunch","dinner"], weather: ["any"], mood: ["아침","기쁨"], allergens: [], price: 10000 },
      { name: "아메리칸 브렉퍼스트", cat: "브런치", carbs: 48, protein: 26, fat: 38, kcal: 640, sodium: 1200, sugar: 8, fiber: 5, warm: false, meals: ["breakfast","lunch","dinner"], weather: ["any"], mood: ["아침","기쁨"], allergens: [], price: 11500 },
    ],
  },
  {
    id: "ua-naengmyeon", name: "운암동 시원냉면", area: "운암동", cat: "한식",
    rating: 4.5, reviews: 740, eta: "20~30", fee: 1500, minOrder: 11000,
    badges: ["여름시즌"], thumb: "🧊", tint: "#DDEBF7",
    menu: [
      { name: "평양 물냉면", cat: "한식", carbs: 109, protein: 22, fat: 4, kcal: 576, sodium: 1206, sugar: 3, fiber: 5, warm: false, meals: ["lunch","dinner"], weather: ["hot"], mood: ["더움","여름","기쁨"], allergens: ["gluten","egg"], price: 10000 },
      { name: "콩국수", cat: "한식", carbs: 71, protein: 28, fat: 9, kcal: 490, sodium: 1113, sugar: 5, fiber: 16, warm: false, meals: ["lunch"], weather: ["hot"], mood: ["더움","여름"], allergens: ["soy","gluten"], price: 10000 },
      { name: "비빔냉면", cat: "한식", carbs: 73, protein: 19, fat: 8, kcal: 450, sodium: 760, sugar: 7, fiber: 6, warm: false, meals: ["lunch","dinner"], weather: ["hot"], mood: ["더움","심심"], allergens: ["gluten","egg"], price: 10000 },
      { name: "비빔밥", cat: "한식", carbs: 85, protein: 31, fat: 19, kcal: 639, sodium: 1044, sugar: 0, fiber: 9, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["sesame"], price: 10500 },
      { name: "불고기", cat: "한식", carbs: 108, protein: 26, fat: 21, kcal: 728, sodium: 1012, sugar: 0, fiber: 11, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 13000 },
      { name: "순두부찌개", cat: "한식", carbs: 4, protein: 6, fat: 3, kcal: 70, sodium: 302, sugar: 1, fiber: 2, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "갈비탕", cat: "한식", carbs: 3, protein: 57, fat: 14, kcal: 362, sodium: 1333, sugar: 1, fiber: 13, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "제육볶음", cat: "한식", carbs: 12, protein: 30, fat: 35, kcal: 488, sodium: 1253, sugar: 1, fiber: 9, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "육개장", cat: "한식", carbs: 7, protein: 16, fat: 4, kcal: 132, sodium: 884, sugar: 3, fiber: 5, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "닭볶음탕", cat: "한식", carbs: 26, protein: 36, fat: 10, kcal: 333, sodium: 1128, sugar: 1, fiber: 5, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "된장찌개", cat: "한식", carbs: 9, protein: 7, fat: 3, kcal: 92, sodium: 636, sugar: 0, fiber: 3, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
    ],
  },
  {
    id: "bs-jokbal", name: "봉선 야식족발", area: "봉선동", cat: "한식",
    rating: 4.6, reviews: 1320, eta: "35~45", fee: 2000, minOrder: 17000,
    badges: ["야식인기"], thumb: "🍖", tint: "#F3E0D2",
    menu: [
      { name: "앞다리 족발", cat: "한식", carbs: 0, protein: 116, fat: 47, kcal: 880, sodium: 1328, sugar: 1, fiber: 0, warm: true, meals: ["dinner","late"], weather: ["cold"], mood: ["스트레스","심심"], allergens: ["soy"], price: 22000 },
      { name: "부대찌개", cat: "한식", carbs: 28, protein: 16, fat: 11, kcal: 275, sodium: 850, sugar: 4, fiber: 5, warm: true, meals: ["dinner","late"], weather: ["cold","rain"], mood: ["스트레스","위로"], allergens: ["gluten","soy","dairy"], price: 13000 },
      { name: "비빔밥", cat: "한식", carbs: 85, protein: 31, fat: 19, kcal: 639, sodium: 1044, sugar: 0, fiber: 9, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["sesame"], price: 10500 },
      { name: "불고기", cat: "한식", carbs: 108, protein: 26, fat: 21, kcal: 728, sodium: 1012, sugar: 0, fiber: 11, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 13000 },
      { name: "순두부찌개", cat: "한식", carbs: 4, protein: 6, fat: 3, kcal: 70, sodium: 302, sugar: 1, fiber: 2, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "갈비탕", cat: "한식", carbs: 3, protein: 57, fat: 14, kcal: 362, sodium: 1333, sugar: 1, fiber: 13, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "제육볶음", cat: "한식", carbs: 12, protein: 30, fat: 35, kcal: 488, sodium: 1253, sugar: 1, fiber: 9, warm: true, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
      { name: "육개장", cat: "한식", carbs: 7, protein: 16, fat: 4, kcal: 132, sodium: 884, sugar: 3, fiber: 5, warm: false, meals: ["lunch","dinner"], weather: ["any"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "닭볶음탕", cat: "한식", carbs: 26, protein: 36, fat: 10, kcal: 333, sodium: 1128, sugar: 1, fiber: 5, warm: true, meals: ["late","lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: [], price: 9000 },
      { name: "된장찌개", cat: "한식", carbs: 9, protein: 7, fat: 3, kcal: 92, sodium: 636, sugar: 0, fiber: 3, warm: true, meals: ["lunch","dinner"], weather: ["cold","rain"], mood: ["위로","균형"], allergens: ["soy"], price: 9000 },
    ],
  },
  {
    id: "sw-burger", name: "수완 브루클린버거", area: "수완지구", cat: "버거",
    rating: 4.5, reviews: 512, eta: "25~35", fee: 2000, minOrder: 12000,
    badges: ["신규"], thumb: "🍔", tint: "#FFEFD0",
    menu: [
      { name: "클래식버거", cat: "버거", carbs: 44, protein: 26, fat: 30, kcal: 560, sodium: 1050, sugar: 9, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 9000 },
      { name: "치즈버거", cat: "버거", carbs: 45, protein: 30, fat: 34, kcal: 620, sodium: 1200, sugar: 9, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten","dairy"], price: 9000 },
      { name: "더블패티버거", cat: "버거", carbs: 46, protein: 46, fat: 52, kcal: 820, sodium: 1500, sugar: 10, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 11500 },
      { name: "베이컨버거", cat: "버거", carbs: 45, protein: 34, fat: 42, kcal: 700, sodium: 1400, sugar: 9, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 9000 },
      { name: "불고기버거", cat: "버거", carbs: 52, protein: 26, fat: 28, kcal: 580, sodium: 1150, sugar: 14, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten","soy"], price: 9000 },
      { name: "새우버거", cat: "버거", carbs: 50, protein: 20, fat: 26, kcal: 520, sodium: 1000, sugar: 8, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten","shellfish"], price: 9000 },
      { name: "치킨버거", cat: "버거", carbs: 48, protein: 30, fat: 30, kcal: 600, sodium: 1100, sugar: 8, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 9000 },
      { name: "아보카도버거", cat: "버거", carbs: 46, protein: 28, fat: 38, kcal: 640, sodium: 1050, sugar: 8, fiber: 5, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 9000 },
      { name: "머쉬룸버거", cat: "버거", carbs: 45, protein: 27, fat: 32, kcal: 590, sodium: 1080, sugar: 8, fiber: 4, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 9000 },
      { name: "스파이시버거", cat: "버거", carbs: 46, protein: 28, fat: 33, kcal: 610, sodium: 1300, sugar: 9, fiber: 3, warm: true, meals: ["late","lunch","dinner"], weather: ["any"], mood: ["스트레스","심심"], allergens: ["gluten"], price: 9000 },
    ],
  }
];

/* 모든 가게 메뉴를 음식 카탈로그로 평탄화 + 가게 메타 부여(엔진은 그대로 통과) */
function deriveFoods(shops) {
  const out = [];
  let id = 1;
  for (const shop of shops) {
    for (const item of shop.menu) {
      out.push({ ...item, id: id++, shopId: shop.id, shop: shop.name, area: shop.area, rating: shop.rating, eta: shop.eta });
    }
  }
  return out;
}

export const GWANGJU_FOODS = deriveFoods(GWANGJU_SHOPS);

function orderOf(name, date) {
  const f = GWANGJU_FOODS.find((x) => x.name === name) || GWANGJU_FOODS[0];
  return { id: "o-" + f.id, date, name: f.name, carbs: f.carbs, protein: f.protein, fat: f.fat, kcal: f.kcal, sodium: f.sodium, sugar: f.sugar, fiber: f.fiber };
}

export const GWANGJU_ORDERS = [
  orderOf("김치찌개", "2026-06-10"),
  orderOf("치즈 떡볶이", "2026-06-12"),
  orderOf("닭가슴살 샐러드", "2026-06-14"),
];
