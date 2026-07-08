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
| `npm test` | 엔진·어댑터·프록시 유닛 테스트 (127개, `node --test`) |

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
7. 코드 구조 한눈에
8. 기능 켜고 끄기 (`config.js`)
9. 캐릭터 디자인 바꾸기
10. 데이터 교체 — 지역 식당 메뉴 연결
11. AI 두뇌 교체 (규칙 / Gemini / OCI)
12. OCI 통합 (이원 모델 + ADB/Vector/Functions)
13. 테스트 · 빌드 · 검증
14. 자주 묻는 질문 / 트러블슈팅

## 한눈에 (요약)

```
foodpet/
├─ src/
│  ├─ config.js        # 기능 토글 + AI provider 선택 (★ 모든 켜고끄기는 여기서)
│  ├─ ai/              # AI 두뇌 어댑터 (rule / gemini / oci / oci-cohere — 같은 인터페이스로 교체)
│  ├─ engine/          # 순수 로직 (영양·성장·진화·추천·룰렛·감정prior — 테스트 가능)
│  ├─ data/            # 데이터 어댑터 (mock / OCI ADB / 요기요 커머스 API)
│  ├─ features/        # 독립 제품 기능 모듈 (뱃지·쿠폰·방꾸미기·감정입력 등 — config 로 on/off)
│  ├─ hooks/           # usePetBrain · useAutoContext(시간·날씨 자동)
│  └─ components/      # PetAvatar / PetCharacter / PetSpace / YogiyoScreen / RouletteModal …
├─ api/                # Vercel 서버리스 프록시 (gemini · nutrition · oci-genai · foodpet-data · vector-search)
├─ functions/          # OCI Functions 이전 경로 skeleton (oci-genai-proxy)
└─ docs/oci/           # OCI 통합 산출물 (ddl.sql · apex-console.md · functions-gateway-vault.md)
```

핵심 원칙: **외형은 외형끼리, 로직은 로직끼리, 데이터는 데이터끼리.**
캐릭터 디자인 바꾸려면 `PetAvatar.jsx`만, 추천 규칙은 `engine/`만, 음식은 `data/`만.
시크릿(API 키·OCI 자격증명)은 코드에 두지 않습니다 — `.env.local`(비추적) 또는 Vercel 환경변수에만.
(커밋 시 `scripts/check-secrets.mjs` pre-commit 훅이 실키 패턴을 자동 차단합니다.)

### 데이터 소스 (데모 vs 실서비스)

푸드펫은 **요기요 위에 얹히는 리텐션 레이어**입니다. 데이터는 소유자가 다른 두 종류로 나뉩니다:

| 데이터 | 소유자 | 데모(지금) | 실서비스 |
|---|---|---|---|
| 가게·메뉴·**주문 내역** | 요기요 | mock (가상 가맹점 + 북구 공공데이터 실가게) | 요기요 내부 API (읽기 전용) |
| 펫 상태(레벨·감정·뱃지 등) | 푸드펫 | localStorage | 소유 저장소(요기요 프로필 / OCI Autonomous DB) |

식당·주문 데이터는 요기요가 소유하므로 **별도 DB(Supabase 등)에 복제하지 않습니다** —
`dataSource.js` 어댑터가 우선순위 **OCI ADB(검수 데이터) > 요기요 커머스 API > mock** 으로
전환됩니다(env 미설정 시 mock, 어떤 원격 실패에도 mock 폴백 → 데모 무중단).
자세한 내용은 [`docs/MANUAL.md` §10~12](./docs/MANUAL.md) 참고.

### OCI 통합 (요기요 X 오라클)

기본 두뇌는 **Gemini** 로 유지하면서, OCI 를 대체 두뇌·검수·보안 프록시 계층으로 차용합니다.
계정 자격증명을 연결하면 아래가 활성화됩니다(미연결 시 전부 규칙 엔진·mock 으로 폴백):

- **OCI Generative AI (이원 모델)** — AI 선택에서 `OCI GenAI·Gemini` / `OCI GenAI·Cohere` 를 각각 호출. 클라이언트는 별칭만 보내고 실 모델 ID 는 서버 env 가 결정.
- **Autonomous DB + APEX** — 메뉴/영양/태그를 사람이 승인하는 "검수 콘솔"(`docs/oci/ddl.sql`, `apex-console.md`).
- **AI Vector Search** — 의미 검색 확장 골격(`api/vector-search.js`, 보조 신호 전용).
- **Functions + API Gateway + Vault** — 브라우저에 secret 을 노출하지 않는 OCI 네이티브 보안 프록시 이전 경로(`functions/`, `docs/oci/functions-gateway-vault.md`).
