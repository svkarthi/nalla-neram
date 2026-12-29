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
import type { RootStackParamList } from '@core/navigation/types';
import type { Paksha } from '@core/astro/panchang';
import { daysBetween, daysInMonth, formatClock, sameDate, toLocal, type CivilDate } from '@core/astro/time';
import InfoNote from '@core/components/InfoNote';
import PlacePicker from '@core/components/PlacePicker';
import { AppText, Button, Card, Chip, EmptyState, SectionHeader, Segmented, Stepper, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useNow } from '@core/hooks/useNow';
import { usePlace } from '@core/hooks/usePlace';
import { useAppSelector } from '@core/store/hooks';
import { useTheme } from '@core/themeContext';
import { spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

type Mode = 'star' | 'thithi' | 'convert';

type Birthday = RootStackParamList['TamilDateFinder'];

export default function TamilDateFinderScreen({ route }: { route?: { params?: Birthday } } = {}) {
  return <DateFinder key={JSON.stringify(route?.params)} birthday={route?.params} />;
}

function DateFinder({ birthday }: { birthday?: Birthday }) {
  const { t } = useTranslation('anniversary');
  const { tr, lang } = useLang();
  const { colors, touchMin } = useTheme();
  const choiceStyle = { minHeight: touchMin, minWidth: touchMin, justifyContent: 'center' } as const;
  const cellStyle = (active: boolean) => ({
    minHeight: touchMin,
    minWidth: touchMin,
    borderColor: active ? colors.primary : colors.border,
    backgroundColor: active ? colors.primary : colors.surface,
  });
  const place = usePlace();
  const now = useNow(3_600_000);
  const bottomInset = useBottomInset();
  const savedStar = useAppSelector((s) => s.profile.birthNakshatra);

  const today = useMemo(() => toLocal(now, place).date, [now, place]);
  const [mode, setMode] = useState<Mode>('star');
  const nextBirthday = useMemo(() => {
    if (!birthday) return;
    for (let year = today.y; year <= today.y + 2; year++) {
      const matches = findStarAnniversaries(year, birthday.tamilMonth, birthday.star, place);
      const next = matches.find(match => daysBetween(today, match.date) >= 0);
      if (next) return next.date;
    }
  }, [birthday, today, place]);
  const [year, setYear] = useState(nextBirthday?.y ?? today.y);
  const [tamilMonth, setTamilMonth] = useState(birthday?.tamilMonth ?? 4);
  const [nakshatra, setNakshatra] = useState(birthday?.star ?? savedStar ?? 3); // Rohini or saved birth star
  const [paksha, setPaksha] = useState<Paksha>('shukla');
  const [tithiNum, setTithiNum] = useState(11); // Ekadashi default
  const [convertDate, setConvertDate] = useState<CivilDate>(today);
  const [monthChosen, setMonthChosen] = useState(Boolean(birthday));
  const [starChosen, setStarChosen] = useState(Boolean(birthday) || savedStar != null);
  const [thithiChosen, setThithiChosen] = useState(false);

  const examples = [
    !monthChosen && tr(TAMIL_MONTHS[tamilMonth]),
    mode === 'star' && !starChosen && tr(NAKSHATRAS[nakshatra]),
    mode === 'thithi' && !thithiChosen &&
      `${tr(PAKSHA[paksha])} ${tr(tithiName((paksha === 'shukla' ? 0 : 15) + tithiNum - 1))}`,
  ].filter(Boolean).join(' · ');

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
      <View style={[styles.topRow, { justifyContent: 'space-between', alignItems: 'center' }]}>
        <PlacePicker />
        <InfoNote topic="anniversary" />
      </View>

      <AppText size={13} color={colors.muted}>
        {t('subtitle')}
      </AppText>
      {mode === 'star' && nextBirthday && year === nextBirthday.y && birthday?.star === nakshatra && birthday.tamilMonth === tamilMonth && (
        <Card style={styles.gap}>
          <AppText bold color={colors.primaryDark}>{t('nextBirthday', { star: tr(NAKSHATRAS[nakshatra]) })}</AppText>
          <AppText bold size={18}>{nextBirthday.d} {tr(GREGORIAN_MONTHS[nextBirthday.m - 1])} {nextBirthday.y}</AppText>
        </Card>
      )}
      {mode !== 'convert' && examples ? (
        <AppText size={12} color={colors.muted}>
          {t('exampleInputs', { examples })}
        </AppText>
      ) : null}

      <Segmented<Mode>
        value={mode}
        onChange={setMode}
        options={[
          { value: 'star', label: t('tabs.starShort'), accessibilityLabel: t('tabs.star') },
          { value: 'thithi', label: t('thithi'), accessibilityLabel: t('tabs.thithi') },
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
                    style={choiceStyle}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticTap();
                      setMonthChosen(true);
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
                      style={choiceStyle}
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        hapticTap();
                        setStarChosen(true);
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
                  setThithiChosen(true);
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
                      style={choiceStyle}
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        hapticTap();
                        setThithiChosen(true);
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
              {t('multipleMatches', { total: matches.length, year })}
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
                    style={[styles.cell, cellStyle(active)]}
                  >
                    <AppText size={12} bold={active} color={active ? colors.onPrimary : colors.text} center>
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
                    style={[styles.dayCell, cellStyle(active)]}
                  >
                    <AppText size={12} bold={active} color={active ? colors.onPrimary : colors.text} center>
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
  container: { padding: spacing.md, gap: spacing.md },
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
    justifyContent: 'center',
  },
  dayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  dayCell: {
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
  },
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
