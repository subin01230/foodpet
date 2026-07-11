import { useCallback, useEffect, useRef, useState } from "react";
import { appendFeedbackEvent, canSubmitFeedback, createFeedbackEvent, feedbackXpTotal, normalizeFeedbackEvents, summarizeFeedback } from "./feedbackEngine.js";

export const FEEDBACK_STORAGE_KEY = "foodpet_feedback_events_v1";
export const FEEDBACK_XP_LEDGER_KEY = "foodpet_feedback_xp_ledger_v1";
export const FEEDBACK_AWARDED_ORDERS_KEY = "foodpet_feedback_awarded_orders_v1";
const load = () => { try { return normalizeFeedbackEvents(JSON.parse(localStorage.getItem(FEEDBACK_STORAGE_KEY) || "[]")); } catch { return []; } };
const loadLedger = (events) => { try { const raw = localStorage.getItem(FEEDBACK_XP_LEDGER_KEY); if (raw == null) return feedbackXpTotal(events); const value = Number(raw); return Number.isFinite(value) && value >= 0 ? Math.floor(value) : feedbackXpTotal(events); } catch { return feedbackXpTotal(events); } };
const loadAwardedOrders = (events) => { try { const raw = localStorage.getItem(FEEDBACK_AWARDED_ORDERS_KEY); if (raw == null) return [...new Set(events.map((event) => event.orderId))]; const value = JSON.parse(raw); return Array.isArray(value) ? [...new Set(value.filter((id) => typeof id === "string"))] : []; } catch { return [...new Set(events.map((event) => event.orderId))]; } };

export function usePostDeliveryFeedback() {
  const [events, setEvents] = useState(load);
  const [xpLedger, setXpLedger] = useState(() => loadLedger(load()));
  const [awardedOrderIds, setAwardedOrderIds] = useState(() => loadAwardedOrders(load()));
  const ref = useRef(events);
  useEffect(() => { ref.current = events; try { localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(events)); } catch { /* noop */ } }, [events]);
  useEffect(() => { try { localStorage.setItem(FEEDBACK_XP_LEDGER_KEY, String(xpLedger)); } catch { /* noop */ } }, [xpLedger]);
  useEffect(() => { try { localStorage.setItem(FEEDBACK_AWARDED_ORDERS_KEY, JSON.stringify(awardedOrderIds)); } catch { /* noop */ } }, [awardedOrderIds]);
  const submit = useCallback((payload, deliveryState, options) => {
    if (!canSubmitFeedback(ref.current, deliveryState) || payload.orderId !== deliveryState.activeOrderId || awardedOrderIds.includes(payload.orderId)) return { submitted: false, xpGranted: 0 };
    const event = createFeedbackEvent(payload, options);
    const result = appendFeedbackEvent(ref.current, event);
    if (result.appended) { ref.current = result.events; setEvents(result.events); setXpLedger((value) => value + result.xpGranted); setAwardedOrderIds((ids) => [...new Set([...ids, payload.orderId])]); }
    return { submitted: result.appended, xpGranted: result.xpGranted, event };
  }, [awardedOrderIds]);
  const clearEvents = useCallback(() => { ref.current = []; setEvents([]); }, []);
  return { events, xpTotal: xpLedger, awardedOrderIds, summary: summarizeFeedback(events), submit, clearEvents, canSubmit: (delivery) => canSubmitFeedback(events, delivery) && !awardedOrderIds.includes(delivery?.activeOrderId) };
}
