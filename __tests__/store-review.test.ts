import { configureStore } from '@reduxjs/toolkit';

import settings, { markReviewPrompted, recordVisitDay } from '../src/core/store/settingsSlice';
import {
  REVIEW_COOLDOWN_MS,
  REVIEW_MIN_VISIT_DAYS,
  localDateKey,
  shouldPromptForReview,
} from '../src/core/utils/storeReview';

describe('store review eligibility and visit tracking', () => {
  it('formats local date keys consistently', () => {
    expect(localDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(localDateKey(new Date(2026, 11, 30))).toBe('2026-12-30');
  });

  it('requires at least 5 distinct visit days before prompting', () => {
    expect(shouldPromptForReview(0, null)).toBe(false);
    expect(shouldPromptForReview(REVIEW_MIN_VISIT_DAYS - 1, null)).toBe(false);
    expect(shouldPromptForReview(REVIEW_MIN_VISIT_DAYS, null)).toBe(true);
  });

  it('enforces the 90-day cooldown after prompting', () => {
    const now = 1_800_000_000_000;
    expect(shouldPromptForReview(10, now - REVIEW_COOLDOWN_MS + 1000, now)).toBe(false);
    expect(shouldPromptForReview(10, now - REVIEW_COOLDOWN_MS, now)).toBe(true);
  });

  it('counts each distinct calendar day only once in settingsSlice', () => {
    const s = configureStore({ reducer: { settings } });
    s.dispatch(recordVisitDay('2026-12-26'));
    s.dispatch(recordVisitDay('2026-12-26')); // duplicate same day
    s.dispatch(recordVisitDay('2026-12-27'));
    s.dispatch(recordVisitDay('2026-12-28'));
    s.dispatch(recordVisitDay('2026-12-29'));
    s.dispatch(recordVisitDay('2026-12-30'));

    expect(s.getState().settings.reviewVisitDays).toBe(5);
    expect(s.getState().settings.lastVisitDate).toBe('2026-12-30');

    const promptedAt = 1_800_000_000_000;
    s.dispatch(markReviewPrompted(promptedAt));
    expect(s.getState().settings.lastReviewPromptAt).toBe(promptedAt);
  });
});
