import { useState, useEffect, useCallback } from "react";
import { FEATURES } from "../../config.js";
import { DEFAULT_ROOM_THEME } from "./roomThemes.js";

const LS_KEY = "foodpet_roomDecor_v3";
const LEGACY_KEY = "foodpet_roomDecor_v2";

function load() {
  try {
    const current = JSON.parse(localStorage.getItem(LS_KEY));
    if (current?.roomTheme) return { roomTheme: current.roomTheme };

    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY));
    if (legacy?.roomTheme) return { roomTheme: legacy.roomTheme };
  } catch {
    /* localStorage is optional. */
  }
  return { roomTheme: DEFAULT_ROOM_THEME };
}

export function useRoomDecor() {
  const [state, setState] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch {
      /* private mode can fail silently. */
    }
  }, [state]);

  const selectRoom = useCallback((roomTheme) => setState({ roomTheme }), []);

  return {
    enabled: !!FEATURES.roomDecor,
    roomTheme: state.roomTheme,
    selectRoom,
  };
}
