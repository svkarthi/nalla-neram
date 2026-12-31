import * as StoreReview from 'expo-store-review';
import { Linking, Platform } from 'react-native';

export const PLAY_STORE_PACKAGE = 'com.svkarthi.nallaneram';
export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE}`;
export const PLAY_STORE_MARKET_URI = `market://details?id=${PLAY_STORE_PACKAGE}`;

/** Minimum distinct active days before quietly invoking the native Google Play In-App Review sheet. */
export const REVIEW_MIN_VISIT_DAYS = 2;
/** Minimum cooldown (90 days) between automatic In-App Review prompts. */
export const REVIEW_COOLDOWN_MS = 90 * 24 * 60 * 60 * 1000;

/** Returns YYYY-MM-DD in local time for distinct-day visit counting. */
export function localDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Policy-compliant eligibility check:
 * - Only after at least `REVIEW_MIN_VISIT_DAYS` distinct active days.
 * - Never more than once every 90 days.
 * - Never pre-fills or gates ratings.
 */
export function shouldPromptForReview(
  visitDays: number,
  lastPromptedAt: number | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (visitDays < REVIEW_MIN_VISIT_DAYS) return false;
  if (lastPromptedAt != null && nowMs - lastPromptedAt < REVIEW_COOLDOWN_MS) return false;
  return true;
}

/**
 * Quietly requests the native Google Play / App Store In-App Review sheet.
 * Safe no-op on web or devices where Play Services review is unavailable.
 */
export async function requestNativeReview(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const available = await StoreReview.isAvailableAsync();
    if (!available) return false;
    await StoreReview.requestReview();
    return true;
  } catch {
    return false;
  }
}

/** Opens the Google Play Store listing directly (used by the Settings "Rate on Google Play" button). */
export async function openPlayStoreListing(): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      const canOpenMarket = await Linking.canOpenURL(PLAY_STORE_MARKET_URI);
      if (canOpenMarket) {
        await Linking.openURL(PLAY_STORE_MARKET_URI);
        return;
      }
    } catch {
      // Fall through to HTTPS URL
    }
  }
  await Linking.openURL(PLAY_STORE_URL);
}
