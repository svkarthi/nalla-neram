import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GREGORIAN_MONTHS, NAKSHATRAS, RASHIS, tithiName } from '@core/astro/names';
import { tamilDate } from '@core/astro/panchang';
import { daysInMonth } from '@core/astro/time';
import ExpandableSection from '@core/components/ExpandableSection';
import { birthStarTradition } from '../tradition';
import BottomSheet from '@core/components/BottomSheet';
import InfoNote from '@core/components/InfoNote';
import { placeById } from '@core/astro/places';
import PlacePicker from '@core/components/PlacePicker';
import SaveForSheet from '@core/components/SaveForSheet';
import { NavigationContext } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@core/navigation/types';
import { AppText, Button, Card, IconBadge, PillButton, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { usePlace } from '@core/hooks/usePlace';
import { colors as defaultColors, spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticTap } from '@core/utils/haptics';
import { useContext, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import BirthTimeSheet from '../components/BirthTimeSheet';
import BirthTimeNotice from '../components/BirthTimeNotice';
import { resolveBirth, formatBirthTime, type Occurrence } from '../logic';

const DECADES = [1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
const MAX_YEAR = 2035;

export default function BirthStarScreen() {
  const { t } = useTranslation('birthStar');
  const { tr } = useLang();
  const { colors } = useTheme();
  const navigation = useContext(NavigationContext) as NativeStackNavigationProp<RootStackParamList> | undefined;
  const current = usePlace();
  const [birthCity, setBirthCity] = useState(current.id);
  const place = placeById(birthCity);
  const [hasDate, setHasDate] = useState(false);
  const [birthMinutes, setBirthMinutes] = useState<number | null>(null);
  const [occurrence, setOccurrence] = useState<Occurrence>();
  const hasTime = birthMinutes !== null;
  const { t: tc } = useTranslation();
  const bottomInset = useBottomInset();

  const [year, setYear] = useState(1995);
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(15);
  const [showPadas, setShowPadas] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saveSheetOpen, setSaveSheetOpen] = useState(false);

  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [draftYear, setDraftYear] = useState(1995);
  const [draftMonth, setDraftMonth] = useState(1);
  const [draftDay, setDraftDay] = useState(15);
  const [draftDecade, setDraftDecade] = useState(1990);
  const decadeScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [timeSheetOpen, setTimeSheetOpen] = useState(false);

  const maxDay = daysInMonth(year, month);
  const clampedDay = Math.min(day, maxDay);
  const birthTime = birthMinutes ?? (9 * 60 + 30);

  const resolution = useMemo(() => hasDate && hasTime
    ? resolveBirth({ y: year, m: month, d: clampedDay }, birthTime, place, occurrence)
    : null, [hasDate, hasTime, year, month, clampedDay, birthTime, place, occurrence]);
  const result = resolution?.chart;
  const tradition = result && birthStarTradition(result.nakshatra);
  const syllable = result && tradition?.syllables[result.pada - 1];

  const openDateSheet = () => {
    hapticTap();
    const targetDecade = Math.min(2020, Math.floor(year / 10) * 10);
    setDraftYear(year);
    setDraftMonth(month);
    setDraftDay(clampedDay);
    setDraftDecade(targetDecade);
    setDateSheetOpen(true);
    const idx = DECADES.indexOf(targetDecade);
    if (idx > 0) {
      setTimeout(() => {
        decadeScrollRef.current?.scrollTo({ x: Math.max(0, idx * 66 - 72), animated: false });
      }, 40);
    }
  };

  const applyDraftDate = (y = draftYear, m = draftMonth, d = draftDay) => {
    const safeDay = Math.min(d, daysInMonth(y, m));
    setOccurrence(undefined);
    setHasDate(true);
    setYear(y);
    setMonth(m);
    setDay(safeDay);
    setSavedNotice(null);
    setDateSheetOpen(false);
  };

  const openTimeSheet = () => {
    hapticTap();
    setTimeSheetOpen(true);
  };

  const applyTime = (minutes: number) => {
    setOccurrence(undefined);
    setBirthMinutes(minutes);
    setSavedNotice(null);
    setTimeSheetOpen(false);
  };

  const decadeYears = useMemo(() => {
    const end = draftDecade === 2020 ? MAX_YEAR : draftDecade + 9;
    return Array.from({ length: end - draftDecade + 1 }, (_, i) => draftDecade + i);
  }, [draftDecade]);

  const draftMaxDay = daysInMonth(draftYear, draftMonth);
  const clampedDraftDay = Math.min(draftDay, draftMaxDay);

  const openSaveFor = () => {
    if (!result) return;
    hapticTap();
    setSaveSheetOpen(true);
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <AppText size={13} color={colors.muted}>
        {t('subtitle')}
      </AppText>

      <PlacePicker
        label={tc('place.chooseBirth')}
        selection={{
          place,
          onChange: (id) => {
            setOccurrence(undefined);
            setBirthCity(id);
            setSavedNotice(null);
          },
        }}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('pickDate')}
        onPress={openDateSheet}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Card style={styles.dateSummaryCard}>
          <IconBadge icon="calendar-account-outline" color={colors.primary} bg={colors.primaryBg} size={44} />
          <View style={styles.flex}>
            <AppText size={12} bold color={colors.muted}>
              {t('birthDate')}
            </AppText>
            <AppText bold size={18} color={colors.primaryDark}>
              {hasDate ? `${clampedDay} ${tr(GREGORIAN_MONTHS[month - 1])} ${year}` : t('select')}
            </AppText>
            {hasDate && (
              <AppText size={11} color={colors.primary}>
                {t('tapToChange')}
              </AppText>
            )}
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.primary} />
        </Card>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('birthTime')}
        accessibilityHint={t('pickTime')}
        onPress={openTimeSheet}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Card style={styles.dateSummaryCard}>
          <IconBadge icon="clock-outline" color={colors.primary} bg={colors.primaryBg} size={44} />
          <View style={styles.flex}>
            <AppText size={12} bold color={colors.muted}>
              {t('birthTime')}
            </AppText>
            <AppText bold size={18} color={colors.primaryDark}>
              {hasTime ? formatBirthTime(birthTime) : t('select')}
            </AppText>
            {hasTime && (
              <AppText size={11} color={colors.primary}>
                {t('tapToChange')}
              </AppText>
            )}
          </View>
          <MaterialCommunityIcons name="chevron-right" size={24} color={colors.primary} />
        </Card>
      </Pressable>

      {resolution && <BirthTimeNotice resolution={resolution} occurrence={occurrence}
        onSelect={value => { setOccurrence(value); setSavedNotice(null); }} />}
      {result && syllable && <Card variant="hero" style={styles.gap}>
        <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'center' }]}>
          <AppText bold size={17} color={colors.heroAccent} style={styles.flex}>
            {t('resultTitle')}
          </AppText>
          <InfoNote topic="birth" color={colors.heroAccent} />
        </View>
        <View style={styles.row}>
          <AppText size={13} color={colors.heroMuted} style={styles.label}>
            {t('nakshatra')}
          </AppText>
          <AppText bold color={colors.heroText} style={styles.flex}>
            {tr(NAKSHATRAS[result.nakshatra])} ({t('pada', { value: result.pada }).replace(' ', '\u00A0')})
          </AppText>
        </View>
        <Pressable style={[styles.row, { minHeight: 44 }]} accessibilityRole="button"
          accessibilityState={{ expanded: showPadas }} onPress={() => setShowPadas(open => !open)}
          accessibilityLabel={[t('tradition.name'), t('pada', { value: result.pada }), syllable.ta, syllable.en, t('tradition.padas')].join(' · ')}>
          <AppText size={13} color={colors.heroMuted} style={styles.label}>{t('tradition.name')}</AppText>
          <AppText bold color={colors.heroAccent} style={styles.flex}>{syllable.ta} · {syllable.en}</AppText>
          <MaterialCommunityIcons name={showPadas ? 'chevron-up' : 'chevron-down'} size={22} color={colors.heroText} />
        </Pressable>
        {showPadas && tradition.syllables.map((sound, i) => {
          const selected = i + 1 === result.pada;
          const text = [t('pada', { value: i + 1 }), sound.ta, sound.en].join(' · ');
          return <AppText key={i} size={14} bold={selected} color={selected ? colors.heroAccent : colors.heroText}
            accessibilityState={{ selected }} accessibilityLabel={selected ? text + ' · ' + t('selectedPada') : text}>
            {selected ? '✓ ' : ''}{text}
          </AppText>;
        })}
        <View style={styles.row}>
          <AppText size={13} color={colors.heroMuted} style={styles.label}>
            {t('rashi')}
          </AppText>
          <AppText bold color={colors.heroText} style={styles.flex}>
            {tr(RASHIS[result.rashi])}
          </AppText>
        </View>
        <View style={styles.row}>
          <AppText size={13} color={colors.heroMuted} style={styles.label}>
            {t('lagna')}
          </AppText>
          <AppText bold color={colors.heroText} style={styles.flex}>
            {tr(RASHIS[result.lagna])}
          </AppText>
        </View>
        <View style={styles.row}>
          <AppText size={13} color={colors.heroMuted} style={styles.label}>
            {t('tithi')}
          </AppText>
          <AppText bold color={colors.heroText} style={styles.flex}>
            {tr(tithiName(result.tithi))}
          </AppText>
        </View>

        <Button
          title={savedNotice ?? tc('profile.saveForAction')}
          icon={savedNotice ? 'check-circle-outline' : 'account-arrow-right-outline'}
          onPress={openSaveFor}
        />
        {navigation ? (
          <View style={styles.nextRow}>
            <PillButton compact icon="zodiac-leo"
              label={t('palanFor', { sign: tr(RASHIS[result.rashi]) })}
              onPress={() => {
                hapticTap();
                navigation.navigate('RasiPalan', {
                  reading: { birthRashi: result.rashi, birthNakshatra: result.nakshatra },
                });
              }}
            />
            <PillButton compact icon="calendar-star"
              label={t('daysFor', { star: tr(NAKSHATRAS[result.nakshatra]) })}
              onPress={() => {
                hapticTap();
                navigation.navigate('NallaNaal', {
                  initialFilter: 'good',
                  reading: { birthRashi: result.rashi, birthNakshatra: result.nakshatra },
                });
              }}
            />
            <PillButton compact icon="cake-variant-outline" label={t('nextBirthday')}
              onPress={() => {
                hapticTap();
                navigation.navigate('TamilDateFinder', {
                  star: result.nakshatra,
                  tamilMonth: tamilDate({ y: year, m: month, d: clampedDay }, place).month,
                });
              }}
            />
          </View>
        ) : null}
        <SaveForSheet
          visible={saveSheetOpen}
          newNakshatra={result.nakshatra}
          newRashi={result.rashi}
          onClose={() => setSaveSheetOpen(false)}
          onSaved={(name) => setSavedNotice(tc('profile.savedFor', { name }))}
        />
      </Card>}

      {result && tradition && <>
        <ExpandableSection title={t('tradition.details')} icon="star-four-points-outline" defaultOpen={false}>
          <Card style={styles.gap}>
            {(['colour', 'gemstone', 'lord', 'ganam', 'deity', 'tree', 'animal', 'flower'] as const).map(key => (
              <View key={key} style={styles.row}>
                <AppText size={13} style={styles.label}>{t(`tradition.${key}`)}</AppText>
                {key === 'colour' && <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={[styles.swatch, { backgroundColor: tradition.swatch }]} />}
                <AppText bold size={14} style={styles.flex}>{tr(tradition[key])}</AppText>
              </View>
            ))}
            <AppText size={12} color={colors.muted}>{t('tradition.gemstoneNote')}</AppText>
            <AppText size={12} color={colors.muted}>{t('tradition.note')}</AppText>
          </Card>
        </ExpandableSection>
      </>}

      <AppText size={12} color={colors.muted}>
        {t('note')}
      </AppText>

      <BottomSheet visible={dateSheetOpen} title={t('pickDate')} onClose={() => setDateSheetOpen(false)} maxHeight="88%">
        <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetBody}>
          <AppText size={12} bold color={colors.muted}>
            {t('decade')}
          </AppText>
          <ScrollView ref={decadeScrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.decadeRow}>
            {DECADES.map((dec) => {
              const active = draftDecade === dec;
              return (
                <Pressable
                  key={dec}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    setDraftDecade(dec);
                  }}
                  style={[styles.decadePill, active && styles.cellActive]}
                >
                  <AppText size={12} bold={active} color={active ? '#fff' : colors.primaryDark}>
                    {dec}s
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>

          <AppText size={12} bold color={colors.muted}>
            {t('year')}
          </AppText>
          <View style={styles.yearGrid}>
            {decadeYears.map((yVal) => {
              const active = draftYear === yVal;
              return (
                <Pressable
                  key={yVal}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    setDraftYear(yVal);
                  }}
                  style={[styles.yearCell, active && styles.cellActive]}
                >
                  <AppText size={12} bold={active} color={active ? '#fff' : colors.text} center>
                    {yVal}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <AppText size={12} bold color={colors.muted}>
            {t('month')}
          </AppText>
          <View style={styles.monthGrid}>
            {GREGORIAN_MONTHS.map((gm, i) => {
              const m = i + 1;
              const active = draftMonth === m;
              return (
                <Pressable
                  key={m}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    setDraftMonth(m);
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

          <AppText size={12} bold color={colors.muted}>
            {t('day')}
          </AppText>
          <View style={styles.dayGrid}>
            {Array.from({ length: draftMaxDay }, (_, i) => i + 1).map((dd) => {
              const active = clampedDraftDay === dd;
              return (
                <Pressable
                  key={dd}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    applyDraftDate(draftYear, draftMonth, dd);
                  }}
                  style={[styles.dayCell, active && styles.cellActive]}
                >
                  <AppText size={13} bold={active} color={active ? '#fff' : colors.text} center>
                    {dd}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.row}>
          <Button
            title={t('common.cancel', { ns: 'translation' })}
            variant="outline"
            onPress={() => setDateSheetOpen(false)}
            style={styles.flex}
          />
          <Button
            title={t('common.ok', { ns: 'translation' })}
            onPress={() => {
              hapticTap();
              applyDraftDate();
            }}
            style={styles.flex}
          />
        </View>
      </BottomSheet>

      {timeSheetOpen && (
        <BirthTimeSheet initialMinutes={birthMinutes} onClose={() => setTimeSheetOpen(false)} onConfirm={applyTime} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  swatch: { width: 17, height: 17, borderRadius: 9, borderWidth: 1, borderColor: defaultColors.border },
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: defaultColors.bg },
  pressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
  dateSummaryCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  gap: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  nextRow: { gap: spacing.sm },
  flex: { flex: 1 },
  label: { width: 120 },
  sheetScroll: { flexShrink: 1 },
  sheetBody: { gap: spacing.sm, paddingBottom: spacing.xs },
  decadeRow: { gap: 6, paddingVertical: 2 },
  decadePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: defaultColors.card,
    borderWidth: 1,
    borderColor: defaultColors.border,
  },
  yearGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  yearCell: {
    width: '18%',
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: defaultColors.card,
    borderWidth: 1,
    borderColor: defaultColors.border,
  },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: {
    width: '23%',
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: defaultColors.card,
    borderWidth: 1,
    borderColor: defaultColors.border,
  },
  dayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dayCell: {
    width: '13%',
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: defaultColors.card,
    borderWidth: 1,
    borderColor: defaultColors.border,
  },
  cellActive: { backgroundColor: defaultColors.primary, borderColor: defaultColors.primary },
});
