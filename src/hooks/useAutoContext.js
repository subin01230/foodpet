import { useState, useEffect } from "react";

/* ============================================================================
   useAutoContext — 시간·날씨를 "자동"으로 파악 (사용자는 기분만 입력)
   ----------------------------------------------------------------------------
   - 시간: 브라우저 시계로 끼니대(아침/점심/저녁/야식) 자동 판정 (1분마다 갱신)
   - 날씨: 위치(geolocation) → Open‑Meteo(무료·API키 불필요)로 현재 날씨 조회.
           기온+습도+체감온도+미세먼지(별도 무료 Air Quality API)까지 함께 수집.
           권한 거부/실패 시 서울 좌표로 폴백해 데모가 끊기지 않게 함.
   반환: { time:{hour,label,meal},
           weather:{ loading,label,emoji, temp,feels,rh,di, cold,hot,rainy,humid,muggy,
                     air:{ pm25,pm10,pmRank } } }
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

// WMO weather_code → 라벨/이모지/종류 + 체감/습도/불쾌지수
//  - 임계값(체감 28℃·DI 75)은 "참고 경향"(과적합 경고, 검토 C§2.3). DI는 표준 Thom식.
function decodeWeather(code, temp, rh, apparentTemp) {
  let kind = "clear", label = "맑음", emoji = "☀️";
  if ([1, 2, 3].includes(code)) { kind = "cloud"; label = "구름"; emoji = "⛅"; }
  else if ([45, 48].includes(code)) { kind = "fog"; label = "안개"; emoji = "🌫️"; }
  else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) { kind = "rain"; label = "비"; emoji = "🌧️"; }
  else if (code >= 71 && code <= 77) { kind = "snow"; label = "눈"; emoji = "❄️"; }
  else if (code >= 95) { kind = "storm"; label = "뇌우"; emoji = "⛈️"; }

  const feels = Math.round(apparentTemp ?? temp);     // 체감온도(없으면 기온)
  // Thom 불쾌지수: DI = 0.81T + 0.01·RH·(0.99T − 14.3) + 46.3  (T℃, RH%)
  const di = typeof rh === "number"
    ? 0.81 * temp + 0.01 * rh * (0.99 * temp - 14.3) + 46.3
    : null;
  const humid = typeof rh === "number" && rh >= 70;   // 고습
  const muggy = di !== null && di >= 75;              // 불쾌지수 '약간 불쾌' 이상 → 무더위
  const cold = feels <= 8 || kind === "snow";
  const hot = feels >= 28;                            // 체감온도 기준(원자료 [28])
  const rainy = kind === "rain" || kind === "storm";
  return {
    kind, label, emoji,
    temp: Math.round(temp), feels,
    rh: typeof rh === "number" ? Math.round(rh) : null,
    di: di !== null ? Math.round(di) : null,
    cold, hot, rainy, humid, muggy,
  };
}

// 미세먼지(PM2.5) 한국 기준 등급 → 정수 랭크(문자열 비교 금지, B1).
//   좋음 0–15 / 보통 16–35 / 나쁨 36–75 / 매우나쁨 76+
const pmRankOf = (pm25) => (pm25 >= 76 ? 3 : pm25 >= 36 ? 2 : pm25 >= 16 ? 1 : 0);

// Open‑Meteo Air Quality API(별도 무료·키 불필요). 실패 시 null(추천은 그대로 동작).
async function fetchAir({ lat, lon }) {
  try {
    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm10,pm2_5`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const cur = (await res.json()).current || {};
    if (typeof cur.pm2_5 !== "number") return null;
    return { pm25: Math.round(cur.pm2_5), pm10: Math.round(cur.pm10 ?? 0), pmRank: pmRankOf(cur.pm2_5) };
  } catch { return null; }
}

async function fetchWeather({ lat, lon }) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code`;
  const [wRes, air] = await Promise.all([fetch(url), fetchAir({ lat, lon })]);
  if (!wRes.ok) throw new Error("weather fetch failed");
  const cur = (await wRes.json()).current || {};
  const w = decodeWeather(cur.weather_code ?? 0, cur.temperature_2m ?? 18, cur.relative_humidity_2m, cur.apparent_temperature);
  return { ...w, air };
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
        if (alive) setWeather({ loading: false, label: "날씨 정보 없음", emoji: "🌡️", temp: null, feels: null, rh: null, di: null, cold: false, hot: false, rainy: false, humid: false, muggy: false, air: null });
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
