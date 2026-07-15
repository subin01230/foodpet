# features 모듈

`src/features/` 아래 기능은 앱 코어와 느슨하게 연결된 독립 모듈입니다.

- 기능 간 상호 import 금지 — 각 모듈은 하위 계층(config/engine/data/assets)만 참조합니다.
- 플래그가 있는 기능은 모듈이 `config.js`의 `FEATURES` 플래그를 스스로 보고 렌더/스킵합니다(코어엔 마운트 1줄뿐).
- 완전 제거 = 마운트 1줄 되돌리기 + 폴더 삭제 + config 플래그 삭제.

## 현재 기능 (폴더 16개)

| flag | 폴더 | 역할 |
|---|---|---|
| — (상시) | `achievements/` | 칭호 선택 (첫 만남 등) |
| `badges` | `badges/` | 주문/성장 기반 뱃지 |
| `capture` | `capture/` | 펫홈 화면 캡처 → 공유 (html2canvas 지연 로드) |
| `rewards` | `coupons/` | 레벨 달성 시 비현금 컬렉션 보상 지갑 (폴더명은 import 호환 위해 유지) |
| `dailyCheckIn` | `dailyCheckIn/` | 하루 1회 기본 먹이 수령 → 사용 시 소량 성장 XP |
| — (상시)* | `deliveryChat/` | 배달 대기 카드 + 옵트인 대화 세션 (*펫 선발화는 `proactiveTalk` 플래그) |
| `mealGreeting` | `mealGreeting/` | 끼니 시간대 진입 인사 (기본 OFF) |
| `moodInput` | `moodInput/` | 감정 1탭 입력(6감정) → 추천 감정 축 |
| — (상시) | `petDesigns/` | 펫 디자인 선택 (기본 4종 + 구독 2종) |
| — (상시) | `postDeliveryFeedback/` | 배달 완료 후 만족도 피드백 → XP·개인화 신호 (deliveryChat 카드 내부에 마운트) |
| — (상시) | `privacy/` | 감정 개인화 동의/철회 패널 (동의 v1.0 · 90일 보존) |
| `proactiveTalk` | `proactiveTalk/` | 배달 중 펫 선발화 (옵트인 세션에서만, 최대 2회) |
| — (상시) | `recommendationCards/` | 추천 결과 카드 최대 3매 (알레르기·이유 문구 검증) |
| `roomDecor` | `roomDecor/` | 펫홈 방 배경 선택 |
| `roomScene` | `roomScene/` | 시간대·날씨 라이브 룸 장면 |
| `userProfile` | `userProfile/` | 건강 기준 입력(나이·성별·키) → 표준체중/BMR/권장칼로리 |

> `costumes` 플래그는 config에 선언만 있는 스캐폴드 예정 상태입니다(폴더 없음).

## 방꾸미기 범위

방꾸미기는 현재 방 배경을 고르는 기능만 제공합니다.

- 소품 상점, 소품 구매, 소품 배치 기능은 제거되었습니다.
- 방 배경은 `roomDecor/roomThemes.js`에서 관리합니다.
- 선택한 배경은 `useRoomDecor`가 localStorage에 저장합니다.
