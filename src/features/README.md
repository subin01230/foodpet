# features/ — 끼웠다 뺐다 하는 제품 기능 모듈 (Track P)

각 기능은 **자기 폴더 안에서 자급자족**한다. 코어(App/PetSpace/usePetBrain)는 기능당 **마운트 1줄**만 갖는다.

## 격리 계약 (의존성 규칙)
1. **플래그를 스스로 검사한다.** 각 모듈은 `FEATURES.<flag>`를 직접 보고, 꺼져 있으면 `null`(또는 baseline)을 렌더. → 코어에 `FEATURES.x && ...` 분기를 두지 않아도 됨.
2. **스타일을 스스로 소유한다.** 컴포넌트가 자기 CSS를 `<style>` 블록(클래스 접두사 `xx-`)으로 들고 다닌다. `styles.js`(공유)를 건드리지 않는다.
3. **입력은 props로 받은 읽기 전용 상태뿐.** `context`(시간·날씨)·`stats`(성장) 등 *이미 있는* 값만 소비. 새 전역 상태·새 API·백엔드 의존 금지(불가피하면 모듈 안에서 lazy import).
4. **마운트는 1곳.** 코어 컴포넌트에 `<Feature .../>` 한 줄. baseline 보존이 필요하면 fallback을 prop으로 받는다.

## 추가/제거 방법
- **켜기/끄기**: `config.js`의 `FEATURES.<flag>`를 `true`/`false`.
- **완전 제거**: ① 코어의 마운트 1줄 삭제(있으면 baseline로 되돌림) ② 이 폴더 삭제 ③ `config.js` 플래그 줄 삭제. **다른 파일 영향 0.**
- **새 기능 추가**: `features/<name>/` 생성 → 위 계약 따르는 컴포넌트 작성 → `config.js`에 플래그 추가 → 코어에 마운트 1줄.

## 현재 모듈
| flag | 폴더 | 상태 | 코어에서 읽는 값(읽기 전용) | 마운트 위치 |
|---|---|---|---|---|
| `roomScene` | `roomScene/` | ✅ 구현 | `pet.context`(시간·날씨) | `PetSpace` 무대(`S.space`) 1줄 |
| `badges` | `badges/` | ✅ 구현 | `stats` | `PetSpace` 대시보드 패널 1줄 |
| `roomDecor` | `roomDecor/` | ✅ 구현 | `stats.orderCount` | `PetSpace` 훅 + 마운트 2줄(레이어·버튼) |
| `proactiveTalk` | `proactiveTalk/` | ✅ 구현 | `pet`(context·bubble 등) | `App` 1줄(두 화면 공통) |
| `mealGreeting` | `mealGreeting/` | ✅ 구현 | `pet`(setBubble) | `App` 1줄(진입 시 1회) |
| `decoInteract` | `decoInteract/` | ✅ 구현 | `pet` + `decor`(useRoomDecor) | `PetSpace` 훅 + `PetCharacter onSettle` |
| `capture` | `capture/` | ✅ 구현 | `S.space` ref(=targetRef) | `PetSpace` devBar 1줄 + 무대 ref |
| `rewards` | `rewards/` | 🔜 스캐폴드 | — | (예정) 레벨업 이벤트 |
| `costumes` | `costumes/` | 🔜 스캐폴드 | — | (예정) PetCharacter 외형 |

## 의존성 맵 (2026-06-23 감사)
대부분 *config 플래그 + 코어 상태 읽기*만 하는 독립 모듈이다. **주의할 결합은 2가지뿐.**

```
config.js (flag) ◄── 모든 feature            (자명·무해)

roomScene ─┐
badges ────┤  코어 상태를 props로 "읽기만" → feature 간 결합 없음
roomDecor ─┘

decoInteract ──(import decorCatalog + decor 상태)──► roomDecor    ★ 유일한 feature↔feature 의존
proactiveTalk ─┐
mealGreeting ──┤
decoInteract ──┴──(말풍선 정리 위임)──► usePetBrain 중앙 자동정리   ★ 공유 코어 동작 의존

capture ──(지연 동적 import)──► html2canvas (npm)   ★ 유일한 외부 npm 의존(클릭 시에만 로드)
```

### ★ 결합 1 — `decoInteract → roomDecor`
`useDecoInteraction.js` 가 `../roomDecor/decorCatalog.js` 를 import 하고 `useRoomDecor` 의 `decor` 상태를 받는다(데코가 있어야 상호작용하므로 당연).
- `roomDecor` flag 만 off → import 는 살아있고 `decor.owned` 가 비어 `decoInteract` 가 자연 no-op (안전).
- `roomDecor` **폴더 삭제** 시 → `decoInteract` 도 함께 제거해야 함(아니면 import 깨짐). **역방향(decoInteract만 삭제)은 안전.**

### ★ 결합 2 — `proactiveTalk`·`mealGreeting`·`decoInteract` → 코어 말풍선 자동정리
이 기능들은 말풍선을 스스로 지우지 않고 `usePetBrain` 의 **중앙 자동정리(5초)** 에 위임한다. 그 코어 로직을 제거하면 해당 말풍선이 안 사라진다.
> 참고: `mealGreeting`(진입 인사)이 가려지지 않도록 `usePetBrain` 은 **앱 진입 시 초기 데이터 로드에 따른 성장 말풍선("진화했어")을 1회 억제**한다(진짜 성장만 축하). 코어 동작.

### ★ 결합 3 — `capture` → `html2canvas` (외부 npm)
유일하게 외부 패키지를 쓰는 기능. 단 **지연 동적 import**(`await import("html2canvas")`)라 클릭 시에만 로드되고 별도 청크로 코드 스플릿됨 → 메인 번들 영향 0. 캡쳐 대상은 PetSpace 가 넘기는 `S.space` ref(targetRef) — 그 영역(펫 전용 무대)만 찍혀 대시보드 UI 는 자동 제외.

### 코어에 추가된 접점 (역방향 결합 없음)
- `PetCharacter.onSettle`: **제네릭 콜백**. PetCharacter 는 어떤 feature 도 import 하지 않음 → 캐릭터는 기능 비종속 유지. 배선은 `PetSpace` 가 함.
- `usePetBrain` 중앙 말풍선 정리: 특정 feature 아닌 **공통 동작**.

### 제거 안전성
| 기능 | 독립 제거 |
|---|---|
| roomScene · badges · roomDecor · proactiveTalk · mealGreeting | ✅ 폴더+마운트 줄 삭제로 깔끔 |
| capture | ✅ 폴더+마운트 줄 삭제 (+ 다른 기능 미사용 시 `npm rm html2canvas`) |
| decoInteract | ⚠ `roomDecor` 의존 — 단독 삭제는 가능, `roomDecor` 삭제 시 동반 제거 필요 |
