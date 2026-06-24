import React from "react";
import { FEATURES } from "../../config.js";

/* ============================================================================
   RoomScene (Track P / P-5) — 배경 룸 + 창밖 날씨·시간대 라이브 (시각 전용)
   ----------------------------------------------------------------------------
   의존성 격리 계약(features/README.md):
   - 입력: context = { time:{hour}, weather:{kind,loading} }  ← useAutoContext 결과(읽기만)
   - 출력: S.space 안에 깔리는 시각 레이어 (펫 아래, zIndex 1~2)
   - 스타일: 이 파일이 전부 소유(<style> 스코프 `rs-`). styles.js 안 건드림.
   - 모델/엔진/백엔드 의존 0. FEATURES.roomScene=false 면 baseline(fallbackStyle) 렌더.
   제거: PetSpace 의 <RoomScene/> 한 줄을 <div style={S.windowDeco}/> 로 되돌리고 폴더 삭제.
============================================================================ */

function timeOfDay(hour) {
  if (hour == null) return "day";
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "day";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

// 창밖 하늘(시간대) · 방 분위기 틴트(시간대)
const SKY = {
  morning: "linear-gradient(180deg,#FDE9C8,#BFE3F5)",
  day: "linear-gradient(180deg,#7EC8F0,#CDEBFB)",
  evening: "linear-gradient(180deg,#FCA98B,#F7C9A6)",
  night: "linear-gradient(180deg,#1E293B,#3B4C6B)",
};
const TINT = {
  morning: "rgba(255,236,200,0.12)",
  day: "rgba(255,255,255,0)",
  evening: "rgba(255,150,90,0.16)",
  night: "rgba(20,30,60,0.32)",
};

export default function RoomScene({ context, fallbackStyle }) {
  // 격리 계약 ①: 꺼져 있으면 baseline(정적 창) 렌더 → 제거 안전
  if (!FEATURES.roomScene) {
    return fallbackStyle ? <div style={fallbackStyle} /> : null;
  }

  const hour = context?.time?.hour;
  const w = context?.weather || {};
  const kind = w.loading ? "clear" : w.kind || "clear"; // clear|cloud|fog|rain|snow|storm
  const tod = timeOfDay(hour);

  return (
    <>
      <style>{CSS}</style>
      {/* 방 전체 분위기 틴트 (시간대) — 펫 아래 */}
      <div className="rs-tint" style={{ background: TINT[tod] }} />
      {/* 창문 (정적 windowDeco 위치를 대체) */}
      <div className="rs-window">
        <div className="rs-sky" style={{ background: SKY[tod] }}>
          {tod === "night" && <div className="rs-moon" />}
          {(tod === "day" || tod === "morning") && kind === "clear" && (
            <div className={tod === "morning" ? "rs-sun rs-sun-soft" : "rs-sun"} />
          )}
          <WeatherFx kind={kind} />
        </div>
        <div className="rs-frame" />
      </div>
    </>
  );
}

// 창밖 날씨 입자 — weather.kind 6종을 시각으로만 표현
function WeatherFx({ kind }) {
  if (kind === "rain" || kind === "storm") {
    return (
      <>
        {Array.from({ length: 7 }).map((_, i) => (
          <span key={i} className="rs-rain" style={{ left: `${8 + i * 13}%`, animationDelay: `${(i % 5) * 0.18}s` }} />
        ))}
        {kind === "storm" && <div className="rs-flash" />}
      </>
    );
  }
  if (kind === "snow") {
    return Array.from({ length: 8 }).map((_, i) => (
      <span key={i} className="rs-snow" style={{ left: `${6 + i * 11}%`, animationDelay: `${(i % 4) * 0.5}s` }} />
    ));
  }
  if (kind === "cloud") {
    return (
      <>
        <span className="rs-cloud" style={{ top: "22%" }} />
        <span className="rs-cloud rs-cloud-b" style={{ top: "48%" }} />
      </>
    );
  }
  if (kind === "fog") return <div className="rs-fog" />;
  return null; // clear → 해/달만
}

const CSS = `
.rs-tint{position:absolute;inset:0;z-index:1;pointer-events:none}
.rs-window{position:absolute;top:18px;right:22px;width:104px;height:118px;border-radius:12px;overflow:hidden;z-index:2;box-shadow:0 3px 9px rgba(0,0,0,0.16)}
.rs-sky{position:absolute;inset:0}
.rs-frame{position:absolute;inset:0;border-radius:10px;border:4px solid rgba(255,255,255,0.82);box-sizing:border-box}
.rs-frame:before{content:"";position:absolute;top:0;bottom:0;left:50%;width:3px;background:rgba(255,255,255,0.82);transform:translateX(-50%)}
.rs-frame:after{content:"";position:absolute;left:0;right:0;top:50%;height:3px;background:rgba(255,255,255,0.82);transform:translateY(-50%)}
.rs-moon{position:absolute;top:12px;right:14px;width:17px;height:17px;border-radius:50%;background:#FEF3C7;box-shadow:0 0 10px rgba(254,243,199,0.85)}
.rs-sun{position:absolute;top:11px;right:13px;width:19px;height:19px;border-radius:50%;background:#FDE047;box-shadow:0 0 13px rgba(253,224,71,0.9)}
.rs-sun-soft{background:#FED7AA;box-shadow:0 0 9px rgba(254,215,170,0.9)}
.rs-rain{position:absolute;top:-14%;width:2px;height:11px;background:linear-gradient(rgba(191,219,254,0),rgba(147,197,253,0.95));border-radius:1px;animation:rsRain .7s linear infinite}
.rs-snow{position:absolute;top:-14%;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,0.95);animation:rsSnow 2.6s linear infinite}
.rs-cloud{position:absolute;left:-45%;width:34px;height:12px;border-radius:8px;background:rgba(255,255,255,0.85);animation:rsCloud 14s linear infinite}
.rs-cloud-b{opacity:0.7;animation-duration:18s;animation-delay:-6s}
.rs-fog{position:absolute;inset:0;background:rgba(226,232,240,0.55)}
.rs-flash{position:absolute;inset:0;background:rgba(255,255,255,0.9);opacity:0;animation:rsFlash 4s steps(1) infinite}
@keyframes rsRain{0%{transform:translateY(0)}100%{transform:translateY(132px)}}
@keyframes rsSnow{0%{transform:translateY(0) translateX(0)}100%{transform:translateY(124px) translateX(8px)}}
@keyframes rsCloud{0%{transform:translateX(0)}100%{transform:translateX(150px)}}
@keyframes rsFlash{0%,7%,100%{opacity:0}3%{opacity:0.85}}
@media (prefers-reduced-motion: reduce){.rs-rain,.rs-snow,.rs-cloud{animation:none}.rs-flash{display:none}}
`;
