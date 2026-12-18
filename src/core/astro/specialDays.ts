import type { Interval } from './intervals';
import { isKarinaal } from './karinaal';
import { daySummary, nakshatraIndexAt, rashiAt, tithiIndexAt, tithiSpans, type DaySummary } from './panchang';
import { sunTimes } from './sunrise';
import { addDays, julianDay } from './time';

export type SpecialId =
  | 'tamilNewYear'
  | 'pongal'
  | 'mattuPongal'
  | 'thaiPoosam'
  | 'mahaShivaratri'
  | 'panguniUthiram'
  | 'aadiPerukku'
  | 'navarathri'
  | 'saraswatiPooja'
  | 'vijayadashami'
  | 'deepavali'
  | 'vaikuntaEkadashi'
  | 'arudraDarisanam'
  | 'soorasamharam'
  | 'ramaNavami'
  | 'chitraPournami'
  | 'akshayaTritiya'
  | 'vaikasiVisakam'
  | 'aadiPooram'
  | 'krishnaJayanthi'
  | 'maasiMagam'
  | 'aadiAmavasai'
  | 'thaiAmavasai'
  | 'mahalayaAmavasai'
  | 'hanumanJayanthi'
  | 'pournami'
  | 'amavasai'
  | 'ekadashi'
  | 'pradosham'
  | 'sankashti'
  | 'vinayakaChaturthi'
  | 'shashti'
  | 'karthigai'
  | 'karthigaiDeepam'
  | 'karinaal';

export type SpecialDay = { id: SpecialId; window?: Interval };

const MIN = 60_000;
const HOUR = 60 * MIN;
const PRADOSHAM_LENGTH_MIN = 144; // 2 h 24 min, three muhurtas after sunset
const TRAYODASHI = [12, 27];
const KRITTIKA = 2;
const THIRUVATHIRAI = 5;
const POOSAM = 7;
const MAGAM = 9;
const POORAM = 10;
const UTHIRAM = 11;
const VISAKAM = 15;
const MOOLAM = 18;
const KARTHIGAI_MONTH = 7;

const at = (ms: number) => new Date(ms);

/** True when Trayodashi is present at some time in the 2 h 24 min after `sunset`. A tithi lasts about a day, so the two ends are enough. */
function trayodashiPresent(sunset: number): boolean {
  return (
    TRAYODASHI.includes(tithiIndexAt(at(sunset))) ||
    TRAYODASHI.includes(tithiIndexAt(at(sunset + PRADOSHAM_LENGTH_MIN * MIN)))
  );
}

/** How much of the 2 h 24 min after `sunset` has Trayodashi. */
function trayodashiOverlap(sunset: number): number {
  if (!trayodashiPresent(sunset)) return 0;
  const end = sunset + PRADOSHAM_LENGTH_MIN * MIN;
  let overlap = 0;
  let cursor = sunset;
  for (const span of tithiSpans(at(sunset), at(end))) {
    const stop = Math.min(span.end.getTime(), end);
    if (TRAYODASHI.includes(span.index)) overlap += Math.max(0, stop - cursor);
    cursor = Math.max(cursor, stop);
  }
  return overlap;
}

/**
 * True when a Shukla Paksha day (`tithi` 0..14) belongs to the regular (non-Adhika)
 * lunar month whose preceding New Moon has the Sun in `prevRashi` and next New Moon
 * has the Sun in `(prevRashi + 1) % 12`.
 */
function isRegularLunarShukla(noonMs: number, tithi: number, prevRashi: number): boolean {
  if (tithi < 0 || tithi > 14) return false;
  const approxPrevAmavasaiJd = julianDay(at(noonMs - (tithi + 0.5) * 24 * HOUR));
  const approxNextAmavasaiJd = julianDay(at(noonMs + (29.5 - tithi) * 24 * HOUR));
  return rashiAt(approxPrevAmavasaiJd) === prevRashi && rashiAt(approxNextAmavasaiJd) === (prevRashi + 1) % 12;
}

function poosamNearFullMoon({ sunrise, sunset }: DaySummary): boolean {
  const daylight = +sunset - +sunrise;
  const noon = at(+sunrise + daylight / 2);
  const tithi = tithiIndexAt(noon);
  if (tithi < 13 || tithi > 15) return false;
  if (nakshatraIndexAt(noon) === POOSAM || nakshatraIndexAt(at(+sunrise + daylight * 0.7)) === POOSAM) return true;
  // A short Poosam may start after aparahna and end before the next noon.
  return tithiIndexAt(sunset) === 14 && nakshatraIndexAt(sunset) === POOSAM &&
    nakshatraIndexAt(at(+noon + 24 * HOUR)) !== POOSAM;
}

// When Thai contains two qualifying transits, prefer Poosam at sunrise.
// Break ties by the earlier date, independent of which month is displayed.
function isThaiPoosam(p: DaySummary): boolean {
  if (p.tamil.month !== 9 || !poosamNearFullMoon(p)) return false;
  const atRise = nakshatraIndexAt(p.sunrise) === POOSAM;
  for (let offset = 1 - p.tamil.day; offset <= (atRise ? -1 : 32 - p.tamil.day); offset++) {
    if (offset === 0) continue;
    const other = daySummary(addDays(p.date, offset), p.place);
    if (other.tamil.month !== 9 || !poosamNearFullMoon(other)) continue;
    const otherAtRise = nakshatraIndexAt(other.sunrise) === POOSAM;
    if (otherAtRise !== atRise ? otherAtRise : offset < 0) return false;
  }
  return true;
}

function isMahaShivaratri(p: DaySummary): boolean {
  if (p.tamil.month !== 10) return false;
  const evening = tithiIndexAt(p.sunset);
  if (evening !== 27 && evening !== 28) return false;
  const nextRise = sunTimes(addDays(p.date, 1), p.place).sunrise;
  const atNishita = tithiIndexAt(at((+p.sunset + +nextRise) / 2)) === 28;
  // A short Chaturdashi can fall between consecutive night midpoints.
  // Use its sunset in that case, without repeating the previous night's observance.
  if (!atNishita && evening !== 28) return false;
  const previous = daySummary(addDays(p.date, -1), p.place);
  return previous.tamil.month !== 10 || tithiIndexAt(at((+previous.sunset + +p.sunrise) / 2)) !== 28;
}

const isAshwinShukla = (noonMs: number, tithi: number) => isRegularLunarShukla(noonMs, tithi, 5);

/**
 * Observance days and major annual Tamil festivals, found from the solar date
 * and the tithi or nakshatra at the time of day each one is reckoned by.
 */
export function specialDays(p: DaySummary): SpecialDay[] {
  const sunset = p.sunset.getTime();
  const sunrise = p.sunrise.getTime();
  const noonMs = (sunrise + sunset) / 2;
  const noon = at(noonMs);
  const aparahna = at(sunrise + 0.7 * (sunset - sunrise));
  const arunodaya = at(sunrise - 60 * MIN);
  const midnight = at(sunset + 6 * HOUR);
  const found: SpecialDay[] = [];

  const aparahnaTithi = tithiIndexAt(aparahna);
  const noonTithi = tithiIndexAt(noon);
  const sunriseTithi = tithiIndexAt(p.sunrise);
  const arunodayaTithi = tithiIndexAt(arunodaya);
  const midnightTithi = tithiIndexAt(midnight);

  // --- Major Annual Tamil Solar Festivals ---
  if (p.tamil.month === 0 && p.tamil.day === 1) found.push({ id: 'tamilNewYear' });
  if (p.tamil.month === 9 && p.tamil.day === 1) found.push({ id: 'pongal' });
  if (p.tamil.month === 9 && p.tamil.day === 2) found.push({ id: 'mattuPongal' });
  if (p.tamil.month === 3 && p.tamil.day === 18) found.push({ id: 'aadiPerukku' });

  // --- Major Annual Lunar / Star Festivals ---
  if (isThaiPoosam(p)) found.push({ id: 'thaiPoosam' });

  // Panguni Uthiram: Uthiram nakshatra around Pournami in Panguni (month 11).
  if (
    p.tamil.month === 11 &&
    (nakshatraIndexAt(noon) === UTHIRAM || nakshatraIndexAt(aparahna) === UTHIRAM) &&
    (noonTithi === 13 || noonTithi === 14 || noonTithi === 15)
  ) {
    found.push({ id: 'panguniUthiram' });
  }

  if (isMahaShivaratri(p)) found.push({ id: 'mahaShivaratri' });

  // Navarathri (days 1-8), Saraswati / Ayudha Pooja (Navami), Vijayadashami (Dashami).
  if (isAshwinShukla(noonMs, aparahnaTithi)) {
    if (aparahnaTithi >= 0 && aparahnaTithi <= 7) {
      found.push({ id: 'navarathri' });
    } else if (aparahnaTithi === 8) {
      found.push({ id: 'saraswatiPooja' });
    } else if (aparahnaTithi === 9) {
      found.push({ id: 'vijayadashami' });
    }
  } else if (isAshwinShukla(noonMs, noonTithi)) {
    if (noonTithi === 8) found.push({ id: 'saraswatiPooja' });
    else if (noonTithi === 9) found.push({ id: 'vijayadashami' });
  }

  // Deepavali (Tamil Nadu Naraka Chaturdashi): Krishna Chaturdashi (28) at Arunodaya
  // (or sunrise/noon if Kshaya Chaturdashi) when the Sun at the upcoming New Moon is in Thulam (rashi 6 = Aippasi).
  const nextArunodayaTithi = tithiIndexAt(at(arunodaya.getTime() + 24 * HOUR));
  const deepavaliMatch = arunodayaTithi === 28 || (noonTithi === 28 && nextArunodayaTithi !== 28);
  if (deepavaliMatch) {
    const upcomingNewMoonRashi = rashiAt(julianDay(at(sunrise + 36 * HOUR)));
    const prevDayArunodaya = tithiIndexAt(at(arunodaya.getTime() - 24 * HOUR));
    if (upcomingNewMoonRashi === 6 && prevDayArunodaya !== 28) {
      found.push({ id: 'deepavali' });
    }
  }

  // Rama Navami: Chaitra Shukla Navami (tithi 8 at midday, prev New Moon in Meena 11).
  if (noonTithi === 8 && isRegularLunarShukla(noonMs, noonTithi, 11)) {
    const prevNoonTithi = tithiIndexAt(at(noonMs - 24 * HOUR));
    if (prevNoonTithi !== 8) found.push({ id: 'ramaNavami' });
  }

  // Akshaya Tritiya: Vaishakha Shukla Tritiya (tithi 2 at midday/sunrise, prev New Moon in Mesha 0).
  const akshayaTithi = sunriseTithi === 2 ? sunriseTithi : noonTithi === 2 ? noonTithi : -1;
  if (akshayaTithi === 2 && isRegularLunarShukla(noonMs, 2, 0)) {
    const prevSunriseTithi = tithiIndexAt(at(sunrise - 24 * HOUR));
    const prevNoonTithi = tithiIndexAt(at(noonMs - 24 * HOUR));
    if (prevSunriseTithi !== 2 && prevNoonTithi !== 2) found.push({ id: 'akshayaTritiya' });
  }

  // Chitra Pournami: Pournami (aparahna tithi 14) in Chithirai (month 0).
  if (p.tamil.month === 0 && aparahnaTithi === 14) {
    found.push({ id: 'chitraPournami' });
  }

  // Vaikasi Visakam: Visakam nakshatra in Vaikasi (month 1) around Pournami (tithi 12..16).
  if (
    p.tamil.month === 1 &&
    (nakshatraIndexAt(noon) === VISAKAM || nakshatraIndexAt(aparahna) === VISAKAM) &&
    noonTithi >= 12 &&
    noonTithi <= 16
  ) {
    const prevNoonStar = nakshatraIndexAt(at(noonMs - 24 * HOUR));
    const prevAparahnaStar = nakshatraIndexAt(at(aparahna.getTime() - 24 * HOUR));
    if (prevNoonStar !== VISAKAM && prevAparahnaStar !== VISAKAM) found.push({ id: 'vaikasiVisakam' });
  }

  // Aadi Pooram: Shravana Shukla Paksha Pooram nakshatra in Aadi (month 3).
  if (
    p.tamil.month === 3 &&
    isRegularLunarShukla(noonMs, noonTithi, 3) &&
    (nakshatraIndexAt(noon) === POORAM || nakshatraIndexAt(aparahna) === POORAM)
  ) {
    const prevNoonStar = nakshatraIndexAt(at(noonMs - 24 * HOUR));
    const prevAparahnaStar = nakshatraIndexAt(at(aparahna.getTime() - 24 * HOUR));
    if (prevNoonStar !== POORAM && prevAparahnaStar !== POORAM) found.push({ id: 'aadiPooram' });
  }

  // Krishna Jayanthi (Gokulashtami): Krishna Ashtami (22) at midnight (or aparahna if ending before midnight) in Aavani (month 4).
  const nextMidnightTithi = tithiIndexAt(at(midnight.getTime() + 24 * HOUR));
  if (p.tamil.month === 4 && (midnightTithi === 22 || (aparahnaTithi === 22 && nextMidnightTithi !== 22))) {
    const prevMidnightTithi = tithiIndexAt(at(midnight.getTime() - 24 * HOUR));
    const prevAparahnaTithi = tithiIndexAt(at(aparahna.getTime() - 24 * HOUR));
    if (prevMidnightTithi !== 22 && prevAparahnaTithi !== 22) found.push({ id: 'krishnaJayanthi' });
  }

  // Soorasamharam (Kanda Shashti): Kartika Shukla Shashti (tithi 5 at aparahna, prev New Moon in Thulam 6).
  if (aparahnaTithi === 5 && isRegularLunarShukla(noonMs, 5, 6)) {
    const prevAparahnaTithi = tithiIndexAt(at(aparahna.getTime() - 24 * HOUR));
    if (prevAparahnaTithi !== 5) found.push({ id: 'soorasamharam' });
  }

  // Vaikunta Ekadashi (Sorgavaasal Thirappu): Shukla Ekadashi (10) in Margazhi (month 8), including Kshaya Ekadashi.
  const nextSunriseTithi = tithiIndexAt(at(sunrise + 24 * HOUR));
  if (
    p.tamil.month === 8 &&
    (sunriseTithi === 10 || (noonTithi === 10 && nextSunriseTithi !== 10))
  ) {
    const prevSunriseTithi = tithiIndexAt(at(sunrise - 24 * HOUR));
    if (prevSunriseTithi !== 10) found.push({ id: 'vaikuntaEkadashi' });
  }

  // Arudra Darisanam: Thiruvathirai nakshatra around Pournami in Margazhi (month 8).
  if (
    p.tamil.month === 8 &&
    (nakshatraIndexAt(p.sunrise) === THIRUVATHIRAI || nakshatraIndexAt(noon) === THIRUVATHIRAI) &&
    (noonTithi === 13 || noonTithi === 14 || noonTithi === 15)
  ) {
    const prevSunriseStar = nakshatraIndexAt(at(sunrise - 24 * HOUR));
    const prevNoonStar = nakshatraIndexAt(at(noonMs - 24 * HOUR));
    if (prevSunriseStar !== THIRUVATHIRAI && prevNoonStar !== THIRUVATHIRAI) found.push({ id: 'arudraDarisanam' });
  }

  // Hanuman Jayanthi (Tamil Margazhi Moolam): Moolam nakshatra around Amavasai in Margazhi (month 8).
  if (
    p.tamil.month === 8 &&
    (nakshatraIndexAt(p.sunrise) === MOOLAM || nakshatraIndexAt(noon) === MOOLAM) &&
    (noonTithi === 28 || noonTithi === 29 || noonTithi === 0)
  ) {
    const prevSunriseStar = nakshatraIndexAt(at(sunrise - 24 * HOUR));
    const prevNoonStar = nakshatraIndexAt(at(noonMs - 24 * HOUR));
    if (prevSunriseStar !== MOOLAM && prevNoonStar !== MOOLAM) found.push({ id: 'hanumanJayanthi' });
  }

  // Maasi Magam: Magam nakshatra around Pournami in Maasi (month 10).
  if (
    p.tamil.month === 10 &&
    (nakshatraIndexAt(noon) === MAGAM || nakshatraIndexAt(aparahna) === MAGAM) &&
    (noonTithi === 13 || noonTithi === 14 || noonTithi === 15)
  ) {
    const prevNoonStar = nakshatraIndexAt(at(noonMs - 24 * HOUR));
    const prevAparahnaStar = nakshatraIndexAt(at(aparahna.getTime() - 24 * HOUR));
    if (prevNoonStar !== MAGAM && prevAparahnaStar !== MAGAM) found.push({ id: 'maasiMagam' });
  }

  // Sacred Amavasai highlights: Aadi (3), Mahalaya / Purattasi (5), Thai (9).
  if (aparahnaTithi === 29) {
    if (p.tamil.month === 3) found.push({ id: 'aadiAmavasai' });
    else if (p.tamil.month === 5) found.push({ id: 'mahalayaAmavasai' });
    else if (p.tamil.month === 9) found.push({ id: 'thaiAmavasai' });
  }

  // --- Monthly Observance Days ---
  if (aparahnaTithi === 14) found.push({ id: 'pournami' });
  if (aparahnaTithi === 29) found.push({ id: 'amavasai' });
  // Ekadashi: tithi 10 (Shukla) or 25 (Krishna) prevailing at sunrise or midday.
  if (sunriseTithi === 10 || sunriseTithi === 25 || (sunriseTithi !== 9 && sunriseTithi !== 24 && (noonTithi === 10 || noonTithi === 25))) {
    found.push({ id: 'ekadashi' });
  }

  // Neighbouring evenings only matter when this one has Trayodashi too.
  const today = trayodashiOverlap(sunset);
  const before = today > 0 ? trayodashiOverlap(sunset - 24 * HOUR) : 0;
  const after = today > 0 ? trayodashiOverlap(sunset + 24 * HOUR) : 0;
  if (today > 0 && today > before && today >= after) {
    found.push({ id: 'pradosham', window: { start: sunset, end: sunset + PRADOSHAM_LENGTH_MIN * MIN } });
  }

  // Waning Chaturthi (index 18) during roughly 2-4 hours after sunset.
  if (tithiIndexAt(at(sunset + 120 * MIN)) === 18 || tithiIndexAt(at(sunset + 240 * MIN)) === 18) {
    found.push({ id: 'sankashti', window: { start: sunset + 120 * MIN, end: sunset + 240 * MIN } });
  }

  const prevNoonTithi = tithiIndexAt(at(noonMs - 24 * HOUR));
  if (noonTithi === 3 || (sunriseTithi === 3 && prevNoonTithi !== 3)) {
    found.push({ id: 'vinayakaChaturthi' });
  }
  if (noonTithi === 5 || (sunriseTithi === 5 && prevNoonTithi !== 5)) {
    found.push({ id: 'shashti' });
  }

  const pradoshaEnd = sunset + PRADOSHAM_LENGTH_MIN * MIN;
  if (nakshatraIndexAt(p.sunset) === KRITTIKA || nakshatraIndexAt(at(pradoshaEnd)) === KRITTIKA) {
    const prevPradoshaEnd = pradoshaEnd - 24 * HOUR;
    const prevHadKrittika =
      nakshatraIndexAt(at(sunset - 24 * HOUR)) === KRITTIKA || nakshatraIndexAt(at(prevPradoshaEnd)) === KRITTIKA;
    if (!prevHadKrittika) {
      found.push({ id: p.tamil.month === KARTHIGAI_MONTH ? 'karthigaiDeepam' : 'karthigai' });
    }
  }

  if (isKarinaal(p.tamil.month, p.tamil.day)) found.push({ id: 'karinaal' });
  return found;
}
