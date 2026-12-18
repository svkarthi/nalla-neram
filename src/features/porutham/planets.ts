import { Body, Ecliptic, GeoVector, SearchGlobalSolarEclipse, SearchLunarEclipse } from 'astronomy-engine';
import { apparentAyanamsa, lahiriAyanamsa, siderealSun } from '@core/astro/ephemeris';
import { julianDay, normalize360 } from '@core/astro/time';

// Conservative convention: exclude the venue's entire civil date of each
// global eclipse maximum, even if the eclipse isn't visible locally.
export function eclipsePeaks(from: Date, until: Date) {
  const peaks: number[] = [];
  for (const search of [SearchGlobalSolarEclipse, SearchLunarEclipse]) {
    let cursor = new Date(+from - 86400000);
    while (cursor < until) {
      const peak = search(cursor).peak.date;
      if (peak >= until) break;
      if (peak >= from) peaks.push(+peak);
      cursor = new Date(+peak + 86400000);
    }
  }
  return peaks;
}

const longitude = (body: Body, at: Date) => Ecliptic(GeoVector(body, at, true)).elon;
const arc = (x: number) => normalize360(x + 180) - 180;

export function planetaryState(at: Date) {
  const jd = julianDay(at);
  const sun = siderealSun(jd);
  const ayanamsa = apparentAyanamsa(jd);
  const [mars, mercury, guru, venus, saturn] = [Body.Mars, Body.Mercury, Body.Jupiter, Body.Venus, Body.Saturn]
    .map(body => normalize360(longitude(body, at) - ayanamsa));
  const retrograde = arc(longitude(Body.Venus, new Date(+at + 1800000)) -
    longitude(Body.Venus, new Date(+at - 1800000))) < 0;
  // Mean lunar nodes, Meeus ch. 47.
  const t = (jd - 2451545) / 36525;
  const rahu = normalize360(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t - lahiriAyanamsa(jd));
  return {
    signs: [sun, mars, mercury, guru, venus, saturn, rahu, normalize360(rahu + 180)].map(x => Math.floor(x / 30)),
    guruAsta: Math.abs(arc(guru - sun)) <= 11,
    sukraAsta: Math.abs(arc(venus - sun)) <= (retrograde ? 8 : 10),
  };
}

// Fast combustion-only check for non-detailed mode (avoids computing Mars/Mercury/Saturn/Rahu).
export function combustionState(at: Date) {
  const jd = julianDay(at);
  const sun = siderealSun(jd);
  const ayanamsa = apparentAyanamsa(jd);
  const guru = normalize360(longitude(Body.Jupiter, at) - ayanamsa);
  const venus = normalize360(longitude(Body.Venus, at) - ayanamsa);
  const retrograde = arc(longitude(Body.Venus, new Date(+at + 1800000)) -
    longitude(Body.Venus, new Date(+at - 1800000))) < 0;
  return {
    guruAsta: Math.abs(arc(guru - sun)) <= 11,
    sukraAsta: Math.abs(arc(venus - sun)) <= (retrograde ? 8 : 10),
  };
}

// Locate sign and combustion changes to within a second, including retrograde motion.
export function planetaryCuts(start: number, end: number, detailed: boolean) {
  const key = (ms: number) => {
    if (!detailed) {
      const c = combustionState(new Date(ms));
      return String(c.guruAsta) + c.sukraAsta;
    }
    return JSON.stringify(planetaryState(new Date(ms)));
  };
  const cuts: number[] = [];
  function split(a: number, b: number, left: string, right: string) {
    if (left === right) return;
    if (b - a <= 1000) {
      cuts.push(Math.round((a + b) / 2));
      return;
    }
    const mid = Math.floor((a + b) / 2);
    const value = key(mid);
    split(a, mid, left, value);
    split(mid, b, value, right);
  }
  const step = detailed ? 3600000 : Math.max(1, end - start);
  let prev = key(start);
  for (let ms = start; ms < end; ms += step) {
    const next = Math.min(end, ms + step);
    const value = key(next);
    split(ms, next, prev, value);
    prev = value;
  }
  return cuts;
}

export function houseChecks(signs: number[], moon: number, lagna: number) {
  const house = (sign: number) => (sign - lagna + 12) % 12 + 1;
  const houses = [...signs, moon].map(house);
  const aspects = (sign: number, offsets: number[]) =>
    offsets.some(offset => [1, 7].includes(house(sign + offset - 1)));
  const [sun, mars, , , , saturn] = signs;
  return {
    seventh: houses.includes(7),
    eighth: houses.includes(8),
    aspect: aspects(mars, [4, 7, 8]) || aspects(saturn, [3, 7, 10]) || aspects(sun, [7]),
  };
}
