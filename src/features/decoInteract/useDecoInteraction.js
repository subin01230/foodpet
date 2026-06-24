import { useCallback, useRef } from "react";
import { FEATURES } from "../../config.js";
import { DECOR_CATALOG } from "../roomDecor/decorCatalog.js";
import { interactionFor, nearestDecoKey } from "./decoInteractions.js";

/* ============================================================================
   useDecoInteraction (Track P / 데코 상호작용) — 펫이 데코 곁에 멈추면 반응
   ----------------------------------------------------------------------------
   입력: { pet, decor(useRoomDecor) }. 반환: onPetSettle({x,y}) 콜백
     → PetCharacter 가 로밍 도착마다 호출. 근처 데코가 있으면 하드코딩 멘트.
   배치 좌표는 decor.positions(사용자 이동) 우선, 없으면 카탈로그 기본 pos.
   쿨다운 9초 + 바쁠 때(대화/룰렛/음성) 방해 안 함. FEATURES.decoInteract=false → no-op.
============================================================================ */
export function useDecoInteraction({ pet, decor }) {
  const lastRef = useRef(0);

  const onPetSettle = useCallback(
    (pos) => {
      if (!FEATURES.decoInteract) return;
      if (!pet || !decor || !decor.owned || !decor.owned.length) return;
      if (pet.bubble || pet.roulettePool || pet.listening) return; // 바쁘면 패스
      const now = Date.now();
      if (now - lastRef.current < 9000) return; // 쿨다운

      const placed = DECOR_CATALOG.filter((d) => decor.owned.includes(d.key)).map((d) => {
        const p = (decor.positions && decor.positions[d.key]) || d.pos;
        return { key: d.key, x: p.x, y: p.y };
      });
      const key = nearestDecoKey(pos, placed, 14);
      const lines = key && interactionFor(key);
      if (!lines) return;

      lastRef.current = now;
      pet.setBubble({ text: lines[Math.floor(Math.random() * lines.length)] }); // 자동 사라짐은 usePetBrain 중앙 처리
    },
    [pet, decor]
  );

  return { onPetSettle };
}
