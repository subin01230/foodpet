# 마이 푸드펫 사용·개발 매뉴얼

> 요기요 X 오라클 2026 해커톤 출품작 **"마이 푸드펫"** 의 통합 안내서입니다.
> 처음 받은 분은 **1~3장**만 보면 바로 실행할 수 있고, 코드를 고치거나 기능을 추가할
> 분은 **4장 이후**를 보면 됩니다.

## 목차
1. [한 줄 소개](#1-한-줄-소개)
2. [시작하기 (3분)](#2-시작하기-3분)
3. [화면 둘러보기](#3-화면-둘러보기)
4. [펫과 어떻게 대화하나요?](#4-펫과-어떻게-대화하나요)
5. [헬스케어 (알레르기 안전 가드레일)](#5-헬스케어-알레르기-안전-가드레일)
6. [추천·룰렛이 매번 다른 이유 (컨텍스트 가중 랜덤)](#6-추천룰렛이-매번-다른-이유-컨텍스트-가중-랜덤)
7. [코드 구조 한눈에 (4-레이어)](#7-코드-구조-한눈에-4-레이어)
8. [기능 켜고 끄기 (`config.js`)](#8-기능-켜고-끄기-configjs)
9. [캐릭터 디자인 바꾸기](#9-캐릭터-디자인-바꾸기)
10. [데이터 교체 — 지역 식당 메뉴 연결](#10-데이터-교체--지역-식당-메뉴-연결)
11. [AI 두뇌 교체 (규칙 ↔ Gemini ↔ OCI)](#11-ai-두뇌-교체-규칙--gemini--oci)
12. [테스트 · 빌드 · 검증](#12-테스트--빌드--검증)
13. [자주 묻는 질문 / 트러블슈팅](#13-자주-묻는-질문--트러블슈팅)

---

## 1. 한 줄 소개
**"내가 주문한 음식으로 키우는 다마고치 푸드펫."**
주문 데이터(영양)가 캐릭터의 성장 연료가 되고, 펫은 사용자의 기분을 공감하며 다음
끼니를 추천·룰렛으로 골라줍니다. 게이미피케이션 + AI 라이프케어 + 대화형 UX.

## 2. 시작하기 (3분)

### 요구사항
- **Node.js 18 이상** (확인: `node -v`)
- 모던 브라우저 (Chrome 권장)

### 실행
```bash
cd foodpet
npm install      # 최초 1회
npm run dev      # 개발 서버 → http://localhost:5173
```
브라우저에서 화면이 뜨면 성공입니다. 코드 저장 시 화면이 자동 갱신(HMR)돼요.

### 자주 쓰는 명령
| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 배포용 빌드(`dist/`) |
| `npm run preview` | 빌드 결과 미리보기 |
| `npm test` | 엔진 순수 로직 유닛 테스트 (`node --test`) |

---

## 3. 화면 둘러보기

상단에 **두 개의 탭**이 있습니다.

### 🍔 요기요 화면
요기요 홈을 본뜬 **광주광역시 가게 리스트**(동명동 기준) 위에 **펫이 자유롭게 떠다닙니다.**
각 가게 카드에는 ⭐별점·🛵배달시간·배달비·최소주문·대표메뉴가 실제 앱처럼 표시됩니다.
> ⚠️ 기본 가게/메뉴/평점은 **가상**입니다(요기요 데이터를 쓰지 않음). 현실감을 위해 광주의
> 실제 동네 이름만 빌렸어요(`src/data/gwangjuShops.js`). 여기에 `publicShops` 플래그로
> **북구 공공데이터 실가게 36곳**(`bukguShops.js`)이 합류합니다 — 실가게는 평점을 날조하지
> 않고 예시 메뉴임을 표기합니다(10장).

- 화면을 손으로 만지면 (펫이 아닌 곳) → 가게 리스트가 그대로 스크롤
- 펫을 **탭** → 펫이 말풍선으로 한마디
- 펫을 **길게 눌러 드래그** → 위치 이동
- 드래그하는 순간 **왼쪽 위에 🏠 "집으로 돌려보내기" 영역**이 나타나고, 거기에 놓으면 펫만 사라지고(집으로) 요기요 화면은 계속 그대로
- 펫이 집에 가 있으면 **🐾 펫 불러내기** 버튼이 떠서 다시 꺼낼 수 있음
- 우상단에 펫이 자동으로 파악한 **🕒 시간·날씨 칩** 표시
- **추천·룰렛을 돌리면** 펫이 고른 가게가 리스트에서 **🐾 펫 추천**으로 강조되고, 룰렛 결과 카드에 `📍동네 · 가게 · ⭐별점 · 🛵배달시간`이 함께 떠요 — 펫이 지역 가맹점을 실시간으로 보고 고른다는 걸 보여줍니다.

### 📊 펫 대시보드
펫의 코지룸 + 영양 분석 화면입니다.
- 펫의 **현재 레벨/단계** (예: Lv.2 · 작은구름)
- **다음 레벨까지 XP 바**
- **매크로 비율**(탄/단/지) + 누적 통계
- **확장 영양 플래그** — 나트륨/당류/식이섬유 과다·부족 표시
- 하단 DEMO 바에서 시연: `+ 주문 추가(성장)`, `🏥 헬스케어`, `🍔 요기요로 내보내기`, 초기화

### 펫의 외형은 두 축으로 결정됩니다
- **성장 단계(`stage`)** — 레벨에 따라 7단계: 알 → 작은구름 → 중간구름 → 큰구름 → 배달가방 구름 → 헬멧 구름 → 라이더 구름 (`engine/petEngine.js`의 `STAGES`)
- **펫 디자인** — 대시보드 상단에서 선택 (기본 4종 + 구독 2종, `features/petDesigns/`)

> 식습관(매크로: 균형/단백질/탄수/지방)은 이제 외형이 아니라 대시보드의 통계·식습관 판정에 반영됩니다.

---

## 4. 펫과 어떻게 대화하나요?

펫을 탭하면 말풍선이 뜨고, 화면 하단의 **입력창/추천 칩**(`오늘 너무 우울해`,
`룰렛 돌려줘` 등)으로 입력을 보낼 수 있습니다.
**🎙️ 말하기**(음성 입력, Chrome)는 `FEATURES.voice`가 기본 OFF라 켜야 나타납니다(8장).

펫은 입력에서 **세 가지 의도**를 자동으로 가립니다:

| 의도 | 트리거 예시 | 펫의 반응 |
|---|---|---|
| **공감** | "오늘 너무 우울해" / "스트레스 받아" | 감정에 맞는 멘트 + 가벼운 메뉴 한 가지 곁들임 |
| **추천** | "메뉴 추천해줘" / "뭐 먹을지 골라줘" | 상위 3개를 말풍선으로 |
| **룰렛** | "룰렛 돌려줘" / "골라줘" | 룰렛 모달 + 펫이 회전판 가장자리에서 응원 |

> 💡 사용자는 **기분만** 주면 됩니다. 시간·날씨는 펫이 자동으로 파악해 추천에 녹입니다 (아래 5·6장).

---

## 5. 헬스케어 (알레르기 안전 가드레일)

대시보드의 **🏥 헬스케어** 버튼 → 알레르기를 체크하세요 (우유/글루텐/견과류/계란/갑각류/대두/참깨).
- 선택값은 브라우저 `localStorage`에 저장됩니다.
- 펫이 **위험 음식을 추천·룰렛·랜덤주문에서 자동 제외**합니다.
- 추천 멘트에 `(🛡️ 갑각류는 빼고 골랐어!)` 처럼 알림이 붙고, 화면에 🛡️ 가드레일 배지가 표시됩니다.
- 모든 메뉴가 알레르기에 걸려서 안전한 게 없으면 펫이 *"헬스케어에서 조정해줄래?"* 라고 안내합니다.

---

## 6. 추천·룰렛이 매번 다른 이유 (컨텍스트 가중 랜덤)

이전 버전엔 룰렛이 항상 같은 메뉴 안에서 돌았어요. 지금은 **컨텍스트 점수 + 가중 랜덤 샘플링**으로
**매번 다른**(그러나 상황에 맞는) 메뉴가 올라옵니다.

각 음식의 점수 = `(기분 + 날씨 + 끼니대 + 영양 + 가드레일)` 가중치, 거기에 가중 랜덤 비복원 샘플링.

펫이 자동으로 보는 것들:
- **시간** (브라우저 시계) → 아침/점심/저녁/야식 — 야식·아침엔 무거운 메뉴는 후순위
- **날씨** (위치 → Open‑Meteo, 키 불필요) → 더우면 시원한 쪽, 추움/비 → 따뜻한 쪽
- **기분** (대화 입력) → 우울/스트레스/피곤/기쁨/심심 태그 매칭
- **누적 영양** → 부족한 영양소를 채우는 메뉴 우대, 나트륨·당류 과다면 짠/단 메뉴 후순위
- **알레르기** → 전면 제외 (5장)

> 위치 권한을 거부해도 **서울 기준 날씨로 폴백**해 동작이 끊기지 않습니다.

---

## 7. 코드 구조 한눈에 (4-레이어)

```
src/
├─ config.js                # ★ 중앙 기능 스위치(FEATURES) + AI 두뇌 선택(rule/gemini/oci)
├─ ai/                      # AI "두뇌" 어댑터 (같은 인터페이스로 갈아끼움)
│  ├─ index.js              #   getAIProvider() — 선택된 provider 반환
│  ├─ ruleProvider.js       #   기본: 규칙 기반 (LLM 없이 동작, 모든 provider의 최종 폴백)
│  ├─ geminiProvider.js     #   Gemini — 안전 후보 위에서 재정렬·대사만 (실패 시 규칙 폴백)
│  ├─ geminiClient.js       #   Gemini REST 호출(키 직접/프록시) + 모델 폴백 체인
│  └─ ociProvider.js        #   OCI Generative AI 스왑 시연용 스텁(서명 프록시/mock)
│
├─ engine/                  # ① ENGINE — 순수 로직 (node --test 로 검증)
│  ├─ petEngine.js          #   영양 누적 → XP/레벨/진화(7단계), 알레르기 가드레일
│  ├─ rouletteEngine.js     #   의도 분류 + 컨텍스트 가중 추천 풀
│  ├─ rouletteWheel.js      #   캔버스 룰렛 그리기 + 당첨 계산(순수)
│  ├─ emotionPrior.js       #   감정 → 음식 prior 가중
│  ├─ foodFeatures.js       #   음식 특성 벡터화
│  └─ *.test.js             #   유닛 테스트
│
├─ data/                    # 데이터 레이어 — 지역 식당 연결 자리
│  ├─ gwangjuShops.js       #   시연 데이터: 광주 가상 가맹점 + 메뉴
│  ├─ bukguShops.js         #   북구 공공데이터 실가게 36곳 (publicShops 플래그)
│  ├─ shopCatalog.js        #   가상 + 공공데이터 카탈로그 병합
│  ├─ foods.js              #   일반 음식 카탈로그 템플릿 + 알레르기 라벨 (보존)
│  ├─ nutritionApi.js       #   식약처 영양 OpenAPI 클라이언트(동일출처 프록시 경유)
│  └─ dataSource.js         #   어댑터: 데모=mock / 실서비스=요기요 커머스 API
│
├─ features/                # 독립 기능 모듈 16개 — 상세는 src/features/README.md
│  └─ <name>/               #   achievements · badges · capture · coupons · dailyCheckIn
│                           #   deliveryChat · mealGreeting · moodInput · petDesigns
│                           #   postDeliveryFeedback · privacy · proactiveTalk
│                           #   recommendationCards · roomDecor · roomScene · userProfile
│
├─ hooks/
│  ├─ usePetBrain.js        #   펫의 "두뇌" 한 곳에 모음 (재사용 훅)
│  ├─ useAutoContext.js     #   자동 시간·날씨 (사용자는 기분만)
│  └─ resetKeys.js          #   데모 초기화 시 지울 localStorage 키 목록
│
├─ components/
│  ├─ PetAvatar.jsx         # ② AVATAR — 외형 (성장 단계별 PNG + 선택 디자인)
│  ├─ PetCharacter.jsx      # ③ PET — 로밍/탭/드래그/음성 오버레이
│  ├─ PetSpace.jsx          # ④ SPACE — 코지룸 + 대시보드 (조율자)
│  ├─ PetGrowthModal.jsx    #   성장 단계 안내 모달
│  ├─ YogiyoScreen.jsx      #   요기요 홈 목업 컨테이너
│  ├─ YogiyoDemo.jsx        #   요기요 + 펫 오버레이 + 드롭존
│  ├─ yogiyo/               #   요기요 목업 하위 화면 (홈/가게목록/가게상세/장바구니/주문내역/마이 등)
│  ├─ RouletteModal.jsx     #   회전판 룰렛 + 펫 응원
│  ├─ HealthcareModal.jsx   #   알레르기 입력
│  ├─ ui.jsx                #   작은 UI 조각 (MacroBar/Stat/MicIcon/ContextChip)
│  └─ styles.js             #   스타일·키프레임·색 매핑
│
├─ App.jsx                  # 탭 전환 + 같은 펫 두뇌 공유
└─ main.jsx                 # 엔트리
```

### 한 가지 원칙
**외형은 외형끼리, 로직은 로직끼리, 데이터는 데이터끼리.** 그래서 캐릭터 디자인을 바꾸려면
`PetAvatar.jsx`만, 추천 규칙을 바꾸려면 `engine/`만, 음식을 바꾸려면 `data/`만 손대면 됩니다.

---

## 8. 기능 켜고 끄기 (`config.js`)

모든 기능은 **`src/config.js` 한 곳**에서 켜고 끕니다. 값을 `false` 로 바꾸면 해당 기능이
화면/동작에서 깔끔히 사라집니다 (다른 코드 수정 불필요).

```js
// src/config.js — 발췌 (전체 플래그와 최신 기본값은 파일 참조)
export const FEATURES = {
  voice: false,        // 음성 인식 — 별도 음성 동의 UI 전까지 기본 OFF
  roaming: true,       // 캐릭터 자유 로밍
  roulette: true,      // 추천 룰렛
  dashboard: true,     // 영양 대시보드
  healthFlags: true,   // 확장 영양 플래그(나트륨/당류/식이섬유)
  growthFx: true,      // 레벨업/진화 연출
  dailyCheckIn: true,  // 하루 1회 출석 먹이
  publicShops: true,   // 북구 공공데이터 실가게 합류
  // ... 기능별 플래그 계속 — src/features/README.md 의 표 참조
};

export const AI_PROVIDER = "gemini"; // 'rule' | 'gemini' | 'oci' (11장)
```

> AI 두뇌는 URL `?ai=rule|gemini|oci` 또는 대시보드 DEMO 바에서 런타임 전환할 수
> 있습니다(localStorage 오버라이드, 새로고침 시 적용 — `resolveAIProvider()`).

> 예: 로밍이 거슬리면 `roaming: false` → 펫이 가만히 있음.
> 룰렛을 빼고 싶으면 `roulette: false` → 룰렛 모달 자체가 안 뜸.

---

## 9. 캐릭터 디자인 바꾸기

캐릭터 외형은 **`src/components/PetAvatar.jsx`** 가 그립니다 — 성장 단계(stage)별
PNG 이미지를 `features/petDesigns/petDesignImages.js` 에서 가져와 표시하고, 사용자가
대시보드에서 고른 **펫 디자인**(기본 4종: 기본/비/눈/천둥 + 구독 2종: 해변/산타)에 따라
이미지 세트가 바뀝니다. 나머지 코드는 외형을 모릅니다 — 다음 props만 넘깁니다:

```jsx
<PetAvatar stage={...} mood={...} size={...} />
```
- `stage` : 7단계 객체 (알 → 작은구름 → 중간구름 → 큰구름 → 배달가방 구름 → 헬멧 구름 → 라이더 구름)
- `mood`  : idle / talking / walking (호흡·말하기·걷기 애니메이션)

| 바꾸려는 것 | 어디 | 난이도 |
|---|---|---|
| **단계별 기본 이미지 교체** | `assets/cloud-pet/` 의 `stage-XX-*.png` | ⭐ |
| **새 디자인 추가** | `assets/cloud-pet/designs/<id>/` 에 단계별 PNG + `petDesigns.js`·`petDesignImages.js` 등록 | ⭐⭐ |
| **완전히 새 캐릭터** (팀 아트로 교체) | 이미지 세트 교체 (props 시그니처 유지) | ⭐⭐ |
| **성장 단계 수·기준** | `engine/petEngine.js`의 `STAGES` | ⭐⭐ |

---

## 10. 데이터 교체 — 지역 식당 메뉴 연결

현재 시연 데이터는 **광주광역시 가상 가맹점** `data/gwangjuShops.js` 입니다(`dataSource` 가 이걸 공급).
스키마만 같으면 추천 엔진/룰렛/가드레일은 코드 변경 없이 동작합니다.

> ⚠️ **법적 안내:** `gwangjuShops.js` 의 상호·메뉴·평점·배달정보는 **전부 가상**입니다. 실제
> 요기요 가맹점 데이터를 크롤링/복제하지 않았고, 현실감을 위해 광주의 실제 **동네(상권)**
> 이름만 빌렸습니다. 실제 데이터로 바꾸려면 정식 제휴/API를 통해서만 하세요.

### 광주 시연 데이터 구조 (`data/gwangjuShops.js`)
- `GWANGJU_SHOPS` : 가게 배열. 각 가게는 `{ id, name, area(동네), cat, rating, reviews, eta, fee, minOrder, badges, thumb, tint, menu[] }`.
- `menu[]` 의 각 항목이 곧 **음식 한 건**(아래 스키마)이며, 거기에 가게 메타(`shop`·`area`·`rating`·`eta`·`price`)가 자동으로 얹혀(`deriveFoods`) 추천 결과가 "어느 동네 어느 가게"인지까지 들고 다닙니다.
- `GWANGJU_FOODS` : 모든 가게 메뉴를 평탄화한 음식 카탈로그(펫 추천 엔진이 사용).
- 가게/메뉴를 추가하려면 `GWANGJU_SHOPS` 에 객체만 더 넣으면 끝 — 화면·추천·룰렛이 자동 반영됩니다.

> 일반(지역 무관) 음식 템플릿은 `data/foods.js` 에 그대로 보존돼 있어, 다른 지역으로 갈아끼울 때 참고용으로 씁니다.

### 음식 한 건의 스키마
```js
{
  id: 1,
  name: "손칼국수",
  cat: "한식",
  // 영양(한 끼)
  carbs: 78, protein: 18, fat: 10, kcal: 520,
  sodium: 1600, sugar: 5, fiber: 4,
  // 컨텍스트 태그
  warm: true,                          // 따뜻한 음식
  meals: ["lunch", "dinner"],          // breakfast/lunch/dinner/late
  weather: ["cold", "rain"],           // hot/cold/rain/any
  mood: ["위로", "추움"],              // 감정 매칭용
  // 안전 가드레일
  allergens: ["gluten", "shellfish"],  // ALLERGENS 키 배열
  price: 9000,                         // 표시용(원)
  // ↓ deriveFoods 가 가게 메타를 자동 부여
  // shop, shopId, area, rating, eta
}
```

### 데이터 소스 — 데모 vs 실서비스

데이터는 두 종류이고, 소유자가 다릅니다.

| 데이터 | 소유자 | 데모(지금) | 실서비스(요기요 앱 내) |
|---|---|---|---|
| 커머스 = 가게·메뉴·**주문 내역** | **요기요** | mock (가상 가맹점 + 북구 공공데이터) | **요기요 내부 서비스 API**(읽기 전용) |
| 펫 상태 = 레벨·감정·뱃지·방꾸미기 | **푸드펫** | localStorage | 소유 저장소(요기요 프로필 / OCI Autonomous DB) |

푸드펫은 **요기요 위에 얹히는 리텐션 레이어**입니다. 그래서 실서비스에서 식당·주문
데이터는 *우리가 별도 DB에 복제하는 게 아니라* 요기요 것을 읽습니다("당신의 실제 요기요
주문이 펫을 키운다"가 제품의 핵심이므로 주문 데이터는 반드시 요기요에서 옵니다).

> 이전 버전은 이 자리에 "Supabase 어댑터"를 뒀지만, Supabase는 *푸드펫이 자기 식당
> 카탈로그 DB를 소유한 독립 앱*이라는 그림이라 리텐션 레이어 정체성과 어긋납니다. 그래서
> 폐기하고, 어댑터를 요기요 커머스 API 연결 자리(`dataSource.js` 의 `remoteSource`)로
> 바꿨습니다.

**연결 방법(실서비스 통합 시):** `.env` 에 커머스 API 엔드포인트를 지정하면 `dataSource`
가 원격 어댑터로 전환됩니다.
```bash
# foodpet/.env  (반드시 .gitignore, 절대 커밋 금지)
VITE_COMMERCE_API_URL=https://api.yogiyo.internal/...
```
- 값이 있으면 `data/dataSource.js` 가 `remoteSource`(요기요 커머스 어댑터)로 전환됩니다.
- 실제 요청은 `remoteSource` 의 getShops/getOrders/getFoods 자리에 작성합니다(반환 스키마만
  mock 과 맞추면 앱·엔진은 무변경).
- 펫 상태 저장소는 이 커머스 채널과 **별개**입니다(위 표 ② — 지금은 localStorage).

> 키/시크릿은 **절대 코드에 하드코딩하지 마세요.** `.env` 만 사용.

---

## 11. AI 두뇌 교체 (규칙 ↔ Gemini ↔ OCI)

펫의 두뇌는 **어댑터(provider) 구조**입니다 — 앱은 누가 답하는지 모르고 이것만 호출합니다:
```js
const ai = getAIProvider();
const res = await ai.respond({ text, stats, foods, context, allergies });
// res = { intent, emotion, reply, pool?, suggestion? }
```

### 현재 provider 3종 (`config.js`의 `AI_PROVIDER`)
| id | 파일 | 역할 |
|---|---|---|
| `rule` | `ai/ruleProvider.js` | 규칙 기반 — LLM 없이 동작, **모든 provider의 최종 폴백** |
| `gemini` (기본) | `ai/geminiProvider.js` | 안전 후보 위에서 **재정렬·대사 표현만** Gemini가 담당. 고빈도=3.1 Flash-Lite, 저빈도·고가치=3.5 Flash 이원 티어링 + 모델 폴백 체인 |
| `oci` | `ai/ociProvider.js` | OCI Generative AI 스왑 시연용 스텁 — 서명 프록시 필요(mock 모드 지원) |

### Gemini 연결 방법
- **데모(로컬)**: `.env` 에 `VITE_GEMINI_API_KEY` (클라이언트 직접 호출)
- **배포**: 동일출처 서버리스 프록시 `/api/gemini` (`api/gemini.js`) — 키를 클라에 노출하지 않음
- 키·프록시가 없거나 호출이 실패하면 **자동으로 규칙 기반 폴백** → 데모가 안 끊깁니다.
  (로컬 `npm run dev` 는 프록시가 없으므로 규칙 폴백으로 도는 것이 정상입니다.)

### 런타임 전환
URL `?ai=rule|gemini|oci` 또는 대시보드 DEMO 바의 AI 선택 — localStorage 에 저장되고
새로고침 시 적용됩니다.

> **안전 원칙**: 알레르기 가드레일·점수·prior 는 항상 결정론 엔진이 계산하고, LLM 은
> 안전 후보 위에서의 재정렬과 표현만 담당합니다.

---

## 12. 테스트 · 빌드 · 검증

### 엔진 유닛 테스트 (`npm test`)
순수 함수만 골라 `node --test` 로 검증. 현재 **156개 (테스트 파일 20개)**:
- **engine/** — petEngine(성장·가드레일), rouletteEngine(의도·가중), rouletteWheel(당첨 계산), emotionPrior, foodFeatures
- **ai/** — geminiProvider · ociProvider (폴백·안전 검증)
- **data/·components/** — shopCatalog(카탈로그 병합), cartUtils(장바구니)
- **features/** — badges · coupons · dailyCheckIn · deliveryChat · mealGreeting · moodInput · postDeliveryFeedback · privacy · proactiveTalk · recommendationCards · userProfile 의 각 엔진

### 빌드 (`npm run build`)
`dist/` 폴더에 정적 산출물 생성. `npm run preview` 로 빌드 결과를 로컬에서 확인.

### 시연 시 체크리스트
- [ ] 요기요 화면에서 펫 탭/드래그 동작
- [ ] 드롭존(왼쪽 위)에 놓으면 펫만 사라지고 화면은 그대로
- [ ] 헬스케어에서 알레르기 체크 → 룰렛에 위험 메뉴가 없는지
- [ ] "룰렛 돌려줘"를 여러 번 → 매번 다른 메뉴 풀
- [ ] 비 오는 날/추운 날 → 따뜻한 메뉴 비중 증가
- [ ] 룰렛 안에서 펫이 회전판 가장자리에 자리잡고 응원

---

## 13. 자주 묻는 질문 / 트러블슈팅

**Q. `npm install` 에서 멈춰요.**
A. Node 버전을 확인하세요(`node -v` → 18 이상). 회사/학교 방화벽일 수도 있어요. 그래도 안 되면 화면 그대로 알려주세요.

**Q. 음성 인식 버튼이 안 나와요.**
A. `FEATURES.voice` 가 기본 OFF 입니다(별도 음성 동의 UI 전까지). `config.js` 에서 켜도
브라우저가 Web Speech API 를 지원해야 해요(Chrome 권장). 미지원 시엔 자동으로 사라지고, 텍스트 입력칸/칩으로 같은 시연이 됩니다.

**Q. 위치 권한 팝업이 떠요.**
A. 날씨 자동 인지(Open‑Meteo)를 위한 것이에요. **허용**하면 내 지역 날씨, **거부**해도 서울 기준으로 동작합니다.

**Q. 알레르기를 다 체크하니 펫이 추천을 못 해요.**
A. 안전 가드레일이 모든 메뉴를 걸러낸 상태입니다. 헬스케어에서 일부를 해제하세요. (펫도 그렇게 안내합니다.)

**Q. 펫 대시보드에 펫이 안 보여요.**
A. 알려진 버그는 고쳐졌어요. 그래도 보이지 않으면 브라우저 새로고침. 그래도 안 되면 콘솔 에러를 알려주세요.

**Q. "다시 돌리기" 누르니 룰렛이 중간에 멈춰요.**
A. 알려진 버그는 고쳐졌어요(rAF/state 타이밍 충돌). 최신 코드로 `git pull` 받으세요.

**Q. 최신 코드로 받으려면?**
A. `foodpet` 저장소 루트에서 `git pull`. 새 패키지가 추가됐다면 `npm install`.

---

문의·제안은 PR 또는 이슈로. 즐겁게 키워주세요 🐣
