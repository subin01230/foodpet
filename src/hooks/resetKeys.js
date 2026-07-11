import { DAILY_CHECK_IN_STORAGE_KEY } from "../features/dailyCheckIn/useDailyCheckIn.js";
import { DELIVERY_STORAGE_KEY } from "../features/deliveryChat/useDeliveryChat.js";
import { FEEDBACK_AWARDED_ORDERS_KEY, FEEDBACK_STORAGE_KEY, FEEDBACK_XP_LEDGER_KEY } from "../features/postDeliveryFeedback/usePostDeliveryFeedback.js";
import { CONSENT_STORAGE_KEY, EMOTION_STORAGE_KEY, RECOMMENDATION_STORAGE_KEY } from "../features/privacy/usePrivacyConsent.js";

export const RESET_KEYS = [
  "pet_allergies",
  "pet_rewards_v1",
  "pet_coupons",
  DAILY_CHECK_IN_STORAGE_KEY,
  DELIVERY_STORAGE_KEY,
  FEEDBACK_STORAGE_KEY,
  FEEDBACK_XP_LEDGER_KEY,
  FEEDBACK_AWARDED_ORDERS_KEY,
  CONSENT_STORAGE_KEY,
  EMOTION_STORAGE_KEY,
  RECOMMENDATION_STORAGE_KEY,
  "foodpet_roomDecor_v3",
  "foodpet_roomDecor_v2",
  "foodpet_userProfile_v1",
];
