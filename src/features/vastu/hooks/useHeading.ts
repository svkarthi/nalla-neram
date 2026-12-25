import * as Location from 'expo-location';
import { DeviceMotion, Magnetometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { displayHeading, headingFromMagnetometer, smoothHeading } from '../utils/heading';

/**
 * `fused`: the phone's own tilt-compensated compass (true north).
 * `magnetometer`: raw sensor, only correct with the phone held flat.
 */
export type HeadingSource = 'fused' | 'magnetometer';

type Result = {
  /** Smoothed heading in degrees, or `null` until the first reading. */
  heading: number | null;
  source: HeadingSource | null;
  /** 0 (uncalibrated) to 3 (high) for the fused source; `null` otherwise. */
  accuracy: number | null;
  /** `false` once we know there is no usable compass sensor. */
  available: boolean | null;
};

/**
 * Live compass heading. Prefers the operating system's fused heading (needs the
 * location permission, gives true north and works at any tilt) and falls back
 * to the raw magnetometer, corrected by `declination`, when that is unavailable.
 */
export function useHeading(enabled: boolean, declination: number, retryKey = 0): Result {
  const [raw, setRaw] = useState<number | null>(null);
  const [source, setSource] = useState<HeadingSource | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [rotation, setRotation] = useState(0);
  const smoothed = useRef<number | null>(null);

  // Both Android heading sources use the sensor's natural axes. A window
  // resize alone (e.g. split screen) says nothing about the display rotation.
  useEffect(() => {
    if (!enabled || Platform.OS !== 'android') return;
    try {
      DeviceMotion.setUpdateInterval(200);
      const sub = DeviceMotion.addListener(({ orientation }) => setRotation(orientation));
      return () => sub.remove();
    } catch {
      // Keep the last known orientation if motion events are unavailable.
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let remove: (() => void) | undefined;
    smoothed.current = null;

    const push = (degrees: number, alpha: number) => {
      smoothed.current = smoothHeading(smoothed.current, degrees, alpha);
      setRaw(smoothed.current);
    };

    const startMagnetometer = async () => {
      try {
        if (!(await Magnetometer.isAvailableAsync())) {
          if (!cancelled) setAvailable(false);
          return;
        }
        if (cancelled) return;
        setAvailable(true);
        setSource('magnetometer');
        setAccuracy(null);
        Magnetometer.setUpdateInterval(80);
        const sub = Magnetometer.addListener(({ x, y }) => push(headingFromMagnetometer(x, y), 0.2));
        remove = () => sub.remove();
      } catch {
        if (!cancelled) setAvailable(false);
      }
    };

    const start = async () => {
      try {
        let permission = await Location.getForegroundPermissionsAsync();
        if (cancelled) return;
        if (!permission.granted && permission.status === Location.PermissionStatus.UNDETERMINED) {
          permission = await Location.requestForegroundPermissionsAsync();
        }
        if (cancelled) return;
        if (permission.granted) {
          const sub = await Location.watchHeadingAsync((h) => {
            // trueHeading is -1 when the OS cannot work it out; fall back to magnetic.
            const degrees = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
            setAccuracy(h.accuracy);
            push(degrees, 0.3);
          });
          if (cancelled) {
            sub.remove();
            return;
          }
          setAvailable(true);
          setSource('fused');
          remove = () => sub.remove();
          return;
        }
      } catch {
        /* fall through to the raw magnetometer */
      }
      await startMagnetometer();
    };

    void start();
    return () => {
      cancelled = true;
      remove?.();
      smoothed.current = null;
    };
  }, [enabled, retryKey]);

  return {
    heading: displayHeading(raw, rotation, source === 'magnetometer' ? declination : 0),
    source,
    accuracy,
    available,
  };
}
