export const FEEDBACK_XP = 15;
export const SATISFACTIONS = ["very_satisfied", "satisfied", "neutral", "disappointed"];
export const REORDER_INTENTS = ["yes", "maybe", "no"];
export const FOOD_ATTRIBUTES = ["warm", "cool", "filling", "light", "spicy", "mild", "familiar", "new"];
export const FEEDBACK_EVENT_TYPE = "post_delivery_feedback";
export const FEEDBACK_RETENTION_DAYS = 90;

const validIso = (value) => typeof value === "string" && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
const strings = (value) => Array.isArray(value) ? [...new Set(value.filter((v) => typeof v === "string" && v.trim()))] : [];

export function validateFeedback(input = {}) {
  if (!SATISFACTIONS.includes(input.satisfaction)) return { valid: false, error: "satisfaction_required" };
  if (input.reorderIntent != null && !REORDER_INTENTS.includes(input.reorderIntent)) return { valid: false, error: "invalid_reorder_intent" };
  return {
    valid: true,
    value: {
      satisfaction: input.satisfaction,
      reorderIntent: input.reorderIntent ?? null,
      attributes: strings(input.attributes).filter((v) => FOOD_ATTRIBUTES.includes(v)),
    },
  };
}

export function createFeedbackEvent({ orderId, menuIds = [], shopId = null, context = {}, feedback }, { now = Date.now(), eventId } = {}) {
  if (typeof orderId !== "string" || !orderId.trim()) return null;
  const checked = validateFeedback(feedback);
  if (!checked.valid) return null;
  const submittedAt = new Date(now).toISOString();
  const id = typeof eventId === "string" && eventId ? eventId : `feedback-${orderId}-${now}`;
  return {
    eventId: id,
    eventType: FEEDBACK_EVENT_TYPE,
    orderId,
    menuIds: strings(menuIds),
    shopId: typeof shopId === "string" ? shopId : null,
    submittedAt,
    context: {
      weather: typeof context.weather === "string" ? context.weather : null,
      timeSlot: typeof context.timeSlot === "string" ? context.timeSlot : null,
    },
    feedback: checked.value,
    xpGranted: FEEDBACK_XP,
  };
}

export function normalizeFeedbackEvents(value, now = Date.now()) {
  if (!Array.isArray(value)) return [];
  const eventIds = new Set();
  const orderIds = new Set();
  const result = [];
  for (const raw of value) {
    if (!raw || raw.eventType !== FEEDBACK_EVENT_TYPE || typeof raw.eventId !== "string" || typeof raw.orderId !== "string") continue;
    if (eventIds.has(raw.eventId) || orderIds.has(raw.orderId)) continue;
    const submittedAt = validIso(raw.submittedAt);
    const checked = validateFeedback(raw.feedback);
    if (!submittedAt || !checked.valid || now - Date.parse(submittedAt) >= FEEDBACK_RETENTION_DAYS * 86_400_000) continue;
    const event = createFeedbackEvent({ orderId: raw.orderId, menuIds: raw.menuIds, shopId: raw.shopId, context: raw.context, feedback: checked.value }, { now: Date.parse(submittedAt), eventId: raw.eventId });
    eventIds.add(event.eventId); orderIds.add(event.orderId); result.push(event);
  }
  return result;
}

export function canSubmitFeedback(events, deliveryState) {
  const orderId = deliveryState?.activeOrderId;
  return deliveryState?.deliveryStatus === "delivered" && typeof orderId === "string" && !normalizeFeedbackEvents(events).some((event) => event.orderId === orderId);
}

export function appendFeedbackEvent(events, event) {
  const current = normalizeFeedbackEvents(events);
  if (!event || current.some((item) => item.orderId === event.orderId || item.eventId === event.eventId)) return { events: current, appended: false, xpGranted: 0 };
  const normalized = normalizeFeedbackEvents([...current, event]);
  return normalized.length === current.length + 1
    ? { events: normalized, appended: true, xpGranted: FEEDBACK_XP }
    : { events: current, appended: false, xpGranted: 0 };
}

export const feedbackXpTotal = (events) => normalizeFeedbackEvents(events).reduce((sum, event) => sum + event.xpGranted, 0);

export function summarizeFeedback(events) {
  const valid = normalizeFeedbackEvents(events);
  const attributeCounts = {};
  const satisfiedMenuIds = [];
  const highReorderMenuIds = [];
  const disappointedMenuIds = [];
  for (const event of valid) {
    for (const attr of event.feedback.attributes) attributeCounts[attr] = (attributeCounts[attr] || 0) + 1;
    if (["very_satisfied", "satisfied"].includes(event.feedback.satisfaction)) satisfiedMenuIds.push(...event.menuIds);
    if (event.feedback.reorderIntent === "yes") highReorderMenuIds.push(...event.menuIds);
    if (event.feedback.satisfaction === "disappointed") disappointedMenuIds.push(...event.menuIds);
  }
  return { eventCount: valid.length, attributeCounts, satisfiedMenuIds: [...new Set(satisfiedMenuIds)], highReorderMenuIds: [...new Set(highReorderMenuIds)], disappointedMenuIds: [...new Set(disappointedMenuIds)] };
}
