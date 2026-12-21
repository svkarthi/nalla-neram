import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  findStarAnniversaries,
  findThithiAnniversaries,
  lookupTamilDate,
  type AnniversaryMatch,
} from '@core/astro/anniversary';
import {
  GREGORIAN_MONTHS,
  NAKSHATRAS,
  PAKSHA,
  TAMIL_MONTHS,
  TAMIL_YEARS,
  WEEKDAYS,
  tithiName,
} from '@core/astro/names';
import type { Paksha } from '@core/astro/panchang';
import { daysBetween, daysInMonth, formatClock, sameDate, toLocal, type CivilDate } from '@core/astro/time';
import PlacePicker from '@core/components/PlacePicker';
import { AppText, Button, Card, Chip, EmptyState, SectionHeader, Segmented, Stepper, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useNow } from '@core/hooks/useNow';
import { usePlace } from '@core/hooks/usePlace';
import { useAppSelector } from '@core/store/hooks';
import { useTheme } from '@core/themeContext';
import { colors as defaultColors, spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

type Mode = 'star' | 'thithi' | 'convert';

export default function TamilDateFinderScreen() {
  const { t } = useTranslation('anniversary');
  const { tr, lang } = useLang();
  const { colors } = useTheme();
  const place = usePlace();
  const now = useNow(3_600_000);
  const bottomInset = useBottomInset();
  const savedStar = useAppSelector((s) => s.profile.birthNakshatra);

  const today = useMemo(() => toLocal(now, place).date, [now, place]);
  const [mode, setMode] = useState<Mode>('star');
  const [year, setYear] = useState(today.y);
  const [tamilMonth, setTamilMonth] = useState(4); // Aavani default
  const [nakshatra, setNakshatra] = useState(savedStar ?? 3); // Rohini or saved birth star
  const [paksha, setPaksha] = useState<Paksha>('shukla');
  const [tithiNum, setTithiNum] = useState(11); // Ekadashi default
  const [convertDate, setConvertDate] = useState<CivilDate>(today);
  const [touched, setTouched] = useState(false);

  const starMatches = useMemo(
    () => (mode === 'star' ? findStarAnniversaries(year, tamilMonth, nakshatra, place) : []),
    [mode, year, tamilMonth, nakshatra, place],
  );

  const thithiMatches = useMemo(
    () => (mode === 'thithi' ? findThithiAnniversaries(year, tamilMonth, paksha, tithiNum, place) : []),
    [mode, year, tamilMonth, paksha, tithiNum, place],
  );

  const converted = useMemo(
    () => (mode === 'convert' ? lookupTamilDate(convertDate, place) : null),
    [mode, convertDate, place],
  );

  const matches: AnniversaryMatch[] = mode === 'star' ? starMatches : thithiMatches;

  const formatPoint = (ms: number) => {
    const local = toLocal(new Date(ms), place);
    const d = local.date;
    return `${d.d} ${tr(GREGORIAN_MONTHS[d.m - 1])} ${d.y}, ${formatClock(ms, place)}`;
  };

  const formatInterval = (m: AnniversaryMatch) => {
    const endText = formatPoint(m.window.end.getTime());
    if (m.startMs === null) return t('window', { range: endText });
    const startText = formatPoint(m.startMs);
    return lang === 'ta' ? `${startText} முதல் ${endText} வரை` : `${startText} – ${endText}`;
  };

  const shareMatch = (m: AnniversaryMatch) => {
    const label =
      mode === 'star'
        ? `${tr(TAMIL_MONTHS[tamilMonth])} · ${tr(NAKSHATRAS[nakshatra])}`
        : `${tr(TAMIL_MONTHS[tamilMonth])} · ${tr(PAKSHA[paksha])} ${tr(tithiName(paksha === 'shukla' ? tithiNum - 1 : 15 + tithiNum - 1))}`;
    const overlapLine =
      m.overlappingDates.length > 1
        ? [
            lang === 'ta'
              ? `குறிப்பு: இந்த ஒரு கால அளவு ${m.overlappingDates.map((d) => `${d.d} ${tr(GREGORIAN_MONTHS[d.m - 1])}`).join(' & ')} உதய நாட்களில் இணைகிறது.`
              : `Note: This single interval spans sunrise days ${m.overlappingDates.map((d) => `${d.d} ${tr(GREGORIAN_MONTHS[d.m - 1])}`).join(' & ')}.`,
          ]
        : [];
    const lines = [
      `✨ ${label} (${year})`,
      `📅 ${m.date.d} ${tr(GREGORIAN_MONTHS[m.date.m - 1])} ${m.date.y} (${tr(WEEKDAYS[m.weekday])})`,
      `🗓 ${t('tamilDateLabel', { year: tr(TAMIL_YEARS[m.tamil.yearIndex]), month: tr(TAMIL_MONTHS[m.tamil.month]), day: m.tamil.day })}`,
      `🕒 ${formatInterval(m)} (${tr(place.name)})`,
      ...overlapLine,
    ];
    void Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  const shareConverted = () => {
    if (!converted) return;
    const lines = [
      `📅 ${converted.date.d} ${tr(GREGORIAN_MONTHS[converted.date.m - 1])} ${converted.date.y} (${tr(WEEKDAYS[converted.weekday])})`,
      `🗓 ${t('tamilDateLabel', { year: tr(TAMIL_YEARS[converted.tamil.yearIndex]), month: tr(TAMIL_MONTHS[converted.tamil.month]), day: converted.tamil.day })}`,
      `🌙 ${tr(PAKSHA[converted.paksha])} · ${tr(tithiName(converted.tithi.index))}`,
      `⭐ ${tr(NAKSHATRAS[converted.nakshatra.index])} (${tr(place.name)})`,
    ];
    void Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  const maxDay = daysInMonth(convertDate.y, convertDate.m);

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <View style={styles.topRow}>
        <PlacePicker />
      </View>

      <AppText size={13} color={colors.muted}>
        {t('subtitle')}
      </AppText>
      {mode !== 'convert' && savedStar === null && !touched ? (
        <AppText size={11} color={colors.muted}>
          {lang === 'ta'
            ? 'குறிப்பு: சுயவிவர நட்சத்திரம் இல்லாததால் உதாரணத் தேர்வு (ஆவணி / ரோகிணி / சுக்ல ஏகாதசி) காட்டப்படுகிறது.'
            : 'Note: Showing example defaults (Aavani / Rohini / Shukla Ekadashi) — pick your own inputs below.'}
        </AppText>
      ) : null}

      <Segmented<Mode>
        value={mode}
        onChange={setMode}
        options={[
          { value: 'star', label: t('tabs.star') },
          { value: 'thithi', label: t('tabs.thithi') },
          { value: 'convert', label: t('tabs.convert') },
        ]}
      />

      {mode !== 'convert' ? (
        <>
          <Stepper
            label={`${t('year')}: ${year}`}
            onPrev={() => setYear((y) => y - 1)}
            onNext={() => setYear((y) => y + 1)}
            onReset={year === today.y ? undefined : () => setYear(today.y)}
            resetLabel={String(today.y)}
          />

          <Card style={styles.gap}>
            <SectionHeader icon="calendar-month-outline" title={t('tamilMonth')} />
            <View style={styles.wrap}>
              {TAMIL_MONTHS.map((m, idx) => {
                const active = tamilMonth === idx;
                return (
                  <Pressable
                    key={idx}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticTap();
                      setTouched(true);
                      setTamilMonth(idx);
                    }}
                  >
                    <Chip label={tr(m)} color={active ? colors.primary : colors.neutral} variant={active ? 'solid' : 'soft'} />
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {mode === 'star' ? (
            <Card style={styles.gap}>
              <SectionHeader icon="star-four-points-outline" title={t('nakshatra')} />
              <View style={styles.wrap}>
                {NAKSHATRAS.map((n, idx) => {
                  const active = nakshatra === idx;
                  return (
                    <Pressable
                      key={idx}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        hapticTap();
                        setTouched(true);
                        setNakshatra(idx);
                      }}
                    >
                      <Chip label={tr(n)} color={active ? colors.primary : colors.neutral} variant={active ? 'solid' : 'soft'} />
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          ) : (
            <Card style={styles.gap}>
              <SectionHeader icon="moon-waning-crescent" title={t('paksha')} />
              <Segmented<Paksha>
                value={paksha}
                onChange={(next) => {
                  setTouched(true);
                  setPaksha(next);
                }}
                options={[
                  { value: 'shukla', label: tr(PAKSHA.shukla) },
                  { value: 'krishna', label: tr(PAKSHA.krishna) },
                ]}
              />
              <AppText bold size={13} color={colors.primaryDark}>
                {t('thithi')}
              </AppText>
              <View style={styles.wrap}>
                {Array.from({ length: 15 }, (_, i) => i + 1).map((num) => {
                  const tithiIndex = paksha === 'shukla' ? num - 1 : 15 + num - 1;
                  const active = tithiNum === num;
                  return (
                    <Pressable
                      key={num}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        hapticTap();
                        setTouched(true);
                        setTithiNum(num);
                      }}
                    >
                      <Chip
                        label={tr(tithiName(tithiIndex))}
                        color={active ? colors.primary : colors.neutral}
                        variant={active ? 'solid' : 'soft'}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          )}

          <SectionHeader icon="calendar-check-outline" title={t('resultsTitle', { year })} />
          {matches.length > 1 ? (
            <AppText size={12} color={colors.muted}>
              {lang === 'ta'
                ? `${matches.length} தனித்தனி நிகழ்வுகள் பொருந்துகின்றன — ஒரே தமிழ் மாதத்தில் நட்சத்திரம் / திதி இரண்டு தனித்தனி நேரங்களில் வருவதால் இரண்டும் காட்டப்பட்டுள்ளன.`
                : `${matches.length} separate occurrences match in this Tamil solar month.`}
            </AppText>
          ) : null}

          {matches.length === 0 ? (
            <EmptyState icon="calendar-remove-outline" message={t('noMatches')} />
          ) : (
            matches.map((m) => {
              const delta = daysBetween(today, m.date);
              const when =
                delta === 0
                  ? t('datetime.today', { ns: 'translation' })
                  : delta === 1
                    ? t('tomorrow')
                    : delta > 1
                      ? t('daysAway', { days: delta })
                      : '';
              return (
                <Card key={`${m.date.y}-${m.date.m}-${m.date.d}`} style={styles.resultCard}>
                  <View style={styles.resultHead}>
                    <View style={styles.flex}>
                      <AppText bold size={16} color={colors.primaryDark}>
                        {m.date.d} {tr(GREGORIAN_MONTHS[m.date.m - 1])} {m.date.y} · {tr(WEEKDAYS[m.weekday])}
                      </AppText>
                      <AppText size={13} color={colors.primary}>
                        {t('tamilDateLabel', {
                          year: tr(TAMIL_YEARS[m.tamil.yearIndex]),
                          month: tr(TAMIL_MONTHS[m.tamil.month]),
                          day: m.tamil.day,
                        })}
                      </AppText>
                      <AppText size={12} color={colors.muted}>
                        {formatInterval(m)}
                      </AppText>
                      {m.overlappingDates.length > 1 ? (
                        <AppText size={11} color={colors.muted}>
                          {lang === 'ta'
                            ? `இது ஒரு தொடர்ச்சியான கால அளவு (${m.overlappingDates.map((d) => `${d.d} ${tr(GREGORIAN_MONTHS[d.m - 1])}`).join(' & ')} உதய நாட்களில் இணைகிறது).`
                            : `Single continuous interval overlapping sunrise days ${m.overlappingDates.map((d) => `${d.d} ${tr(GREGORIAN_MONTHS[d.m - 1])}`).join(' & ')}.`}
                        </AppText>
                      ) : null}
                      {m.startMs !== null && !sameDate(toLocal(new Date(m.startMs), place).date, toLocal(m.window.end, place).date) ? (
                        <AppText size={11} color={colors.ok}>
                          {lang === 'ta' ? 'நள்ளிரவைக் கடந்து அடுத்த தேதி வரை நீடிக்கும்.' : 'Extends past midnight into the next civil date.'}
                        </AppText>
                      ) : null}
                    </View>
                    {when ? <Chip label={when} color={colors.good} /> : null}
                  </View>
                  <Button
                    title={t('common.share', { ns: 'translation' })}
                    icon="share-variant-outline"
                    variant="outline"
                    onPress={() => shareMatch(m)}
                  />
                </Card>
              );
            })
          )}
        </>
      ) : (
        <>
          <Card style={styles.gap}>
            <SectionHeader icon="calendar-search" title={t('gregorianDate')} />
            <Stepper
              label={String(convertDate.y)}
              onPrev={() =>
                setConvertDate((p) => ({ ...p, y: p.y - 1, d: Math.min(p.d, daysInMonth(p.y - 1, p.m)) }))
              }
              onNext={() =>
                setConvertDate((p) => ({ ...p, y: p.y + 1, d: Math.min(p.d, daysInMonth(p.y + 1, p.m)) }))
              }
              onReset={convertDate.y === today.y ? undefined : () => setConvertDate(today)}
              resetLabel={t('datetime.today', { ns: 'translation' })}
            />
            <View style={styles.monthGrid}>
              {GREGORIAN_MONTHS.map((gm, idx) => {
                const mm = idx + 1;
                const active = convertDate.m === mm;
                return (
                  <Pressable
                    key={mm}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticTap();
                      setConvertDate((p) => ({ ...p, m: mm, d: Math.min(p.d, daysInMonth(p.y, mm)) }));
                    }}
                    style={[styles.cell, active && styles.cellActive]}
                  >
                    <AppText size={12} bold={active} color={active ? '#fff' : colors.text} center>
                      {tr(gm)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.dayGrid}>
              {Array.from({ length: maxDay }, (_, i) => i + 1).map((dd) => {
                const active = convertDate.d === dd;
                return (
                  <Pressable
                    key={dd}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticTap();
                      setConvertDate((p) => ({ ...p, d: dd }));
                    }}
                    style={[styles.dayCell, active && styles.cellActive]}
                  >
                    <AppText size={12} bold={active} color={active ? '#fff' : colors.text} center>
                      {dd}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {converted ? (
            <Card variant="hero" style={styles.heroResult}>
              <AppText size={13} color={colors.heroAccent} center>
                {converted.date.d} {tr(GREGORIAN_MONTHS[converted.date.m - 1])} {converted.date.y} ·{' '}
                {tr(WEEKDAYS[converted.weekday])}
              </AppText>
              <AppText bold size={20} color={colors.heroText} center>
                {t('tamilDateLabel', {
                  year: tr(TAMIL_YEARS[converted.tamil.yearIndex]),
                  month: tr(TAMIL_MONTHS[converted.tamil.month]),
                  day: converted.tamil.day,
                })}
              </AppText>
              <View style={styles.heroMetaRow}>
                <View style={styles.heroPill}>
                  <MaterialCommunityIcons name="moon-waning-crescent" size={14} color={colors.heroAccent} />
                  <AppText size={12} bold color={colors.heroText}>
                    {tr(PAKSHA[converted.paksha])} · {tr(tithiName(converted.tithi.index))}
                  </AppText>
                </View>
                <View style={styles.heroPill}>
                  <MaterialCommunityIcons name="star-four-points-outline" size={14} color={colors.heroAccent} />
                  <AppText size={12} bold color={colors.heroText}>
                    {tr(NAKSHATRAS[converted.nakshatra.index])}
                  </AppText>
                </View>
              </View>
              <Button
                title={t('common.share', { ns: 'translation' })}
                icon="share-variant-outline"
                variant="outline"
                onPress={shareConverted}
              />
            </Card>
          ) : null}
        </>
      )}

      <AppText size={12} color={colors.muted}>
        {t('note')}
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: defaultColors.bg },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gap: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  flex: { flex: 1 },
  resultCard: { gap: spacing.sm },
  resultHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: {
    width: '31%',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: defaultColors.border,
    backgroundColor: defaultColors.surface,
  },
  dayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  dayCell: {
    width: 38,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: defaultColors.border,
    backgroundColor: defaultColors.surface,
  },
  cellActive: { backgroundColor: defaultColors.primary, borderColor: defaultColors.primary },
  heroResult: { gap: spacing.sm, alignItems: 'center' },
  heroMetaRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
});
