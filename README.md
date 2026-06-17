# 마이 푸드펫 (FoodPet)

> 요기요 X 오라클 2026 해커톤 출품작 — **"내가 주문한 음식으로 키우는 다마고치 푸드펫."**
> 주문 데이터(영양 정보)가 캐릭터의 성장 연료가 되고, 캐릭터는 사용자의 감정을 공감하며
> 다음 끼니를 추천·룰렛으로 골라줍니다. (게이미피케이션 + AI 라이프케어 + 대화형 UX)

단일 파일 프로토타입(`PetSystem.tsx`)을 팀 계획대로 **4개 레이어**로 분리하고,
영양 항목을 확장(#2)한 실행 가능한 Vite + React 프로젝트입니다.

## 실행

```bash
cd foodpet
npm install
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드
npm test         # 엔진 순수 로직 유닛 테스트 (node --test)
```

> Node 18+ 필요. 음성 인식은 Web Speech API(`ko-KR`) 지원 브라우저(Chrome 등)에서 동작하며,
> 미지원 시 하단 텍스트 입력/칩으로 동일하게 시연할 수 있습니다.

## 구조 (4개 레이어)

```
src/
├─ config.js                # ★ 중앙 기능 스위치 (FEATURES on/off + AI_PROVIDER 선택)
├─ ai/                      # AI "두뇌" — 같은 인터페이스로 갈아끼우는 어댑터
│  ├─ index.js              #    getAIProvider(): config 보고 provider 반환
│  ├─ ruleProvider.js       #    기본: 규칙 기반 (LLM 없이 동작)
│  └─ localModelProvider.js #    추후: 로컬 소형 모델(Ollama) 연동 자리 (+ 폴백)
├─ engine/                  # 1) ENGINE — 순수 로직 (테스트 가능)
│  ├─ petEngine.js          #    영양 누적 → XP/레벨 → 진화 단계, 식습관 판정
│  ├─ rouletteEngine.js     #    의도 분류 + 감정/부족영양 기반 추천 풀
│  ├─ rouletteWheel.js      #    캔버스 회전판 그리기 + 당첨 계산(순수) — health-app 룰렛 추출
│  └─ *.test.js             #    유닛 테스트 (petEngine / rouletteWheel)
├─ data/                    # 데이터 레이어 (#3 실데이터 연동 준비)
│  ├─ foods.js              #    음식 DB + 주문 mock (INTEGRATION: Supabase)
│  └─ dataSource.js         #    어댑터: mock 기본 / 환경변수 있으면 Supabase
├─ components/
│  ├─ PetAvatar.jsx         # 2) AVATAR — 외형 (팀 아트로 교체할 자리)
│  ├─ PetCharacter.jsx      # 3) PET — 로밍/탭/드래그/음성 트리거 (물리적 행동)
│  ├─ PetSpace.jsx          # 4) SPACE — 전용 공간 + 영양 대시보드 + 대화 로직(조율자)
│  ├─ RouletteModal.jsx     #    추천 룰렛 모달
│  ├─ ui.jsx                #    작은 UI 조각 (MacroBar/Stat/MicIcon)
│  └─ styles.js             #    스타일·키프레임·색상 매핑
├─ App.jsx
└─ main.jsx
```

## 기능을 넣고 빼기 (모듈 토글)

모든 기능은 **`src/config.js` 한 곳**에서 켜고 끕니다. 값을 `false` 로 바꾸면
해당 기능이 화면/동작에서 깔끔히 사라집니다 (다른 코드 수정 불필요).

```js
// src/config.js
export const FEATURES = {
  voice: true,        // 음성 인식(말하기 버튼)
  roaming: true,      // 캐릭터 자유 로밍
  roulette: true,     // 추천 룰렛
  dashboard: true,    // 영양 대시보드
  healthFlags: true,  // 확장 영양 플래그(나트륨/당류/식이섬유)
  growthFx: true,     // 레벨업/진화 연출
};

export const AI_PROVIDER = "rule"; // 'rule'(기본) | 'local'(로컬 모델, 추후)
```

**AI 두뇌 교체**: 앱은 `getAIProvider().respond({ text, stats, foods })` 만 호출합니다.
로컬 모델이 준비되면 `localModelProvider.js` 의 fetch 블록을 채우고 `AI_PROVIDER` 를
`"local"` 로 바꾸면 끝 — 화면/대화 흐름 코드는 그대로입니다. (실패 시 규칙 기반으로 자동 폴백)

## 주요 기능

- **펫 전용 공간 + 영양 분석**: 주문 영양 누적 → 매크로 비율·균형도·부족 영양소
- **성장·진화**: 누적 XP로 레벨업, 알→아기→어린이→청소년→어른 5단계, 식습관이 색에 반영
- **자유 로밍 + 인터랙션**: 화면을 돌아다니고, 탭하면 말풍선, 길게 눌러 위치 이동
- **요기요 화면 오버레이**: 더미 요기요 화면 위를 펫이 떠다니고, 드래그해 집(대시보드)으로 돌려보내기
- **회전판 룰렛**: 캔버스 + 물리 감속 룰렛으로 추천 음식 중 한 끼 추첨 (health-app 추출)
- **음성 분기**: 음성/텍스트 입력 → 공감 / 룰렛 / 메뉴 추천
- **자동 컨텍스트(시간·날씨)**: 사용자는 *기분만* 입력, 시간·날씨는 펫이 자동 파악(Open‑Meteo)해 추천에 반영
- **알레르기 안전 가드레일**: 헬스케어에서 알레르기 선택 → 위험 음식을 추천·룰렛·랜덤주문에서 자동 제외 + 펫이 안내
- **컨텍스트 가중 랜덤 추천**: 음식마다 `meals`(아침/점심/저녁/야식) + `weather`(hot/cold/rain/any) 태그.
  추천 시 `(기분 + 날씨 + 끼니대 + 영양 + 가드레일)` 점수로 가중치를 만들고 **가중 랜덤 샘플링**으로 6개를 뽑아,
  매번 다른(그러나 상황에 어울리는) 메뉴가 룰렛에 올라옴. 카탈로그(`data/foods.js`)는 추후 **지역 식당 메뉴**로 교체할 자리.

## 이번 빌드에서 반영한 결정사항

- **#1 외형 스펙**: 구현 빌드의 **"알→어른 5단계 + 매크로 색"** 방향 채택.
  외형은 `PetAvatar.jsx` 한 곳에 격리해, 팀 아트로 교체 시 같은 props 시그니처만 맞추면 됨.
- **#2 영양 항목 확장**: 탄·단·지 + **나트륨·당류·식이섬유**까지 추적.
  한 끼 평균을 임계치와 비교해 "나트륨 과다 / 당류 과다 / 식이섬유 부족" 플래그를 대시보드에 표시하고,
  추천 풀이 과다 영양소는 후순위·식이섬유는 가산하도록 정교화.
- **#3 실데이터 연동**: 앱은 `dataSource` 인터페이스(`getFoods`/`getOrders`)만 사용.
  `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` 환경변수가 있으면 Supabase 어댑터로 전환되도록 자리 마련.
  **키/시크릿은 코드에 두지 않고 `.env`(=`.gitignore`)로만 주입** (`.env.example` 참고).

## AI 방향 (단계적)

① 강한 베이스 모델 + 시스템 프롬프트 → ② 음식 DB/RAG 연결 → ③ 필요 시 LoRA로 톤 고정.
음식 사실 정보(메뉴·영양·가격)는 가중치에 굽지 않고 DB/RAG로 분리.
현재 `rouletteEngine.js`의 규칙 기반 분류기가 ①의 자리이며, 입력/출력 형태를 단순히 유지해 교체가 쉽도록 했습니다.
