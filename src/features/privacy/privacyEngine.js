export const CONSENT_VERSION = "1.0";
export const PERSONALIZATION_RETENTION_DAYS = 90;
export const RETENTION_MS = PERSONALIZATION_RETENTION_DAYS * 86_400_000;
export const ALLOWED_EMOTIONS = ["분노", "슬픔", "불안", "스트레스", "행복", "평온"];
export const EMPTY_CONSENT = Object.freeze({ consentVersion: CONSENT_VERSION, emotionPersonalizationConsent: false, consentedAt: null, withdrawnAt: null, retentionDays: PERSONALIZATION_RETENTION_DAYS });

const validIso = (v) => typeof v === "string" && Number.isFinite(Date.parse(v)) ? new Date(v).toISOString() : null;
export const expiresAtFor = (now) => new Date(Number(now) + RETENTION_MS).toISOString();

export function normalizeConsent(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value.consentVersion !== CONSENT_VERSION) return { ...EMPTY_CONSENT };
  const consentedAt = validIso(value.consentedAt);
  const withdrawnAt = validIso(value.withdrawnAt);
  const active = value.emotionPersonalizationConsent === true && Boolean(consentedAt) && !withdrawnAt;
  return { ...EMPTY_CONSENT, emotionPersonalizationConsent: active, consentedAt, withdrawnAt };
}

export function grantConsent(now = Date.now()) {
  return { ...EMPTY_CONSENT, emotionPersonalizationConsent: true, consentedAt: new Date(now).toISOString() };
}

export function withdrawConsent(state, now = Date.now()) {
  const current = normalizeConsent(state);
  return { ...current, emotionPersonalizationConsent: false, withdrawnAt: new Date(now).toISOString() };
}

export function createEmotionEvent(emotion, consent, { now = Date.now(), eventId } = {}) {
  if (!normalizeConsent(consent).emotionPersonalizationConsent || !ALLOWED_EMOTIONS.includes(emotion)) return null;
  return { eventId: eventId || `emotion-${now}`, eventType: "emotion_context", emotion, createdAt: new Date(now).toISOString(), expiresAt: expiresAtFor(now), source: "manual_selection", usedFor: ["food_recommendation"] };
}

export function createRecommendationRecord(menuIds, consent, { now = Date.now(), recommendationId } = {}) {
  if (!normalizeConsent(consent).emotionPersonalizationConsent) return null;
  const ids = Array.isArray(menuIds) ? [...new Set(menuIds.filter((id) => typeof id === "string" || typeof id === "number").map(String))].slice(0, 3) : [];
  return { recommendationId: recommendationId || `recommendation-${now}`, createdAt: new Date(now).toISOString(), expiresAt: expiresAtFor(now), emotionUsed: true, selectedMenuIds: ids };
}

function normalizeExpiring(value, idKey, validate, now = Date.now()) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.filter((item) => {
    if (!item || typeof item[idKey] !== "string" || seen.has(item[idKey]) || !validate(item)) return false;
    const expires = validIso(item.expiresAt); if (!expires || Date.parse(expires) <= now) return false;
    seen.add(item[idKey]); return true;
  }).map((item) => ({ ...item }));
}

export const normalizeEmotionEvents = (value, now = Date.now()) => normalizeExpiring(value, "eventId", (item) => item.eventType === "emotion_context" && ALLOWED_EMOTIONS.includes(item.emotion) && Boolean(validIso(item.createdAt)) && item.source === "manual_selection" && Array.isArray(item.usedFor) && item.usedFor.includes("food_recommendation"), now)
  .map((item) => ({ eventId: item.eventId, eventType: "emotion_context", emotion: item.emotion, createdAt: validIso(item.createdAt), expiresAt: validIso(item.expiresAt), source: "manual_selection", usedFor: ["food_recommendation"] }));

export const normalizeRecommendationRecords = (value, now = Date.now()) => normalizeExpiring(value, "recommendationId", (item) => item.emotionUsed === true && Boolean(validIso(item.createdAt)), now)
  .map((item) => ({ recommendationId: item.recommendationId, createdAt: validIso(item.createdAt), expiresAt: validIso(item.expiresAt), emotionUsed: true, selectedMenuIds: Array.isArray(item.selectedMenuIds) ? [...new Set(item.selectedMenuIds.map(String))].slice(0, 3) : [] }));

export const emotionForPersonalization = (mood, consent) => normalizeConsent(consent).emotionPersonalizationConsent && ALLOWED_EMOTIONS.includes(mood) ? mood : null;
