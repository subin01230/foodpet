# features 모듈

`src/features/` 아래 기능은 앱 코어와 느슨하게 연결된 독립 모듈입니다.

## 현재 기능

| flag | 폴더 | 역할 |
|---|---|---|
| `roomScene` | `roomScene/` | 시간대와 날씨에 맞는 기본 룸 장면 |
| `badges` | `badges/` | 주문/성장 기반 뱃지 |
| `roomDecor` | `roomDecor/` | 펫홈 방 배경 선택 |
| `proactiveTalk` | `proactiveTalk/` | 펫이 먼저 말을 거는 기능 |
| `mealGreeting` | `mealGreeting/` | 끼니 시간대 진입 인사 |
| `userProfile` | `userProfile/` | 건강 기준 입력 및 권장 수치 계산 |
| `capture` | `capture/` | 펫홈 화면 캡처 |
| `rewards` | `rewards/` | 레벨업 쿠폰 보상 |
| `costumes` | `costumes/` | 코스튬 예정 기능 |

## 방꾸미기 범위

방꾸미기는 현재 방 배경을 고르는 기능만 제공합니다.

- 소품 상점, 소품 구매, 소품 배치 기능은 제거되었습니다.
- 방 배경은 `roomDecor/roomThemes.js`에서 관리합니다.
- 선택한 배경은 `useRoomDecor`가 localStorage에 저장합니다.
