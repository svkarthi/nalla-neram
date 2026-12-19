import { NAKSHATRAS, RASHIS } from '../astro/names';
import type { Bilingual } from '../i18n';

/** "Nakshatra · Rashi" summary for the saved birth profile, or an empty string. */
export function formatProfileSummary(
  birthNakshatra: number | null,
  birthRashi: number | null,
  tr: (text: Bilingual) => string,
): string {
  return [
    birthNakshatra !== null ? tr(NAKSHATRAS[birthNakshatra]) : null,
    birthRashi !== null ? tr(RASHIS[birthRashi]) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
