import React from "react";

export default function RecommendationCard({ card, onOpen }) {
  return <article style={C.card}>
    <div style={C.visual}>{card.imageUrl ? <img src={card.imageUrl} alt={`${card.menuName} 메뉴 이미지`} style={C.image} /> : <span role="img" aria-label={`${card.menuName} 이미지 없음`}>{card.imageFallback}</span>}</div>
    <div style={C.body}><strong style={C.name}>{card.menuName}</strong><span style={C.shop}>{card.shopName}</span><span style={C.price}>{card.price == null ? "가격 정보 없음" : `${card.price.toLocaleString("ko-KR")}원`}</span><p style={C.reason}>{card.reason}</p><div style={C.tags}>{card.reasonTags.map((tag) => <span key={tag}>{tag}</span>)}</div><button style={C.button} onClick={() => onOpen(card)} aria-label={`${card.shopName} ${card.menuName} 메뉴 보기`}>메뉴 보기</button></div>
  </article>;
}
const C = { card: { display: "flex", gap: 11, padding: 12, border: "1px solid #e5e7eb", borderRadius: 14, background: "#fff" }, visual: { width: 72, minWidth: 72, height: 72, borderRadius: 12, background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, overflow: "hidden" }, image: { width: "100%", height: "100%", objectFit: "cover" }, body: { minWidth: 0, flex: 1, display: "grid", gap: 3 }, name: { fontSize: 14, color: "#1e293b" }, shop: { fontSize: 11, color: "#64748b" }, price: { fontSize: 12, fontWeight: 800, color: "#334155" }, reason: { margin: "3px 0", fontSize: 11.5, lineHeight: 1.45, color: "#475569" }, tags: { display: "flex", flexWrap: "wrap", gap: 4, fontSize: 10, color: "#475569" }, button: { justifySelf: "start", minHeight: 36, marginTop: 4, padding: "0 14px", border: "none", borderRadius: 9, background: "#FA0050", color: "#fff", fontWeight: 800, cursor: "pointer" } };
