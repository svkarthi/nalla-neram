import { solarDeclinationAndEquationOfTime } from './ephemeris';
import { civilToUtcMidnight, julianDay, type CivilDate } from './time';

export type Place = {
  id: string;
  name: { ta: string; en: string };
  lat: number;
  lon: number;
  /** Standard offset fallback when zone data is unavailable. */
  timeZone?: string;
  utcOffsetMin: number;
};

const RAD = Math.PI / 180;
const ZENITH = 90.833; // sunrise/sunset with atmospheric refraction

/** Minutes after 0h UT of `date` for sunrise (rising) or sunset, refined once. */
function eventMinutesUtc(date: CivilDate, place: Place, rising: boolean) {
  const midnight = civilToUtcMidnight(date);
  let minutes = 720 - 4 * place.lon;
  let crossesHorizon = false;
  for (let i = 0; i < 3; i++) {
    const jd = julianDay(new Date(midnight + minutes * 60_000));
    const { declination, eqTime } = solarDeclinationAndEquationOfTime(jd);
    const cosH =
      Math.cos(ZENITH * RAD) / (Math.cos(place.lat * RAD) * Math.cos(declination * RAD)) -
      Math.tan(place.lat * RAD) * Math.tan(declination * RAD);
    crossesHorizon = cosH > -1 && cosH < 1;
    const clamped = Math.max(-1, Math.min(1, cosH));
    const hourAngle = Math.acos(clamped) / RAD;
    const signed = rising ? hourAngle : -hourAngle;
    minutes = 720 - 4 * (place.lon + signed) - eqTime;
  }
  return { minutes, crossesHorizon };
}

export type SunTimes = {
  sunrise: Date;
  sunset: Date;
  /** False when the polar-day or polar-night fallback supplied either time. */
  hasSunriseAndSunset: boolean;
};

export function sunTimes(date: CivilDate, place: Place): SunTimes {
  const midnight = civilToUtcMidnight(date);
  const rise = eventMinutesUtc(date, place, true);
  const set = eventMinutesUtc(date, place, false);
  return {
    sunrise: new Date(midnight + rise.minutes * 60_000),
    sunset: new Date(midnight + set.minutes * 60_000),
    hasSunriseAndSunset: rise.crossesHorizon && set.crossesHorizon,
  };
}
