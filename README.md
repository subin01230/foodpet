# 마이 푸드펫 (FoodPet)

> 요기요 X 오라클 2026 해커톤 출품작 — **"내가 주문한 음식으로 키우는 다마고치 푸드펫."**
> 주문 데이터(영양)가 캐릭터의 성장 연료가 되고, 펫은 사용자의 감정을 공감하며
> 다음 끼니를 추천·룰렛으로 골라줍니다. (게이미피케이션 + AI 라이프케어 + 대화형 UX)

## 빠른 시작 (3분)

요구사항: **Node.js 18+**

```bash
cd foodpet
npm install
npm run dev      # → http://localhost:5173
```

| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 (코드 저장 시 자동 갱신) |
| `npm run build` | 배포용 빌드 |
| `npm test` | 엔진 유닛 테스트 (21개, `node --test`) |

## 📖 자세한 설명서

처음 받은 분, 그리고 코드를 고치려는 분 모두를 위한 친절한 통합 매뉴얼이 있습니다:

### 👉 **[`docs/MANUAL.md`](./docs/MANUAL.md)**

매뉴얼 목차:
1. 한 줄 소개
2. 시작하기 (3분)
3. 화면 둘러보기
4. 펫과 어떻게 대화하나요?
5. 헬스케어 (알레르기 안전 가드레일)
6. 추천·룰렛이 매번 다른 이유 (컨텍스트 가중 랜덤)
7. 코드 구조 한눈에 (4-레이어)
8. 기능 켜고 끄기 (`config.js`)
9. 캐릭터 디자인 바꾸기
10. 데이터 교체 — 지역 식당 메뉴 연결
11. AI 두뇌 교체 (규칙 → 로컬 모델)
12. 테스트 · 빌드 · 검증
13. 자주 묻는 질문 / 트러블슈팅

## 한눈에 (요약)

```
src/
├─ config.js           # 기능 토글 + AI provider 선택 (★ 모든 켜고끄기는 여기서)
├─ ai/                 # AI 두뇌 어댑터 (rule / local 교체)
├─ engine/             # 순수 로직 (영양·성장·진화·추천·룰렛 — 테스트 가능)
├─ data/               # 음식 카탈로그 (지역 식당으로 교체할 자리)
├─ hooks/              # usePetBrain · useAutoContext(시간·날씨 자동)
└─ components/         # PetAvatar / PetCharacter / PetSpace / YogiyoDemo / RouletteModal …
```

핵심 원칙: **외형은 외형끼리, 로직은 로직끼리, 데이터는 데이터끼리.**
캐릭터 디자인 바꾸려면 `PetAvatar.jsx`만, 추천 규칙은 `engine/`만, 음식은 `data/`만.

자세한 내용은 [`docs/MANUAL.md`](./docs/MANUAL.md) 참고.
