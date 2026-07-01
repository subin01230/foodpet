import cozyKitchen from "../../assets/room-themes/cozy-kitchen.png";
import strawberryTerrace from "../../assets/room-themes/strawberry-terrace.png";
import mapleTea from "../../assets/room-themes/maple-tea.png";
import snowWindow from "../../assets/room-themes/snow-window.png";
import rainyWindow from "../../assets/room-themes/rainy-window.png";
import starlightCamp from "../../assets/room-themes/starlight-camp.png";
import onsenVillage from "../../assets/room-themes/onsen-village.png";
import bakeryKitchen from "../../assets/room-themes/bakery-kitchen.png";

export const DEFAULT_ROOM_THEME = "cozyKitchen";

export const ROOM_THEMES = [
  {
    key: "cozyKitchen",
    label: "포근한 주방",
    emoji: "🏠",
    image: cozyKitchen,
    wallAccent: "#F9DDE2",
  },
  {
    key: "strawberryTerrace",
    label: "딸기 테라스",
    emoji: "🍓",
    image: strawberryTerrace,
    wallAccent: "#FDA4AF",
  },
  {
    key: "mapleTea",
    label: "단풍 찻방",
    emoji: "🍁",
    image: mapleTea,
    wallAccent: "#FBBF24",
  },
  {
    key: "snowWindow",
    label: "눈빛 창가",
    emoji: "☃️",
    image: snowWindow,
    wallAccent: "#BFDBFE",
  },
  {
    key: "rainyWindow",
    label: "비 오는 방",
    emoji: "☔",
    image: rainyWindow,
    wallAccent: "#93C5FD",
  },
  {
    key: "starlightCamp",
    label: "별빛 캠핑",
    emoji: "⛺",
    image: starlightCamp,
    wallAccent: "#FDE68A",
    dark: true,
  },
  {
    key: "onsenVillage",
    label: "온천 마을",
    emoji: "♨️",
    image: onsenVillage,
    wallAccent: "#FDBA74",
  },
  {
    key: "bakeryKitchen",
    label: "빵집 주방",
    emoji: "🥐",
    image: bakeryKitchen,
    wallAccent: "#FED7AA",
  },
];

export function getRoomTheme(key) {
  return ROOM_THEMES.find((theme) => theme.key === key) || ROOM_THEMES[0];
}

export function roomBackgroundStyle(theme) {
  return {
    backgroundColor: "#fff7ed",
    backgroundImage: `url(${theme.image})`,
    backgroundPosition: "center",
    backgroundSize: "cover",
    backgroundRepeat: "no-repeat",
  };
}
