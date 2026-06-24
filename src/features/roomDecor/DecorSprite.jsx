import React from "react";

/* ============================================================================
   DecorSprite — 데코의 "보이는 모습" 단일 소스 (디자인 교체 지점)
   ----------------------------------------------------------------------------
   데코의 시각 표현은 오직 여기서만 결정한다. 룸(RoomDecorLayer)·상점(DecorShopButton)
   양쪽이 이 컴포넌트로 그린다 → 디자인을 바꾸려면 이 파일만 교체하면 된다.
   (데이터=decorCatalog, 드래그=RoomDecorLayer, 포인트=useRoomDecor 은 그대로 둔다.)

   지금: 이모지(item.emoji).
   교체 예시(나중에):
     const ART = { sofa: "/decor/sofa.png", tv: "/decor/tv.png", ... };
     if (ART[item.key]) return <img src={ART[item.key]} width={size} height={size} alt={item.label} />;
   또는 key→<SvgComponent/> 매핑으로 바꿔도 호출부 변경 불필요.
============================================================================ */
export default function DecorSprite({ item, size = 32 }) {
  return (
    <span style={{ fontSize: size, lineHeight: 1, display: "inline-block" }} role="img" aria-label={item.label}>
      {item.emoji}
    </span>
  );
}
