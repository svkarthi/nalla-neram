import { MaterialCommunityIcons } from '@expo/vector-icons';
import { chandrashtamaRashi, DAY_YOGA_NAMES, dayYoga, DIRECTION_NAMES, nakshatrasOfRashi, NOKKU_NAMES, nokkuNaal, PARIHARAM } from '@core/astro/dayExtras';
import { BAD_NAKSHATRAS, isBadYoga, tithiSeverity, type Severity } from '@core/astro/inauspicious';
import { karanaName, NAKSHATRAS, RASHIS, SPECIAL_DAYS, tithiName, YOGAS } from '@core/astro/names';
import { isVishti, pakshaOf, type Span } from '@core/astro/panchang';
import type { Place } from '@core/astro/sunrise';
import { formatClock, formatClockRange, sameDate, toLocal, type CivilDate } from '@core/astro/time';
import ExpandableSection from '@core/components/ExpandableSection';
import InfoNote from '@core/components/InfoNote';
import ObservanceIcon, { OBSERVANCE_COLOR } from '@core/components/ObservanceIcon';
import { AppText, Card, Chip, SectionHeader } from '@core/components/ui';
import { useContentDimensions } from '@core/hooks/useContentDimensions';
import { useLang } from '@core/hooks/useLang';
import { useAppSelector } from '@core/store/hooks';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticTap } from '@core/utils/haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import DaylightTimeline from './DaylightTimeline';
import type { NallaNeramDay } from '../logic';

type Props = {
  day: NallaNeramDay;
  date: CivilDate;
  place: Place;
  /** When true (e.g. inside Nalla Naal expanded cards), secondary sections start collapsed. */
  compact?: boolean;
  nowMs?: number | null;
};

/**
 * Compact Tamil daily calendar sheet + detailed panchangam of one day.
 * Used by Nalla Neram and inside each expanded day of Nalla Naal.
 */
export default function DayTimes({ day, date, place, compact = false, nowMs = null }: Props) {
  const { t } = useTranslation('nallaNeram');
  const { tr } = useLang();
  const { colors, isDark, fontScaleFactor } = useTheme();
  const badTintBorder = isDark ? '#5C2626' : '#F2C6C6';
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);
  const [showAllLagna, setShowAllLagna] = useState(false);
  const { width, fontScale } = useContentDimensions();
  const stackedText = (width - (compact ? 32 : 0)) / (fontScale * fontScaleFactor) < 360;
  const spanRowStyle = [styles.spanRow, stackedText && styles.spanRowStacked];
  const spanLabelStyle = [styles.spanLabel, stackedText && styles.spanLabelStacked];
  const spanValueStyle = stackedText ? styles.spanValueStacked : styles.flex;

  const untilText = (span: Span) => {
    const time = formatClock(span.end, place);
    const sameDay = sameDate(toLocal(span.end, place).date, date);
    return sameDay
      ? t('panchang.until', { time })
      : t('panchang.untilNext', { time, nextDay: t('datetime.nextDay', { ns: 'translation' }) });
  };

  const spanRow = (label: string, name: string, span: Span, flag: Severity | null, extra?: string) => (
    <View key={`${label}-${span.index}-${span.end.getTime()}`} style={styles.spanItem}>
      <View style={spanRowStyle}>
        <AppText size={12} color={colors.muted} style={spanLabelStyle}>
          {label}
        </AppText>
        <View style={spanValueStyle}>
          <AppText bold size={14} color={flag === 'avoid' ? colors.bad : flag === 'caution' ? colors.ok : colors.text}>
            {name}
            {extra ? ` · ${extra}` : ''}
          </AppText>
          <AppText size={12} color={colors.muted}>
            {untilText(span)}
          </AppText>
        </View>
      </View>
      {flag ? (
        <Chip
          label={t(flag === 'avoid' ? 'panchang.avoidFlag' : 'panchang.cautionFlag')}
          color={flag === 'avoid' ? colors.bad : colors.ok}
          style={[styles.noMargin, styles.spanFlag]}
        />
      ) : null}
    </View>
  );

  const { tithi, nakshatra, yoga, karana } = day.panchang;

  const starsOf = (rashi: number) =>
    nakshatrasOfRashi(rashi)
      .map((s) => tr(NAKSHATRAS[s.nakshatra]) + (s.padas.length < 4 ? ` (${s.padas.join(',')})` : ''))
      .join(', ');

  const balance = day.lagna.length
    ? (day.lagna[0].end.getTime() - day.panchang.sunrise.getTime()) / 60_000 / 24
    : 0;
  const balanceNazhigai = Math.floor(balance);
  const balanceVinadi = Math.floor((balance - balanceNazhigai) * 60);
  const dy = dayYoga(day.weekday, nakshatra[0].index);

  return (
    <View style={styles.stack}>
      <SectionHeader icon="clock-check-outline" title={t('good.title')} color={colors.good} bg={colors.goodBg} right={<InfoNote topic="good" title={t('good.title')} />} />
      <Card style={styles.gap}>
        {(['morning', 'evening'] as const).map(key => {
          const window = day.calendarNallaNeram[key];
          return window && (
            <View key={key} style={[styles.row, stackedText && styles.spanRowStacked]}>
              <AppText size={14} color={colors.muted} style={stackedText ? undefined : styles.flex}>
                {t(`good.${key}`)}
              </AppText>
              <AppText bold size={16} color={colors.good}>{formatClockRange(window, place)}</AppText>
            </View>
          );
        })}
      </Card>

      <SectionHeader
        icon="alert-octagon-outline"
        title={t('avoid.title')}
        color={colors.bad}
        bg={colors.badBg}
        right={<InfoNote title={t('avoid.title')} topic="avoid" />}
      />
      <View style={styles.avoidStrip}>
        {(['rahu', 'yama', 'kuligai'] as const).map((k) => (
          <View key={k} style={[styles.avoidPill, stackedText && styles.avoidWide, { backgroundColor: colors.badBg, borderColor: badTintBorder }]}>
            <AppText size={12} bold color={colors.primaryDark} center>
              {t(`avoid.${k}`)}
            </AppText>
            {stackedText ? (
              <AppText size={12} color={colors.bad} center>{formatClockRange(day[k], place)}</AppText>
            ) : (
              <>
                <AppText bold size={12} color={colors.bad} center>{formatClock(day[k].start, place)}</AppText>
                <AppText size={12} color={colors.bad} center>{formatClock(day[k].end, place)}</AppText>
              </>
            )}
          </View>
        ))}
      </View>

      {!compact && <DaylightTimeline day={day} place={place} nowMs={nowMs} />}

      {day.specials.length > 0 ? (
        <>
          <SectionHeader
            icon="oil-lamp"
            title={t('special.title')}
            color={colors.primary}
            bg={colors.primaryBg}
            right={<InfoNote title={t('special.title')} topic="special" />}
          />
          <Card variant="tinted" style={styles.gap}>
            {day.specials.map((s) => (
              <View key={s.id} style={styles.row}>
                <ObservanceIcon id={s.id} size={26} />
                <View style={styles.flex}>
                  <AppText bold size={14} color={OBSERVANCE_COLOR[s.id]}>{tr(SPECIAL_DAYS[s.id])}</AppText>
                  {s.window ? (
                    <AppText size={12} color={colors.muted}>
                      {s.id === 'sankashti'
                        ? t('special.sankashtiWindow', { time: formatClockRange(s.window, place) })
                        : formatClockRange(s.window, place)}
                    </AppText>
                  ) : null}
                </View>
                <InfoNote topic={s.id} date={date} />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <ExpandableSection
        title={t('panchang.title')}
        icon="script-text-outline"
        color={colors.primaryDark}
        bg={colors.surface}
        defaultOpen={false}
        summary={`${tr(tithiName(tithi[0].index))} · ${tr(NAKSHATRAS[nakshatra[0].index])} · ${tr(DAY_YOGA_NAMES[dy])}`}
        extra={<InfoNote title={t('panchang.title')} topic="panchangam" />}
      >
        <Card style={styles.gap}>
          {tithi.map((s) =>
            spanRow(t('panchang.tithi'), tr(tithiName(s.index)), s, tithiSeverity(s.index), t(`panchang.${pakshaOf(s.index)}`)),
          )}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          {nakshatra.map((s) => spanRow(t('panchang.nakshatra'), tr(NAKSHATRAS[s.index]), s, BAD_NAKSHATRAS.includes(s.index) ? 'avoid' : null))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          {yoga.map((s) => spanRow(t('panchang.yoga'), tr(YOGAS[s.index]), s, isBadYoga(s.index) ? 'avoid' : null))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          {karana.map((s) => spanRow(t('panchang.karana'), tr(karanaName(s.index)), s, isVishti(s.index) ? 'avoid' : null))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={spanRowStyle}>
            <AppText size={12} color={colors.muted} style={spanLabelStyle}>
              {t('panchang.nokku')}
            </AppText>
            <AppText bold size={14} style={spanValueStyle}>
              {tr(NOKKU_NAMES[nokkuNaal(nakshatra[0].index)])}
            </AppText>
          </View>
          <View style={styles.spanItem}>
            <View style={spanRowStyle}>
              <AppText size={12} color={colors.muted} style={spanLabelStyle}>
                {t('panchang.dayYoga')}
              </AppText>
              <AppText bold size={14} color={dy === 'marana' ? colors.bad : colors.good} style={spanValueStyle}>
                {tr(DAY_YOGA_NAMES[dy])}
              </AppText>
            </View>
            {dy === 'marana' ? (
              <Chip label={t('panchang.avoidFlag')} color={colors.bad} style={[styles.noMargin, styles.spanFlag]} />
            ) : null}
          </View>
        </Card>
      </ExpandableSection>
      <ExpandableSection
        title={t('chandrashtama.title')}
        icon="moon-waning-crescent"
        color={colors.bad}
        bg={colors.badBg}
        defaultOpen={false}
        summary={day.moonRashi.map((s) => tr(RASHIS[chandrashtamaRashi(s.index)])).join(' · ')}
        summaryColor={colors.bad}
        extra={<InfoNote title={t('chandrashtama.title')} topic="chandrashtama" />}
      >
        <Card style={styles.gap}>
          {day.moonRashi.map((s) => {
            const rashi = chandrashtamaRashi(s.index);
            const isMine = birthRashi === rashi;
            return (
              <View key={`${s.index}-${s.end.getTime()}`} style={[styles.gapXs, isMine && [styles.mineBox, { backgroundColor: colors.badBg, borderColor: badTintBorder }]]}>
                <View style={styles.row}>
                  <AppText bold size={14} color={colors.bad} style={styles.flex}>
                    {t('chandrashtama.row', { rashi: tr(RASHIS[rashi]) })}
                  </AppText>
                  {isMine ? <Chip label={t('chandrashtama.yours')} color={colors.bad} style={styles.noMargin} /> : null}
                </View>
                <AppText size={12} color={colors.muted}>
                  {starsOf(rashi)}
                </AppText>
                <AppText size={12} color={colors.muted}>
                  {t('chandrashtama.moonIn', { rashi: tr(RASHIS[s.index]) })} · {untilText(s)}
                </AppText>
              </View>
            );
          })}
        </Card>
      </ExpandableSection>

      <ExpandableSection
        title={t('lagna.title')}
        icon="zodiac-aries"
        color={colors.primary}
        bg={colors.primaryBg}
        defaultOpen={false}
        summary={day.lagna.length ? `${tr(RASHIS[day.lagna[0].index])} · ${untilText(day.lagna[0])}` : '—'}
        summaryColor={colors.primaryDark}
        extra={<InfoNote title={t('lagna.title')} topic="lagna" />}
      >
        <Card style={styles.gap}>
          <AppText size={13} bold color={colors.primaryDark}>
            {t('lagna.balance', { rashi: day.lagna.length ? tr(RASHIS[day.lagna[0].index]) : '', n: balanceNazhigai, v: balanceVinadi })}
          </AppText>
          {(showAllLagna ? day.lagna : day.lagna.slice(0, 3)).map((s) => (
            <View key={`${s.index}-${s.end.getTime()}`} style={styles.row}>
              <AppText bold size={14} style={styles.flex}>
                {tr(RASHIS[s.index])}
              </AppText>
              <AppText size={13} color={colors.muted}>{untilText(s)}</AppText>
            </View>
          ))}
          {day.lagna.length > 3 ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => {
                hapticTap();
                setShowAllLagna((v) => !v);
              }}
              style={({ pressed }) => [styles.showAllBtn, pressed && { opacity: 0.7 }]}
            >
              <AppText size={12} bold color={colors.primary}>
                {showAllLagna ? t('section.hide') : t('section.show')}
              </AppText>
            </Pressable>
          ) : null}
        </Card>
      </ExpandableSection>

      <ExpandableSection title={t('good.gowriNallaNeram')} icon="clock-outline" defaultOpen={false}
        extra={<InfoNote title={t('good.gowriNallaNeram')} topic="gowri" />}>
        <Card style={styles.gap}>
          {Object.values(day.gowriNallaNeram).map(window => window && (
            <AppText key={window.start} size={14}>{formatClockRange(window, place)}</AppText>
          ))}
        </Card>
      </ExpandableSection>

      <ExpandableSection title={t('otherTimes')} icon="compass-outline" defaultOpen={false} extra={<InfoNote topic="sulam" />}>
        <Card style={styles.gap}>
          {day.thiyajyam.map((w) => (
            <View key={w.start} style={styles.row}>
              <AppText bold size={14} style={styles.flex}>
                {t('avoid.thiyajyam')}
              </AppText>
              <AppText bold size={13} color={colors.bad}>
                {formatClockRange(w, place)}
              </AppText>
            </View>
          ))}
          <View style={styles.row}>
            <AppText bold size={14} style={styles.flex}>
              {t('sulam.title')}
            </AppText>
            <Chip label={tr(DIRECTION_NAMES[day.sulam.direction])} color={colors.bad} style={styles.noMargin} />
          </View>
          <AppText size={12} color={colors.muted}>
            {t('sulam.remedy', { item: tr(PARIHARAM[day.sulam.remedy]) })}
          </AppText>
        </Card>

      </ExpandableSection>

      <ExpandableSection title={t('good.muhurtham')} icon="oil-lamp" defaultOpen={false}
        extra={<InfoNote title={t('good.muhurtham')} topic="muhurtham" />}>
        <Card style={styles.gap}>
          {day.muhurthaWindows.length === 0 ? (
            <AppText size={13} color={colors.muted}>
              {t('good.muhurthamNone')}
            </AppText>
          ) : (
            day.muhurthaWindows.map((w) => {
              const mid = (w.start + w.end) / 2;
              const activeLagna = day.lagna.find((s) => s.end.getTime() >= mid);
              return (
                <View key={w.start} style={styles.row}>
                  <AppText bold size={14} color={colors.good} style={styles.flex}>
                    {formatClockRange(w, place)}
                  </AppText>
                  {activeLagna ? (
                    <Chip label={tr(RASHIS[activeLagna.index])} color={colors.primary} style={styles.noMargin} />
                  ) : null}
                </View>
              );
            })
          )}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.row}>
            <MaterialCommunityIcons name="weather-sunset-up" size={18} color={colors.primary} />
            <AppText bold size={14} style={styles.flex}>
              {t('good.brahmaMuhurtham')}
            </AppText>
            <AppText bold size={13} color={colors.good}>
              {formatClockRange(day.brahmaMuhurtham, place)}
            </AppText>
            <InfoNote title={t('good.brahmaMuhurtham')} topic="brahma" />
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.row}>
            <MaterialCommunityIcons name="star-outline" size={18} color={colors.ok} />
            <AppText bold size={14} style={styles.flex}>
              {t('good.abhijit')}
            </AppText>
            {day.abhijit ? (
              <AppText bold size={13} color={colors.good}>
                {formatClockRange(day.abhijit, place)}
              </AppText>
            ) : null}
            <InfoNote
              title={t('good.abhijit')}
              topic="abhijit"
            />
          </View>
        </Card>

      </ExpandableSection>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  gap: { gap: spacing.sm },
  gapXs: { gap: 4 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  spanItem: { gap: 4 },
  spanRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  spanRowStacked: { flexDirection: 'column', alignItems: 'stretch', gap: 4 },
  spanLabel: { width: 78, flexShrink: 0 },
  spanLabelStacked: { width: '100%' },
  spanValueStacked: { width: '100%' },
  spanFlag: { alignSelf: 'flex-start' },
  divider: { height: 1, marginVertical: 2 },
  noMargin: { marginRight: 0, marginBottom: 0 },
  avoidStrip: { flexWrap: 'wrap', flexDirection: 'row', gap: spacing.sm },
  avoidWide: { flexBasis: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly', gap: spacing.sm },
  avoidPill: {
    flexGrow: 1,
    flexBasis: 90,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  mineBox: {
    borderRadius: 10,
    padding: spacing.sm,
    borderWidth: 1,
  },
  showAllBtn: { alignSelf: 'flex-start', paddingVertical: 4 },
});
