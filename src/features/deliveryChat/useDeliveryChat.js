import { useCallback, useEffect, useRef, useState } from "react";
import { beginDelivery, canUseDeliveryChat, completeDelivery, createDeliveryOrder, declineChat, endChat, normalizeDeliveryState, optInChat, recordProactiveMessage, remainingChatMinutes, remainingDeliveryMinutes } from "./deliveryEngine.js";

export const DELIVERY_STORAGE_KEY = "foodpet_active_delivery_v1";
const load = () => { try { return normalizeDeliveryState(JSON.parse(localStorage.getItem(DELIVERY_STORAGE_KEY) || "null")); } catch { return normalizeDeliveryState(null); } };

export function useDeliveryChat() {
  const [state, setState] = useState(load);
  const ref = useRef(state);
  const commit = useCallback((next) => { ref.current = next; setState(next); return next; }, []);
  useEffect(() => { ref.current = state; try { localStorage.setItem(DELIVERY_STORAGE_KEY, JSON.stringify(state)); } catch { /* noop */ } }, [state]);
  useEffect(() => {
    const tick = () => { const next = normalizeDeliveryState(ref.current); if (JSON.stringify(next) !== JSON.stringify(ref.current)) commit(next); };
    tick(); const timer = setInterval(tick, 30_000); return () => clearInterval(timer);
  }, [commit]);
  return {
    state,
    canChat: canUseDeliveryChat(state),
    deliveryMinutes: remainingDeliveryMinutes(state),
    chatMinutes: remainingChatMinutes(state),
    startOrder: (id, eta) => commit(createDeliveryOrder(id, eta)),
    beginDelivery: () => commit(beginDelivery(ref.current)),
    optIn: () => commit(optInChat(ref.current)),
    optOut: () => commit(endChat(ref.current)),
    decline: () => commit(declineChat(ref.current)),
    complete: () => commit(completeDelivery(ref.current)),
    recordProactive: () => { const result = recordProactiveMessage(ref.current); if (result.recorded) commit(result.state); return result.recorded; },
  };
}
