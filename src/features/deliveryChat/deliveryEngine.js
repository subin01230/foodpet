export const DELIVERY_STATUSES = ["idle", "ordered", "preparing", "delivering", "delivered"];
export const CHAT_SESSION_MS = 30 * 60 * 1000;
export const MAX_PROACTIVE_MESSAGES = 2;
export const EMPTY_DELIVERY = Object.freeze({ activeOrderId: null, deliveryStatus: "idle", orderedAt: null, estimatedDeliveryAt: null, chatOptedIn: false, chatStartedAt: null, chatEndedAt: null, proactiveMessageCount: 0 });

const iso = (v) => typeof v === "string" && Number.isFinite(Date.parse(v)) ? new Date(v).toISOString() : null;
const count = (v) => Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0;

export function normalizeDeliveryState(value, now = Date.now()) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ...EMPTY_DELIVERY };
  const activeOrderId = typeof value.activeOrderId === "string" && value.activeOrderId.trim() ? value.activeOrderId : null;
  let deliveryStatus = DELIVERY_STATUSES.includes(value.deliveryStatus) ? value.deliveryStatus : "idle";
  const orderedAt = iso(value.orderedAt);
  const estimatedDeliveryAt = iso(value.estimatedDeliveryAt);
  let chatOptedIn = value.chatOptedIn === true;
  let chatStartedAt = iso(value.chatStartedAt);
  let chatEndedAt = iso(value.chatEndedAt);
  if (!activeOrderId) deliveryStatus = "idle";
  if (deliveryStatus === "delivering" && estimatedDeliveryAt && Date.parse(estimatedDeliveryAt) <= now) deliveryStatus = "delivered";
  if (deliveryStatus === "delivered" || deliveryStatus === "idle") {
    chatOptedIn = false;
    if (chatStartedAt && !chatEndedAt) chatEndedAt = new Date(now).toISOString();
  }
  if (chatOptedIn && chatStartedAt && now - Date.parse(chatStartedAt) >= CHAT_SESSION_MS) {
    chatOptedIn = false;
    chatEndedAt = new Date(now).toISOString();
  }
  return { activeOrderId, deliveryStatus, orderedAt, estimatedDeliveryAt, chatOptedIn, chatStartedAt, chatEndedAt, proactiveMessageCount: Math.min(MAX_PROACTIVE_MESSAGES, count(value.proactiveMessageCount)) };
}

export function createDeliveryOrder(orderId, etaMinutes = 30, now = Date.now()) {
  if (typeof orderId !== "string" || !orderId) return { ...EMPTY_DELIVERY };
  const eta = Math.max(1, Math.floor(Number(etaMinutes) || 30));
  return { ...EMPTY_DELIVERY, activeOrderId: orderId, deliveryStatus: "preparing", orderedAt: new Date(now).toISOString(), estimatedDeliveryAt: new Date(now + eta * 60_000).toISOString() };
}

export function beginDelivery(state, now = Date.now()) {
  const current = normalizeDeliveryState(state, now);
  return current.activeOrderId && current.deliveryStatus === "preparing" ? { ...current, deliveryStatus: "delivering" } : current;
}

export function optInChat(state, now = Date.now()) {
  const current = normalizeDeliveryState(state, now);
  if (current.deliveryStatus !== "delivering" || current.chatEndedAt) return current;
  return { ...current, chatOptedIn: true, chatStartedAt: new Date(now).toISOString(), chatEndedAt: null, proactiveMessageCount: 0 };
}

export function endChat(state, now = Date.now()) {
  const current = normalizeDeliveryState(state, now);
  return { ...current, chatOptedIn: false, chatEndedAt: current.chatStartedAt ? new Date(now).toISOString() : current.chatEndedAt };
}

export function declineChat(state, now = Date.now()) {
  const current = normalizeDeliveryState(state, now);
  return current.deliveryStatus === "delivering" ? { ...current, chatOptedIn: false, chatEndedAt: new Date(now).toISOString() } : current;
}

export function completeDelivery(state, now = Date.now()) {
  const current = normalizeDeliveryState(state, now);
  return current.activeOrderId ? { ...current, deliveryStatus: "delivered", chatOptedIn: false, chatEndedAt: current.chatStartedAt ? new Date(now).toISOString() : current.chatEndedAt } : current;
}

export function canUseDeliveryChat(state, now = Date.now()) {
  const current = normalizeDeliveryState(state, now);
  return current.deliveryStatus === "delivering" && current.chatOptedIn && Boolean(current.chatStartedAt) && now - Date.parse(current.chatStartedAt) < CHAT_SESSION_MS;
}

export function remainingDeliveryMinutes(state, now = Date.now()) {
  const current = normalizeDeliveryState(state, now);
  return current.estimatedDeliveryAt ? Math.max(0, Math.ceil((Date.parse(current.estimatedDeliveryAt) - now) / 60_000)) : null;
}

export function remainingChatMinutes(state, now = Date.now()) {
  const current = normalizeDeliveryState(state, now);
  return current.chatStartedAt ? Math.max(0, Math.ceil((CHAT_SESSION_MS - (now - Date.parse(current.chatStartedAt))) / 60_000)) : 0;
}

export function recordProactiveMessage(state, now = Date.now()) {
  const current = normalizeDeliveryState(state, now);
  if (!canUseDeliveryChat(current, now) || current.proactiveMessageCount >= MAX_PROACTIVE_MESSAGES) return { state: current, recorded: false };
  return { state: { ...current, proactiveMessageCount: current.proactiveMessageCount + 1 }, recorded: true };
}
