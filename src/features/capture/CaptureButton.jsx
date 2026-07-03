import React, { useState, useEffect } from "react";
import { FEATURES } from "../../config.js";

/* ============================================================================
   CaptureButton (Track P / P-1) — 펫 전용 공간만 스크린샷 → 공유 팝업
   ----------------------------------------------------------------------------
   - 캡쳐 대상: targetRef(= PetSpace 의 S.space 무대). 대시보드 UI(헤더·통계·버튼)는
     이 영역 밖이라 자동 제외됨 → "UI 없는 펫 전용 공간"만 찍힌다.
   - html2canvas 는 **지연 동적 import**(클릭 시에만 로드) → 메인 번들 영향 없음.
   - 공유: Web Share API(파일 지원 시 OS 공유창) → 미지원이면 미리보기+저장 팝업.
   - 자기 플래그·자기 스타일 소유. FEATURES.capture=false → null.
============================================================================ */
export default function CaptureButton({ targetRef }) {
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState(null); // 진행 단계 문구(3차) — 3초대 캡처의 단계 가시화
  const [preview, setPreview] = useState(null); // 폴백 팝업용 { url }
  const [toast, setToast] = useState(null);      // 성공/실패/미지원 피드백(#6)

  // 프리로드(P2): html2canvas(~200KB)를 클릭 시점이 아니라 마운트 후 유휴 시간에 미리
  // 받아둔다 → 첫 클릭 3.3초가 캡쳐 시간만으로 줄어든다. 실패해도 클릭 시 재시도되므로 무시.
  useEffect(() => {
    const load = () => { import("html2canvas").catch(() => { /* 클릭 시 재시도 */ }); };
    const hasIdle = typeof window !== "undefined" && "requestIdleCallback" in window;
    const id = hasIdle ? window.requestIdleCallback(load, { timeout: 4000 }) : setTimeout(load, 1500);
    return () => { hasIdle ? window.cancelIdleCallback(id) : clearTimeout(id); };
  }, []);

  if (!FEATURES.capture) return null;

  const capture = async () => {
    const el = targetRef && targetRef.current;
    if (!el || busy) return;
    setBusy(true);
    setBusyLabel("🎨 방을 이미지로 만드는 중…");

    // 1) 캡쳐 — 실패하면 사용자에게 토스트로 알림(과거엔 콘솔만 찍어 무반응처럼 보였음)
    //    scale 2→1.5(3차): 공유 미리보기 용도엔 충분한 해상도, 래스터화 비용 ~44% 절감.
    let blob = null;
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(el, { backgroundColor: null, scale: 1.5, useCORS: true, logging: false });
      setBusyLabel("💾 공유 준비 중…");
      blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
      if (!blob) throw new Error("toBlob 실패");
    } catch (e) {
      console.warn("[capture]", e);
      setToast("캡쳐에 실패했어요. 잠시 후 다시 시도해줘 🥲");
      setBusy(false);
      setBusyLabel(null);
      return;
    }

    // 2) 공유 — 미지원(데스크탑)이거나 실패(제스처 만료 등)면 미리보기+저장 폴백으로.
    try {
      const file = new File([blob], "foodpet-room.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "마이 푸드펫", text: "내 푸드펫 방 구경할래? 🐾" });
        setToast("공유했어요! 🎉");
      } else {
        // 미지원(데스크탑 등) → 폴백 팝업 + 왜 저장 화면이 떴는지 안내(P2 — 무언 분기 제거)
        setPreview({ url: URL.createObjectURL(blob) });
        setToast("이 브라우저는 바로 공유가 안 돼서 저장 화면을 열었어요 💾");
      }
    } catch (e) {
      if (e && e.name === "AbortError") { setBusy(false); setBusyLabel(null); return; } // 사용자가 취소 → 조용히
      // NotAllowedError(제스처 만료) 등 → 저장 화면으로 폴백(무반응 방지)
      setPreview({ url: URL.createObjectURL(blob) });
      setToast("공유가 안 돼서 저장 화면을 열었어요 💾");
    } finally {
      setBusy(false);
      setBusyLabel(null);
    }
  };

  return (
    <>
      <button style={btn} onClick={capture} disabled={busy}>
        {busy ? busyLabel || "📸 찍는 중…" : "📸 방 공유"}
      </button>
      {preview && (
        <SharePopup
          url={preview.url}
          onClose={() => {
            URL.revokeObjectURL(preview.url);
            setPreview(null);
          }}
        />
      )}
      {toast && <Toast text={toast} onDone={() => setToast(null)} />}
    </>
  );
}

// 자동 사라지는 미니 토스트(성공/실패/미지원 피드백)
function Toast({ text, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [onDone]);
  return <div style={s.toast}>{text}</div>;
}

// 폴백 공유 팝업 — 미리보기 + 저장/공유
function SharePopup({ url, onClose }) {
  return (
    <div style={s.bg} onClick={onClose}>
      <div style={s.box} onClick={(e) => e.stopPropagation()}>
        <div style={s.title}>📸 내 푸드펫 방</div>
        <img src={url} alt="펫 방 스크린샷" style={s.img} />
        <div style={s.hint}>이미지를 길게 눌러 저장·공유하거나 아래로 받으세요.</div>
        <div style={s.actions}>
          <a href={url} download="foodpet-room.png" style={s.download}>⬇ 저장</a>
          <button style={s.close} onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  );
}

const btn = { fontSize: 12, fontWeight: 600, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", padding: "7px 12px", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap" };
const s = {
  bg: { position: "fixed", inset: 0, background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60 },
  box: { background: "#fff", borderRadius: 20, padding: 18, width: 320, maxWidth: "92vw", boxShadow: "0 20px 60px rgba(0,0,0,0.45)" },
  title: { fontSize: 16, fontWeight: 800, color: "#1e293b", textAlign: "center", marginBottom: 12 },
  img: { width: "100%", borderRadius: 14, display: "block", border: "1px solid #f1f5f9" },
  hint: { fontSize: 11, color: "#94a3b8", textAlign: "center", padding: "10px 0 12px" },
  actions: { display: "flex", gap: 8 },
  download: { flex: 1, textAlign: "center", textDecoration: "none", background: "#FF5A5F", color: "#fff", fontWeight: 700, fontSize: 14, padding: "11px 0", borderRadius: 12 },
  close: { border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 14, padding: "11px 16px", borderRadius: 12, cursor: "pointer" },
  toast: { position: "fixed", left: "50%", bottom: 90, transform: "translateX(-50%)", background: "rgba(15,23,42,0.92)", color: "#fff", fontSize: 13, fontWeight: 700, padding: "10px 16px", borderRadius: 12, zIndex: 70, boxShadow: "0 8px 24px rgba(0,0,0,0.3)", whiteSpace: "nowrap", maxWidth: "90vw" },
};
