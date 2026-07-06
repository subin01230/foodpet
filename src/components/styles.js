export const MACRO_COLOR = {
  neutral: { body: "#FCE3D2", shade: "#F6CDB4", cheek: "#F9C9D6" },
  balanced: { body: "#6EE7B7", shade: "#34D399", cheek: "#F9A8D4" },
  protein: { body: "#FCA5A5", shade: "#F87171", cheek: "#FECACA" },
  carbs: { body: "#FCD34D", shade: "#FBBF24", cheek: "#FDE68A" },
  fat: { body: "#A5B4FC", shade: "#818CF8", cheek: "#C7D2FE" },
};

export const MACRO_KO = { neutral: "아직 형성 중", balanced: "균형형", protein: "단백질형", carbs: "탄수형", fat: "지방형" };
export const DEF_KO = { protein: "단백질", carbs: "탄수화물", fat: "지방", balanced: "없음" };

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export const KEYFRAMES = `
@keyframes petBreath { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-2px) scale(1.02)} }
@keyframes petWalk { 0%,100%{transform:translateY(0) rotate(-3deg)} 50%{transform:translateY(-3px) rotate(3deg)} }
@keyframes petTalk { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-1px)} }
@keyframes micPulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
@keyframes flashFade { 0%{opacity:0.8} 100%{opacity:0} }
`;

export const S = {
  root: { display: "flex", justifyContent: "center", padding: 16, background: "#0f172a", minHeight: "100vh", fontFamily: "Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', -apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif" },
  phone: { width: 390, margin: "0 auto", background: "#fff", borderRadius: 28, overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.4)", display: "flex", flexDirection: "column", WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 18px 12px" },
  brandRow: { display: "flex", alignItems: "center", gap: 8 },
  brandDot: { width: 10, height: 10, borderRadius: 5, background: "#FA0050" },
  brandName: { fontWeight: 800, fontSize: 17, color: "#1e293b", letterSpacing: 0 },
  levelChip: { fontSize: 12, fontWeight: 700, color: "#FA0050", background: "#FFF1F1", padding: "5px 11px", borderRadius: 20, border: "none", cursor: "pointer", fontFamily: "inherit" },

  space: { position: "relative", height: 300, margin: "0 14px", borderRadius: 20, background: "linear-gradient(180deg,#FCEFF0 0%,#FFF7ED 100%)", overflow: "hidden", touchAction: "none", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" },
  roomAccent: { position: "absolute", left: 20, top: 20, width: 72, height: 48, borderRadius: 14, opacity: 0.42, zIndex: 1, pointerEvents: "none" },
  floor: { position: "absolute", bottom: 0, left: 0, right: 0, height: 70, background: "linear-gradient(180deg,rgba(252,211,77,0),rgba(251,146,60,0.18))" },
  windowDeco: { position: "absolute", top: 24, right: 28, width: 60, height: 70, borderRadius: 10, background: "rgba(147,197,253,0.35)", border: "4px solid rgba(255,255,255,0.7)" },
  flash: { position: "absolute", inset: 0, animation: "flashFade 1.4s ease-out forwards", pointerEvents: "none", zIndex: 5 },

  pet: { position: "absolute", zIndex: 3, willChange: "left, top" },
  petOverlay: { position: "absolute", inset: 0, pointerEvents: "none", zIndex: 4, overflow: "hidden" },

  bubble: { position: "absolute", zIndex: 6, background: "#fff", borderRadius: 16, padding: "10px 12px", boxShadow: "0 8px 24px rgba(0,0,0,0.16)", width: 200, maxWidth: 230 },
  bubbleText: { fontSize: 13, lineHeight: 1.45, color: "#334155", whiteSpace: "pre-line", marginBottom: 0 },
  micRow: { display: "flex", justifyContent: "flex-end", marginTop: 6 },
  micMini: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, padding: 0, border: "none", borderRadius: "50%", color: "#fff", cursor: "pointer", boxShadow: "0 2px 6px rgba(0,0,0,0.2)" },
  bubbleTail: { position: "absolute", bottom: -7, left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "8px solid transparent", borderRight: "8px solid transparent", borderTop: "8px solid #fff" },
  bubbleTailUp: { position: "absolute", top: -7, left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "8px solid transparent", borderRight: "8px solid transparent", borderBottom: "8px solid #fff" },

  panel: { padding: "14px 18px 6px" },
  xpRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 12 },
  xpLabel: { fontSize: 11, color: "#94a3b8", whiteSpace: "nowrap" },
  xpBarOuter: { flex: 1, height: 10, borderRadius: 6, background: "#f1f5f9", overflow: "hidden" },
  xpBarInner: { height: "100%", background: "linear-gradient(90deg,#FA0050,#FF5A7E)", borderRadius: 6, transition: "width 0.6s" },
  xpNum: { fontSize: 11, color: "#64748b", fontWeight: 600, whiteSpace: "nowrap" },
  macroGrid: { display: "flex", gap: 10, marginBottom: 12 },
  statsRow: { display: "flex", gap: 6, padding: "10px 0", borderTop: "1px solid #f1f5f9", borderBottom: "1px solid #f1f5f9" },
  hint: { fontSize: 11, color: "#94a3b8", padding: "8px 0 0", textAlign: "center" },
  ctxRow: { display: "flex", gap: 6, alignItems: "center", padding: "0 18px 10px", flexWrap: "wrap" },
  ctxChip: { fontSize: 11, fontWeight: 600, color: "#475569", background: "#f1f5f9", padding: "5px 10px", borderRadius: 12 },
  ctxAction: { fontSize: 11, fontWeight: 800, color: "#B45309", background: "#FFFBEB", border: "1px solid #FDE68A", padding: "5px 10px", borderRadius: 12, cursor: "pointer" },
  guardChip: { fontSize: 11, fontWeight: 700, color: "#0e7490", background: "#cffafe", border: "1px solid #a5f3fc", padding: "5px 10px", borderRadius: 12 },
  flagRow: { display: "flex", gap: 6, flexWrap: "wrap", padding: "10px 0 2px", justifyContent: "center" },
  flagChip: { fontSize: 11, fontWeight: 700, padding: "4px 9px", borderRadius: 14, background: "#FFF1F1", color: "#e11d48", border: "1px solid #fecaca" },
  flagOk: { fontSize: 11, fontWeight: 700, padding: "4px 9px", borderRadius: 14, background: "#ECFDF5", color: "#059669", border: "1px solid #a7f3d0" },

  devBar: { display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", background: "#fafafa", flexWrap: "wrap" },
  devTag: { fontSize: 9, fontWeight: 800, color: "#fff", background: "#94a3b8", padding: "2px 6px", borderRadius: 4 },
  devBtn: { fontSize: 12, fontWeight: 700, border: "none", background: "#1e293b", color: "#fff", padding: "7px 12px", borderRadius: 8, cursor: "pointer" },
  devBtnGhost: { fontSize: 12, fontWeight: 600, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", padding: "7px 12px", borderRadius: 8, cursor: "pointer" },
  srNote: { fontSize: 10, color: "#f59e0b" },

  fallback: { display: "flex", gap: 8, padding: "10px 16px 6px" },
  input: { flex: 1, border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 12px", fontSize: 13, outline: "none", WebkitUserSelect: "text", userSelect: "text" },
  sendBtn: { border: "none", background: "#FA0050", color: "#fff", fontWeight: 700, fontSize: 13, padding: "0 16px", borderRadius: 10, cursor: "pointer" },
  chips: { display: "flex", gap: 6, padding: "4px 16px 16px", flexWrap: "wrap" },
  chip: { fontSize: 11, border: "1px solid #fecaca", background: "#fff5f5", color: "#e11d48", padding: "6px 10px", borderRadius: 16, cursor: "pointer" },

  modalBg: { position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 },
  modal: { background: "#fff", borderRadius: 20, padding: 22, width: 300, boxShadow: "0 20px 60px rgba(0,0,0,0.4)" },
  modalTitle: { fontSize: 17, fontWeight: 800, color: "#1e293b", textAlign: "center", marginBottom: 16 },
  wheel: { display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 },
  wheelItem: { padding: "10px 14px", borderRadius: 10, background: "#f8fafc", color: "#94a3b8", fontWeight: 600, fontSize: 14, textAlign: "center", transition: "all 0.1s" },
  wheelActive: { background: "#FA0050", color: "#fff", transform: "scale(1.05)", boxShadow: "0 6px 16px rgba(250,0,80,0.4)" },
  modalActions: { display: "flex", gap: 8 },
  modalPrimary: { flex: 1, border: "none", background: "#FA0050", color: "#fff", fontWeight: 700, fontSize: 14, padding: "12px 0", borderRadius: 12, cursor: "pointer" },
  modalGhost: { border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 14, padding: "12px 16px", borderRadius: 12, cursor: "pointer" },
};
