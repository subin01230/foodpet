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
7. [코드 구조 한눈에](#7-코드-구조-한눈에)
8. [기능 켜고 끄기 (`config.js`)](#8-기능-켜고-끄기-configjs)
9. [캐릭터 디자인 바꾸기](#9-캐릭터-디자인-바꾸기)
10. [데이터 교체 — 지역 식당 메뉴 연결](#10-데이터-교체--지역-식당-메뉴-연결)
11. [AI 두뇌 교체 (규칙 / Gemini / OCI)](#11-ai-두뇌-교체-규칙--gemini--oci)
12. [OCI 통합 (이원 모델 + ADB/Vector/Functions)](#12-oci-통합-이원-모델--adbvectorfunctions)
13. [테스트 · 빌드 · 검증](#13-테스트--빌드--검증)
14. [자주 묻는 질문 / 트러블슈팅](#14-자주-묻는-질문--트러블슈팅)

---

## 1. 한 줄 소개
**"내가 주문한 음식으로 키우는 다마고치 푸드펫."**
주문 데이터(영양)가 캐릭터의 성장 연료가 되고, 펫은 사용자의 기분을 공감하며 다음
끼니를 추천·룰렛으로 골라줍니다. 게이미피케이션 + AI 라이프케어 + 대화형 UX.

## 2. 시작하기 (3분)

### 요구사항
- **Node.js 18 이상** (확인: `node -v`)
- 모던 브라우저 (Chrome 권장 — 음성 인식 지원)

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
> ⚠️ 가게/메뉴/평점은 전부 **가상**입니다(요기요 데이터를 쓰지 않음). 현실감을 위해 광주의
> 실제 동네 이름만 빌렸어요. 데이터는 `src/data/gwangjuShops.js` 한 곳에 있습니다(10장).

- 화면을 손으로 만지면 (펫이 아닌 곳) → 가게 리스트가 그대로 스크롤
- 펫을 **탭** → 펫이 말풍선으로 한마디
- 펫을 **길게 눌러 드래그** → 위치 이동
- 드래그하는 순간 **왼쪽 위에 🏠 "집으로 돌려보내기" 영역**이 나타나고, 거기에 놓으면 펫만 사라지고(집으로) 요기요 화면은 계속 그대로
- 펫이 집에 가 있으면 **🐾 펫 불러내기** 버튼이 떠서 다시 꺼낼 수 있음
- 우상단에 펫이 자동으로 파악한 **🕒 시간·날씨 칩** 표시
- **추천·룰렛을 돌리면** 펫이 고른 가게가 리스트에서 **🐾 펫 추천**으로 강조되고, 룰렛 결과 카드에 `📍동네 · 가게 · ⭐별점 · 🛵배달시간`이 함께 떠요 — 펫이 지역 가맹점을 실시간으로 보고 고른다는 걸 보여줍니다.

### 📊 펫 대시보드
펫의 코지룸 + 영양 분석 화면입니다.
- 펫의 **현재 레벨/단계** (예: Lv.2 · 아기)
- **다음 레벨까지 XP 바**
- **매크로 비율**(탄/단/지) + 누적 통계
- **확장 영양 플래그** — 나트륨/당류/식이섬유 과다·부족 표시
- 하단 DEMO 바에서 시연: `+ 주문 추가(성장)`, `🏥 헬스케어`, `🍔 요기요로 내보내기`, 초기화

### 펫의 외형은 두 축으로 결정됩니다
- **성장 단계(`stage`)** — 누적 주문량에 따라 5단계: 알 → 아기 → 어린이 → 청소년 → 어른
- **식습관 색(`macro`)** — 누적 영양의 우세 매크로:
  - 🟢 균형형 · 🔴 단백질형 · 🟡 탄수형 · 🟣 지방형

---

## 4. 펫과 어떻게 대화하나요?

펫을 탭하면 말풍선이 뜨고, 거기서 **🎙️ 말하기** 버튼으로 음성 입력 (Chrome).
또는 화면 하단의 **입력창/추천 칩**(`오늘 너무 우울해`, `룰렛 돌려줘` 등)으로
같은 입력을 보낼 수 있습니다.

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

## 7. 코드 구조 한눈에

```
foodpet/
├─ src/
│  ├─ config.js             # ★ 중앙 기능 스위치 + AI 두뇌 선택
│  ├─ ai/                   # AI "두뇌" 어댑터 (같은 인터페이스로 갈아끼움)
│  │  ├─ index.js           #   getAIProvider() — config/URL 보고 provider 반환
│  │  ├─ ruleProvider.js    #   기본: 규칙 기반 (LLM 없이 동작 — 항상 폴백처)
│  │  ├─ geminiProvider.js  #   Gemini 재정렬 + 대사 (geminiClient.js 사용)
│  │  └─ ociProvider.js     #   OCI GenAI 이원(Gemini·Cohere) — 프록시 없으면 규칙 폴백
│  │
│  ├─ engine/               # ① ENGINE — 순수 로직 (테스트 가능)
│  │  ├─ petEngine.js       #   영양 누적 → XP/레벨/진화, 알레르기 가드레일
│  │  ├─ rouletteEngine.js  #   의도 분류 + 컨텍스트 가중 추천 풀
│  │  ├─ foodFeatures.js    #   음식 → 질감/온도/포만감 특징 파생
│  │  ├─ emotionPrior.js    #   감정 → 메뉴 prior
│  │  ├─ rouletteWheel.js   #   캔버스 룰렛 그리기 + 당첨 계산(순수)
│  │  └─ *.test.js          #   유닛 테스트
│  │
│  ├─ data/                 # 데이터 레이어 — 어댑터가 소스를 감춤
│  │  ├─ gwangjuShops.js    #   시연 데이터: 광주 가상 가맹점 + 메뉴
│  │  ├─ bukguShops.js      #   북구 공공데이터 실가게(publicShops 토글)
│  │  ├─ shopCatalog.js     #   가상 + 공공데이터 병합 카탈로그
│  │  ├─ foods.js           #   일반 음식 템플릿 + 알레르기 라벨(ALLERGENS)
│  │  ├─ nutritionApi.js    #   식약처 영양 API 보강(프록시 경유)
│  │  ├─ ociDbSource.js     #   OCI ADB 읽기 전용 어댑터(검수 승인 데이터)
│  │  └─ dataSource.js      #   어댑터: OCI ADB > 요기요 커머스 API > mock
│  │
│  ├─ features/             # 독립 제품 기능 모듈 (config 플래그로 자기 자신 on/off)
│  │  └─ badges · coupons · roomDecor · moodInput · proactiveTalk · userProfile …
│  │
│  ├─ hooks/
│  │  ├─ usePetBrain.js     #   펫의 "두뇌" 한 곳에 모음 (재사용 훅)
│  │  └─ useAutoContext.js  #   자동 시간·날씨 (사용자는 기분만)
│  │
│  ├─ components/
│  │  ├─ PetAvatar.jsx      # ② AVATAR — 외형 (팀 아트 교체 자리)
│  │  ├─ PetCharacter.jsx   # ③ PET — 로밍/탭/드래그/음성 오버레이
│  │  ├─ PetSpace.jsx       # ④ SPACE — 코지룸 + 대시보드 (AI 선택 모달·상태 배지)
│  │  ├─ YogiyoScreen.jsx   #   요기요 홈 목업 (yogiyo/ 하위 화면들)
│  │  ├─ RouletteModal.jsx  #   회전판 룰렛 + 펫 응원
│  │  ├─ HealthcareModal.jsx#   알레르기 입력
│  │  └─ styles.js / ui.jsx #   스타일·색 매핑 · 작은 UI 조각
│  │
│  ├─ App.jsx               # 탭 전환 + 같은 펫 두뇌 공유
│  └─ main.jsx              # 엔트리
│
├─ api/                     # Vercel 서버리스 프록시 (브라우저에 secret 미노출)
│  ├─ gemini.js             #   Gemini 프록시(키 은닉)
│  ├─ nutrition.js          #   식약처 영양 API 프록시
│  ├─ oci-genai.js          #   OCI GenAI 서명 프록시(이원 variant)
│  ├─ foodpet-data.js       #   OCI ADB ORDS 프록시(검수 데이터)
│  ├─ vector-search.js      #   OCI Vector Search 프록시(골격)
│  ├─ _oci-core.js          #   서명·본문·모델매핑 공통 모듈(_ = 라우팅 제외)
│  └─ _http-guard.js        #   origin allowlist + 오류 마스킹 공통 가드
│
├─ functions/oci-genai-proxy/  # OCI Functions 이전 경로 skeleton
├─ docs/oci/                #   OCI 산출물 (ddl.sql · apex-console.md · functions-gateway-vault.md)
└─ scripts/check-secrets.mjs   # 커밋 시 시크릿 자동 차단(pre-commit 훅)
```

### 한 가지 원칙
**외형은 외형끼리, 로직은 로직끼리, 데이터는 데이터끼리.** 그래서 캐릭터 디자인을 바꾸려면
`PetAvatar.jsx`만, 추천 규칙을 바꾸려면 `engine/`만, 음식을 바꾸려면 `data/`만 손대면 됩니다.

---

## 8. 기능 켜고 끄기 (`config.js`)

모든 기능은 **`src/config.js` 한 곳**에서 켜고 끕니다. 값을 `false` 로 바꾸면 해당 기능이
화면/동작에서 깔끔히 사라집니다 (다른 코드 수정 불필요).

```js
// src/config.js (일부)
export const FEATURES = {
  voice: true,        // 음성 인식(말하기 버튼)
  roaming: true,      // 캐릭터 자유 로밍
  roulette: true,     // 추천 룰렛
  dashboard: true,    // 영양 대시보드
  healthFlags: true,  // 확장 영양 플래그(나트륨/당류/식이섬유)
  growthFx: true,     // 레벨업/진화 연출
  // … 이 외에도 features/ 모듈 토글(badges·roomDecor·moodInput·coupons 등) 다수
};

// AI "두뇌" 선택: 'rule' | 'gemini'(기본) | 'oci'(OCI·Gemini) | 'oci-cohere'(OCI·Cohere)
//  - 키/프록시가 없거나 호출이 실패하면 어떤 provider 든 규칙 기반으로 자동 폴백.
export const AI_PROVIDER = "gemini";
export const AI_PROVIDER_IDS = ["rule", "gemini", "oci", "oci-cohere"];
```

> 예: 로밍이 거슬리면 `roaming: false` → 펫이 가만히 있음.
> 룰렛을 빼고 싶으면 `roulette: false` → 룰렛 모달 자체가 안 뜸.
> AI 두뇌는 `AI_PROVIDER` 상수 외에 **URL `?ai=oci-cohere`** 나 화면의 **AI 선택 모달**로도
> 런타임 전환됩니다(마운트 시 1회 고정 → 전환 후 새로고침). 자세한 내용은 11·12장.

---

## 9. 캐릭터 디자인 바꾸기

캐릭터 외형은 **`src/components/PetAvatar.jsx` 한 파일**에만 들어 있습니다.
나머지 코드는 외형을 모릅니다 — 다음 3개 props만 넘깁니다:

```jsx
<PetAvatar stage={...} macro={...} mood={...} />
```
- `stage` : 알/아기/어린이/청소년/어른
- `macro` : 균형/단백질/탄수/지방 (식습관 색)
- `mood`  : idle / talking / walking / sleeping

| 바꾸려는 것 | 어디 | 난이도 |
|---|---|---|
| **색상 팔레트** | `styles.js`의 `MACRO_COLOR` | ⭐ |
| **SVG 디테일** (눈/뿔/왕관 등) | `PetAvatar.jsx` 안 도형 | ⭐⭐ |
| **완전히 새 캐릭터** (팀 아트로 교체) | `PetAvatar.jsx`를 통째로 교체, props 시그니처만 유지 | ⭐⭐ |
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

`dataSource.js` 의 소스 선택 우선순위는 **OCI ADB(검수 승인 데이터) > 요기요 커머스 API > mock**
입니다. 데모에선 env 가 전부 비어 있어 mock 으로 동작하고, 어떤 원격 소스든 실패하면
호출 단위로 mock 폴백합니다(데모 무중단). OCI ADB 경로는 12장 참고.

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

## 11. AI 두뇌 교체 (규칙 / Gemini / OCI)

펫의 두뇌는 **같은 인터페이스를 따르는 provider** 를 갈아끼우는 구조입니다. 앱은 누가
답하는지 모르고 이것만 호출합니다:

```js
const ai = getAIProvider();               // config/URL/모달 선택에 따라 provider 반환
const res = await ai.respond({ text, stats, foods, context, allergies });
// res = { intent, emotion, reply, pool?, rerankReason? }
```

### 현재 provider 4종 (`src/ai/`)

| id | 파일 | 설명 | 연결 조건 |
|---|---|---|---|
| `rule` | `ruleProvider.js` | 규칙 기반 라이트 분류기 — **항상 동작하는 최종 폴백처** | 없음(LLM 불필요) |
| `gemini` | `geminiProvider.js` | Gemini 재정렬 + 공감 대사 (기본 두뇌) | `VITE_GEMINI_PROXY`(또는 키) |
| `oci` | `ociProvider.js` | OCI GenAI · **Gemini** 경로 | `VITE_OCI_GENAI_PROXY` + 서버 env |
| `oci-cohere` | `ociProvider.js` | OCI GenAI · **Cohere** 경로 | `VITE_OCI_GENAI_PROXY` + 서버 env |

### 핵심 안전 원칙 — "판정은 코드, 표현은 모델"

어떤 두뇌를 써도 **안전·후보 확정은 결정론 엔진(`ruleProvider`)** 이 합니다. LLM 은 그 위에서
재정렬·표현만 하고, 그 결과도 `applyRerank` **순열 게이트**를 통과합니다(모델이 없는 메뉴를
지어내거나 후보를 누락시켜도 안전셋 불변). 알레르기 필터는 LLM 결과와 무관하게 항상 적용됩니다.

### 두뇌 전환 방법 (3가지)
1. **기본값** — `config.js` 의 `AI_PROVIDER` 상수.
2. **런타임(발표 시연)** — 화면의 **AI 선택 모달** 또는 URL `?ai=oci-cohere`. 전환 후 새로고침.
3. 어느 경우든 **키·프록시가 없거나 호출 실패 시 규칙 엔진으로 자동 폴백** → 데모 무중단.
   화면의 상태 배지가 `연결됨 / 모의 / 규칙 폴백` 을 실시간으로 정직하게 표시합니다.

> OCI 두 경로의 실제 활성화(자격증명 연결)는 12장을 참고하세요.

---

## 12. OCI 통합 (이원 모델 + ADB/Vector/Functions)

요기요 X 오라클 해커톤을 위해, **기본 두뇌는 Gemini 로 유지하면서 OCI 를 대체 두뇌·데이터
검수·보안 프록시 계층으로 차용**했습니다. 계정 자격증명을 연결하면 활성화되고, 미연결
상태에선 전부 규칙 엔진·mock 으로 폴백하므로 데모가 끊기지 않습니다.

### 12-1. OCI Generative AI — 이원 모델(Gemini · Cohere)

- 클라이언트(`ociProvider`)는 **variant 별칭(`gemini`/`cohere`)만** 서명 프록시(`api/oci-genai.js`)에
  보냅니다. 실제 모델 ID·요청 포맷은 **서버 env 가 단독 결정**합니다(시크릿·정책 서버 고정).
- 서버 env: `OCI_GENAI_MODEL_ID_GEMINI`(GENERIC) / `OCI_GENAI_MODEL_ID_COHERE`(COHERE). 한쪽만
  설정하면 그 경로만 켜지고 다른 쪽은 규칙 폴백합니다(부분 실패 격리).
- OCI 는 요청 서명 인증이라 브라우저 직접 호출이 불가 → 서명은 서버리스 프록시가 담당합니다.

### 12-2. Autonomous DB + APEX — 검수 콘솔

- ADB/APEX 는 "버릴 수 있는 **검수 콘솔**"입니다 — 비즈니스 로직은 반입하지 않고, 메뉴/영양/
  태그를 **사람이 승인/반려**하는 데만 씁니다. 스키마는 `docs/oci/ddl.sql`, 화면 명세는
  `docs/oci/apex-console.md`.
- 승인된 데이터는 `api/foodpet-data.js`(ORDS OAuth2 프록시) → `src/data/ociDbSource.js` 어댑터로
  읽습니다. `VITE_FOODPET_DATA_PROXY` 를 설정하면 `dataSource` 가 이 경로를 1순위로 씁니다.

### 12-3. AI Vector Search — 확장 골격

- `api/vector-search.js` 는 "기분+상황+회피 조건" 의미 검색의 **확장 설계 자리**입니다(현 규모엔
  과투자라 임베딩/검색 호출은 TODO 골격). 검색 결과는 **보조 신호**로만 쓰고, 안전·알레르기
  필터는 결과 수신 후 반드시 재적용합니다.

### 12-4. Functions + API Gateway + Vault — 네이티브 보안 프록시 이전 경로

- `functions/oci-genai-proxy/` 는 Vercel 프록시를 **OCI 네이티브로 이전**하는 skeleton 입니다
  (서명 로직은 `api/_oci-core.js` 공통 모듈 공유). Vault·Gateway 설계는
  `docs/oci/functions-gateway-vault.md`. 발표에선 "브라우저에 secret 을 노출하지 않는다"가 핵심.

### 12-5. 연결 방법 (요약)

시크릿은 **절대 코드에 두지 마세요** — `.env.local`(비추적) 또는 Vercel 환경변수에만.
(커밋 시 `scripts/check-secrets.mjs` pre-commit 훅이 실키 패턴을 차단합니다.)

```bash
# foodpet/.env.local  (또는 Vercel 환경변수, 전부 서버 전용 — VITE_ 접두사 금지)
OCI_REGION=ap-osaka-1
OCI_TENANCY_OCID=…   OCI_USER_OCID=…   OCI_KEY_FINGERPRINT=…   OCI_PRIVATE_KEY=…(PEM 전체)
OCI_COMPARTMENT_OCID=…
OCI_GENAI_MODEL_ID_GEMINI=google.gemini-2.5-flash
OCI_GENAI_MODEL_ID_COHERE=cohere.command-a-03-2025
# 클라가 보는 경로값만 VITE_ (공개 가능):
VITE_OCI_GENAI_PROXY=/api/oci-genai
```

> 전체 절차(키 로테이션·compartment·IAM·리전·런타임 게이트)는 협의 공간의
> `2026-07-08_FoodPet_OCI_콘솔작업_체크리스트` 문서를 따르세요.

---

## 13. 테스트 · 빌드 · 검증

### 유닛 테스트 (`npm test`)
순수 함수·어댑터·프록시를 `node --test` 로 검증. 현재 **127개**:
- **petEngine / rouletteEngine / rouletteWheel / foodFeatures / emotionPrior** — 영양·성장·의도
  분류·컨텍스트 가중·룰렛 당첨·알레르기 가드레일 등 엔진 순수 로직
- **geminiProvider / ociProvider** — 재정렬 순열 게이트, 이원 variant 등록, 프록시 미연결 시 폴백
- **oci-genai / foodpet-data / _http-guard** — variant→모델 매핑, ORDS 토큰 캐시·스키마 검증,
  origin allowlist·오류 마스킹
- **dataSource / ociDbSource / shopCatalog** — env 부재 시 mock 불변(회귀), row→앱 스키마 매핑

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

## 14. 자주 묻는 질문 / 트러블슈팅

**Q. `npm install` 에서 멈춰요.**
A. Node 버전을 확인하세요(`node -v` → 18 이상). 회사/학교 방화벽일 수도 있어요. 그래도 안 되면 화면 그대로 알려주세요.

**Q. AI 선택에서 OCI 를 골랐는데 "규칙 엔진으로 응답 중" 이라고 떠요.**
A. 정상입니다. OCI 자격증명(서버 env)이 연결되기 전에는 프록시가 501 을 돌려주고 규칙 엔진으로 폴백해요. 연결 절차는 12장·콘솔 작업 체크리스트를 참고하세요. 배지가 폴백을 정직하게 표시하는 것이 의도된 동작입니다.

**Q. 커밋하려는데 "시크릿 의심 패턴 감지 — 커밋 차단" 이 떠요.**
A. `scripts/check-secrets.mjs` pre-commit 훅이 실제 키/OCID/PEM/월렛 파일을 막은 것입니다. 실값은 `.env.local`(비추적)에만 두세요. 오탐이 확실하면 `git commit --no-verify`(비권장).

**Q. 음성 인식 버튼이 안 나와요.**
A. 브라우저가 Web Speech API 를 지원해야 해요(Chrome 권장). 미지원 시엔 자동으로 사라지고, 텍스트 입력칸/칩으로 같은 시연이 됩니다.

**Q. 위치 권한 팝업이 떠요.**
A. 날씨 자동 인지(Open‑Meteo)를 위한 것이에요. **허용**하면 내 지역 날씨, **거부**해도 서울 기준으로 동작합니다.

**Q. 알레르기를 다 체크하니 펫이 추천을 못 해요.**
A. 안전 가드레일이 모든 메뉴를 걸러낸 상태입니다. 헬스케어에서 일부를 해제하세요. (펫도 그렇게 안내합니다.)

**Q. 펫 대시보드에 펫이 안 보여요.**
A. 알려진 버그는 고쳐졌어요. 그래도 보이지 않으면 브라우저 새로고침. 그래도 안 되면 콘솔 에러를 알려주세요.

**Q. "다시 돌리기" 누르니 룰렛이 중간에 멈춰요.**
A. 알려진 버그는 고쳐졌어요(rAF/state 타이밍 충돌). 최신 코드로 `git pull` 받으세요.

**Q. 최신 코드로 받으려면?**
A. `house` 폴더에서 `git pull`. 새 패키지가 추가됐다면 `cd foodpet && npm install`.

---

문의·제안은 PR 또는 이슈로. 즐겁게 키워주세요 🐣
