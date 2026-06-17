import { useState, useEffect } from "react";

/* ============================================================================
   useAutoContext — 시간·날씨를 "자동"으로 파악 (사용자는 기분만 입력)
   ----------------------------------------------------------------------------
   - 시간: 브라우저 시계로 끼니대(아침/점심/저녁/야식) 자동 판정 (1분마다 갱신)
   - 날씨: 위치(geolocation) → Open‑Meteo(무료·API키 불필요)로 현재 날씨 조회.
           권한 거부/실패 시 서울 좌표로 폴백해 데모가 끊기지 않게 함.
   반환: { time:{hour,label,meal}, weather:{loading,label,emoji,temp,cold,hot,rainy} }
============================================================================ */

const SEOUL = { lat: 37.5665, lon: 126.978 };

function timeContext(d = new Date()) {
  const hour = d.getHours();
  let label, meal;
  if (hour >= 5 && hour < 11) { label = "아침"; meal = "breakfast"; }
  else if (hour >= 11 && hour < 14) { label = "점심"; meal = "lunch"; }
  else if (hour >= 14 && hour < 17) { label = "오후"; meal = "lunch"; }
  else if (hour >= 17 && hour < 21) { label = "저녁"; meal = "dinner"; }
  else { label = "밤"; meal = "late"; }
  return { hour, label, meal };
}

// WMO weather_code → 라벨/이모지/종류
function decodeWeather(code, temp) {
  let kind = "clear", label = "맑음", emoji = "☀️";
  if ([1, 2, 3].includes(code)) { kind = "cloud"; label = "구름"; emoji = "⛅"; }
  else if ([45, 48].includes(code)) { kind = "fog"; label = "안개"; emoji = "🌫️"; }
  else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) { kind = "rain"; label = "비"; emoji = "🌧️"; }
  else if (code >= 71 && code <= 77) { kind = "snow"; label = "눈"; emoji = "❄️"; }
  else if (code >= 95) { kind = "storm"; label = "뇌우"; emoji = "⛈️"; }
  const cold = temp <= 8 || kind === "snow";
  const hot = temp >= 28;
  const rainy = kind === "rain" || kind === "storm";
  return { kind, label, emoji, temp: Math.round(temp), cold, hot, rainy };
}

async function fetchWeather({ lat, lon }) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("weather fetch failed");
  const data = await res.json();
  const cur = data.current || {};
  return decodeWeather(cur.weather_code ?? 0, cur.temperature_2m ?? 18);
}

export function useAutoContext() {
  const [time, setTime] = useState(() => timeContext());
  const [weather, setWeather] = useState({ loading: true });

  // 시간 — 1분마다 갱신
  useEffect(() => {
    const id = setInterval(() => setTime(timeContext()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  // 날씨 — 위치 권한 시도 후 Open‑Meteo, 실패하면 서울로 폴백
  useEffect(() => {
    let alive = true;
    const load = async (coords) => {
      try {
        const w = await fetchWeather(coords);
        if (alive) setWeather({ loading: false, ...w });
      } catch {
        if (alive) setWeather({ loading: false, label: "날씨 정보 없음", emoji: "🌡️", temp: null, cold: false, hot: false, rainy: false });
      }
    };
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => load({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        () => load(SEOUL), // 권한 거부 → 서울 폴백
        { timeout: 6000, maximumAge: 10 * 60 * 1000 }
      );
    } else {
      load(SEOUL);
    }
    return () => { alive = false; };
  }, []);

  return { time, weather };
}
