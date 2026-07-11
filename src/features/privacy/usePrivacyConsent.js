import { useCallback, useEffect, useRef, useState } from "react";
import { createEmotionEvent, createRecommendationRecord, grantConsent, normalizeConsent, normalizeEmotionEvents, normalizeRecommendationRecords, withdrawConsent } from "./privacyEngine.js";

export const CONSENT_STORAGE_KEY = "foodpet_privacy_consent_v1";
export const EMOTION_STORAGE_KEY = "foodpet_emotion_events_v1";
export const RECOMMENDATION_STORAGE_KEY = "foodpet_emotion_recommendations_v1";
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; } };

export function usePrivacyConsent() {
  const [consent, setConsent] = useState(() => normalizeConsent(read(CONSENT_STORAGE_KEY, null)));
  const [emotionEvents, setEmotionEvents] = useState(() => normalizeEmotionEvents(read(EMOTION_STORAGE_KEY, [])));
  const [recommendations, setRecommendations] = useState(() => normalizeRecommendationRecords(read(RECOMMENDATION_STORAGE_KEY, [])));
  const [panelMode, setPanelMode] = useState(null); // consent | manage
  const consentRef = useRef(consent); const emotionRef = useRef(emotionEvents); const recommendationRef = useRef(recommendations);
  useEffect(() => { consentRef.current = consent; try { localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent)); } catch { /* noop */ } }, [consent]);
  useEffect(() => { emotionRef.current = emotionEvents; try { localStorage.setItem(EMOTION_STORAGE_KEY, JSON.stringify(emotionEvents)); } catch { /* noop */ } }, [emotionEvents]);
  useEffect(() => { recommendationRef.current = recommendations; try { localStorage.setItem(RECOMMENDATION_STORAGE_KEY, JSON.stringify(recommendations)); } catch { /* noop */ } }, [recommendations]);
  const allow = useCallback(() => { const next = grantConsent(); consentRef.current = next; setConsent(next); setPanelMode(null); return next; }, []);
  const withdraw = useCallback((deleteEmotionRecords = false) => { const next = withdrawConsent(consentRef.current); consentRef.current = next; setConsent(next); if (deleteEmotionRecords) { emotionRef.current = []; setEmotionEvents([]); recommendationRef.current = []; setRecommendations([]); } return next; }, []);
  const recordEmotion = useCallback((emotion) => { const event = createEmotionEvent(emotion, consentRef.current); if (!event) { setPanelMode("consent"); return null; } const next = normalizeEmotionEvents([...emotionRef.current, event]); emotionRef.current = next; setEmotionEvents(next); return event; }, []);
  const recordRecommendation = useCallback((ids) => { const record = createRecommendationRecord(ids, consentRef.current); if (!record) return null; const next = normalizeRecommendationRecords([...recommendationRef.current, record]); recommendationRef.current = next; setRecommendations(next); return record; }, []);
  const clearEmotion = useCallback(() => { emotionRef.current = []; setEmotionEvents([]); }, []);
  const clearRecommendations = useCallback(() => { recommendationRef.current = []; setRecommendations([]); }, []);
  return { consent, emotionEvents, recommendations, panelMode, setPanelMode, allow, withdraw, recordEmotion, recordRecommendation, clearEmotion, clearRecommendations, active: consent.emotionPersonalizationConsent };
}
