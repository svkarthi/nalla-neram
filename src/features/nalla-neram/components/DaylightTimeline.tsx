import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Interval } from '@core/astro/intervals';
import type { Place } from '@core/astro/sunrise';
import { formatClock } from '@core/astro/time';
import { AppText, Card } from '@core/components/ui';
import { colors as defaultColors, spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { NallaNeramDay } from '../logic';

type Props = {
  day: NallaNeramDay;
  place: Place;
  /** Current timestamp in ms when viewing today, or `null` for other dates. */
  nowMs: number | null;
};

type Segment = { leftPct: number; widthPct: number; color: string; key: string };

function clipToSpan(interval: Interval, start: number, end: number): { leftPct: number; widthPct: number } | null {
  const s = Math.max(interval.start, start);
  const e = Math.min(interval.end, end);
  if (e <= s || end <= start) return null;
  const total = end - start;
  return {
    leftPct: ((s - start) / total) * 100,
    widthPct: Math.max(1.2, ((e - s) / total) * 100),
  };
}

/**
 * Compact sunrise-to-sunset horizontal bar showing good windows (green),
 * Rahu / Yamagandam / Kuligai avoid blocks (red), and a live "now" marker.
 */
export default function DaylightTimeline({ day, place, nowMs }: Props) {
  const { t } = useTranslation('nallaNeram');
  const { colors } = useTheme();
  const start = day.panchang.sunrise.getTime();
  const end = day.panchang.sunset.getTime();
  const total = end - start;
  if (total <= 0) return null;

  // F3: Show ONLY displayed Nalla Neram slots as primary green; favourable Horai is distinct!
  const goodIntervals: Interval[] = [
    ...(day.calendarNallaNeram.morning ? [day.calendarNallaNeram.morning] : []),
    ...(day.calendarNallaNeram.evening ? [day.calendarNallaNeram.evening] : []),
  ];
  const avoidIntervals: { key: string; interval: Interval; color: string }[] = [
    { key: 'rahu', interval: day.rahu, color: colors.bad },
    { key: 'yama', interval: day.yama, color: colors.timelineYama },
    { key: 'kuligai', interval: day.kuligai, color: colors.timelineKuligai },
  ];

  const goodSegments: Segment[] = goodIntervals
    .map((w, idx) => {
      const c = clipToSpan(w, start, end);
      return c ? { ...c, color: colors.good, key: `g-${idx}-${w.start}` } : null;
    })
    .filter((s): s is Segment => s !== null);

  const avoidSegments: Segment[] = avoidIntervals
    .map(({ key, interval, color }) => {
      const c = clipToSpan(interval, start, end);
      return c ? { ...c, color, key: `a-${key}` } : null;
    })
    .filter((s): s is Segment => s !== null);

  const nowPct =
    nowMs !== null && nowMs >= start && nowMs <= end ? ((nowMs - start) / total) * 100 : null;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="weather-sunny" size={16} color={colors.primary} />
        <AppText bold size={13} color={colors.primaryDark} style={styles.flex}>
          {t('timeline.title')}
        </AppText>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.good }]} />
            <AppText size={12} style={{ flexShrink: 1 }} color={colors.muted}>
              {t('timeline.good')}
            </AppText>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.bad }]} />
            <AppText size={12} style={{ flexShrink: 1 }} color={colors.muted}>
              {t('timeline.avoid')}
            </AppText>
          </View>
          {nowPct !== null ? (
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: colors.primaryDark }]} />
              <AppText size={12} style={{ flexShrink: 1 }} bold color={colors.primaryDark}>
                {t('timeline.now')}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.trackWrap} accessible accessibilityLabel={t('timeline.title')}>
        <View style={styles.track}>
          {goodSegments.map((seg) => (
            <View
              key={seg.key}
              style={[
                styles.segment,
                { left: `${seg.leftPct}%`, width: `${seg.widthPct}%`, backgroundColor: seg.color },
              ]}
            />
          ))}
          {avoidSegments.map((seg) => (
            <View
              key={seg.key}
              style={[
                styles.segment,
                { left: `${seg.leftPct}%`, width: `${seg.widthPct}%`, backgroundColor: seg.color },
              ]}
            />
          ))}
        </View>
        {nowPct !== null ? (
          <View pointerEvents="none" style={[styles.nowPin, { left: `${nowPct}%` }]}>
            <View style={styles.nowDot} />
            <View style={styles.nowLine} />
          </View>
        ) : null}
      </View>

      <View style={styles.ticks}>
        <AppText size={11} color={colors.muted}>
          {formatClock(start, place)}
        </AppText>
        <AppText size={11} color={colors.muted}>
          {formatClock((start + end) / 2, place)}
        </AppText>
        <AppText size={11} color={colors.muted}>
          {formatClock(end, place)}
        </AppText>
      </View>
    </Card>
  );
}

/**
 * Slim sunrise-to-sunset bar designed for dark/colored hero cards (e.g. HomeScreen).
 * Shows good windows (bright green), avoid windows (coral-red), and a live "now" dot.
 */
export function MiniDaylightBar({ day, place, nowMs }: Props) {
  const { t } = useTranslation('nallaNeram');
  const { colors } = useTheme();
  const start = day.panchang.sunrise.getTime();
  const end = day.panchang.sunset.getTime();
  const total = end - start;
  if (total <= 0) return null;

  const goodSegments = [
    ...(day.calendarNallaNeram.morning ? [day.calendarNallaNeram.morning] : []),
    ...(day.calendarNallaNeram.evening ? [day.calendarNallaNeram.evening] : []),
  ]
    .map((w, idx) => {
      const c = clipToSpan(w, start, end);
      return c ? { ...c, key: `mg-${idx}-${w.start}` } : null;
    })
    .filter((s): s is { leftPct: number; widthPct: number; key: string } => s !== null);

  const avoidSegments = [
    { key: 'rahu', interval: day.rahu },
    { key: 'yama', interval: day.yama },
    { key: 'kuligai', interval: day.kuligai },
  ]
    .map(({ key, interval }) => {
      const c = clipToSpan(interval, start, end);
      return c ? { ...c, key: `ma-${key}` } : null;
    })
    .filter((s): s is { leftPct: number; widthPct: number; key: string } => s !== null);

  const nowPct =
    nowMs !== null && nowMs >= start && nowMs <= end ? ((nowMs - start) / total) * 100 : null;

  return (
    <View style={miniStyles.wrap} accessible={false}>
      <View style={miniStyles.legend}>
        <AppText size={11} color={colors.heroText}><AppText size={11} color="#4ADE80">● </AppText>{t('timeline.good')}</AppText>
        <AppText size={11} color={colors.heroText}><AppText size={11} color="#F87171">● </AppText>{t('timeline.shortAvoid')}</AppText>
        {nowPct !== null && <AppText size={11} color={colors.heroText}><AppText size={11} color={colors.heroAccent}>● </AppText>{t('timeline.now')}</AppText>}
      </View>
      <View style={miniStyles.track}>
        {goodSegments.map((seg) => (
          <View
            key={seg.key}
            style={[miniStyles.seg, { left: `${seg.leftPct}%`, width: `${seg.widthPct}%`, backgroundColor: '#4ADE80' }]}
          />
        ))}
        {avoidSegments.map((seg) => (
          <View
            key={seg.key}
            style={[miniStyles.seg, { left: `${seg.leftPct}%`, width: `${seg.widthPct}%`, backgroundColor: '#F87171' }]}
          />
        ))}
        {nowPct !== null ? (
          <View
            style={[
              miniStyles.nowDot,
              { left: `${nowPct}%`, borderColor: colors.heroBg, backgroundColor: colors.heroAccent },
            ]}
          />
        ) : null}
      </View>
      <View style={miniStyles.times}>
        <AppText size={10} color={colors.heroMuted}>
          ↑ {formatClock(day.panchang.sunrise, place)}
        </AppText>
        <AppText size={10} color={colors.heroMuted}>
          ↓ {formatClock(day.panchang.sunset, place)}
        </AppText>
      </View>
    </View>
  );
}

const miniStyles = StyleSheet.create({
  wrap: { gap: 6, marginTop: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2 },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    position: 'relative',
    overflow: 'visible',
  },
  seg: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: 3,
  },
  nowDot: {
    position: 'absolute',
    top: -3,
    marginLeft: -6,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  times: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});

const styles = StyleSheet.create({
  card: { gap: spacing.xs + 2, paddingVertical: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  flex: { flex: 1 },
  legend: { width: '100%', flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  legendItem: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  trackWrap: { position: 'relative', justifyContent: 'center', paddingVertical: 5 },
  track: {
    height: 16,
    borderRadius: 999,
    backgroundColor: defaultColors.surface,
    borderWidth: 1,
    borderColor: defaultColors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  segment: { position: 'absolute', top: 0, bottom: 0, opacity: 0.9 },
  nowPin: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    marginLeft: -5,
    width: 10,
    alignItems: 'center',
  },
  nowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: defaultColors.primaryDark,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  nowLine: { width: 2, flex: 1, backgroundColor: defaultColors.primaryDark, borderRadius: 1 },
  ticks: { flexDirection: 'row', justifyContent: 'space-between' },
});
