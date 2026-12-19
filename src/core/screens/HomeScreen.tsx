import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { chandrashtamaRashi } from '../astro/dayExtras';
import { HOLIDAY_KIND_LABEL, holidaysOn } from '../astro/holidays';
import { GREGORIAN_MONTHS, NAKSHATRAS, RASHIS, SPECIAL_DAYS, TAMIL_MONTHS, TAMIL_YEARS, WEEKDAYS, tithiName } from '../astro/names';
import { upcoming } from '../../features/nalla-neram/upcoming';
import { formatClock, formatClockRange, sameDate, toLocal, type CivilDate } from '../astro/time';
import { FEATURES, type FeatureTile } from '../../features/registry';
import { nallaNeramDay } from '../../features/nalla-neram/logic';
import { todayPadhigamRecommendation } from '../../features/padhigam/data';
import MangalyamIcon from '../components/MangalyamIcon';
import ObservanceIcon from '../components/ObservanceIcon';
import PlacePicker from '../components/PlacePicker';
import RasiChakraIcon from '../components/RasiChakraIcon';
import VastuIcon from '../components/VastuIcon';
import { AppText, Card, IconBadge, SectionHeader, useBottomInset } from '../components/ui';
import { useLang } from '../hooks/useLang';
import { useNow } from '../hooks/useNow';
import { usePlace } from '../hooks/usePlace';
import type { RootStackParamList } from '../navigation/types';
import { useAppSelector } from '../store/hooks';
import { colors, spacing } from '../theme';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { t: tn } = useTranslation('nallaNeram');
  const { tr } = useLang();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const place = usePlace();
  const now = useNow();
  const bottomInset = useBottomInset();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 435;
  const tileWidth = width / fontScale < 290 ? '100%' : width >= 960 ? '25%' : width >= 640 ? '33.333%' : '50%';
  const basis = useAppSelector((s) => s.profile.dayPartBasis) ?? 'sun';
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);

  const today = useMemo(() => toLocal(now, place).date, [now, place]);
  const { y, m, d } = today;
  const day = useMemo(() => nallaNeramDay({ y, m, d }, place, basis), [y, m, d, place, basis]);
  const todayHolidays = useMemo(
    () => holidaysOn({ y, m, d }, day.specials.map((s) => s.id)),
    [y, m, d, day.specials],
  );

  const { tamil } = day.panchang;

  const myChandrashtama =
    birthRashi !== null ? day.moonRashi.find((s) => chandrashtamaRashi(s.index) === birthRashi) : undefined;
  const myChandrashtamaUntil = myChandrashtama
    ? sameDate(toLocal(myChandrashtama.end, place).date, today)
      ? tn('panchang.until', { time: formatClock(myChandrashtama.end, place) })
      : tn('panchang.untilNext', { time: formatClock(myChandrashtama.end, place), nextDay: t('datetime.nextDay') })
    : '';

  const nnMorning = day.calendarNallaNeram.morning ? formatClockRange(day.calendarNallaNeram.morning, place) : '—';
  const nnEvening = day.calendarNallaNeram.evening ? formatClockRange(day.calendarNallaNeram.evening, place) : '—';

  const todayStar = tr(NAKSHATRAS[day.panchang.nakshatra[0].index]);
  const todayTithi = tr(tithiName(day.panchang.tithi[0].index));
  const birthNakshatra = useAppSelector(s => s.profile.birthNakshatra);
  const { windows, observance, good } = useMemo(
    () => upcoming(day, { birthNakshatra, birthRashi }),
    [day, birthNakshatra, birthRashi],
  );
  const next = windows.find(w => w.end > now.getTime());
  const remaining = next ? Math.ceil((next.start - now.getTime()) / 60000) : 0;
  const duration = t(remaining >= 60 ? 'home.hours' : 'home.minutes', {
    h: Math.floor(remaining / 60), m: remaining % 60,
  });
  const shortDate = (value: CivilDate) => sameDate(value, today)
    ? t('datetime.today') : `${value.d} ${tr(GREGORIAN_MONTHS[value.m - 1])}`;
  const hour = Math.floor(toLocal(now, place).minutes / 60);
  const todayPadhigam = useMemo(
    () => todayPadhigamRecommendation(day, birthRashi, hour),
    [day, birthRashi, hour],
  );

  const livePreview: Partial<Record<string, string>> = {
    'nalla-neram': `${todayStar} · ${todayTithi}`,
    'nalla-naal': good ? shortDate(good) : undefined,
    'viratha-naatkal': observance ? `${tr(SPECIAL_DAYS[observance.id]).split(' (')[0]} · ${shortDate(observance.date)}` : undefined,
    'rasi-palan': birthRashi !== null ? tr(RASHIS[birthRashi]) : t('home.setRasi'),
  };

  const openFeature = (f: FeatureTile) => {
    if (f.route === 'NallaNaal') {
      navigation.navigate('NallaNaal', f.params ?? { initialFilter: 'all' });
    } else {
      navigation.navigate(f.route);
    }
  };

  const dailyFeatures = FEATURES.filter((f) => f.group === 'daily');
  const toolFeatures = FEATURES.filter((f) => f.group === 'tools');
  const gridTiles = dailyFeatures.filter((f) => f.id !== 'padhigam');
  const bannerTile: FeatureTile | null = dailyFeatures.find((f) => f.id === 'padhigam') ?? null;

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <Card variant="hero" style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <AppText size={14} color={colors.heroAccent}>
            {d} {tr(GREGORIAN_MONTHS[m - 1])} {y} · {tr(WEEKDAYS[day.weekday])}
          </AppText>
          <AppText bold size={19} color={colors.heroText}>
            {tr(TAMIL_YEARS[tamil.yearIndex])} · {tr(TAMIL_MONTHS[tamil.month])} {tamil.day}
          </AppText>
          <View style={styles.heroSubRow}>
            <PlacePicker variant="hero" />
            <Pressable accessibilityRole="button" hitSlop={5} style={styles.ctaPill}
              onPress={() => navigation.navigate('NallaNeram')}>
              <AppText size={12} bold color={colors.heroAccent}>
                {t('home.viewDay')}
              </AppText>
            </Pressable>
          </View>
        </View>

        {myChandrashtama && birthRashi !== null ? (
          <View style={styles.heroAlert}>
            <MaterialCommunityIcons name="alert-circle" size={16} color="#FFD8D8" />
            <AppText bold size={12} color="#FFD8D8" style={styles.flex}>
              {tn('chandrashtama.personalAlert', { rashi: tr(RASHIS[birthRashi]), until: myChandrashtamaUntil })}
            </AppText>
          </View>
        ) : null}

        <Pressable accessibilityRole="button" onPress={() => navigation.navigate('NallaNeram')}
          style={[styles.heroGrid, stacked && styles.stacked]}>
          <View style={stacked ? styles.heroRow : styles.heroCol}>
            <AppText size={12} bold color={colors.heroAccent}>
              {tn('good.nallaNeram')}
            </AppText>
            <View>
              <AppText bold size={15} color={colors.heroText}>
                {nnMorning}
              </AppText>
              {day.calendarNallaNeram.evening ? (
                <AppText size={15} color={colors.heroMuted}>
                  {nnEvening}
                </AppText>
              ) : null}
            </View>
          </View>
          {!stacked && <View style={styles.heroDivider} />}
          <View style={stacked ? styles.heroRow : styles.heroCol}>
            <AppText size={12} bold color="#FFB4A9">
              {tn('avoid.rahu')}
            </AppText>
            <AppText bold size={15} color={colors.heroText}>
              {formatClockRange(day.rahu, place)}
            </AppText>
          </View>
        </Pressable>

        {next && <AppText size={13} bold color={colors.heroAccent}>
          {remaining <= 0 ? t('home.activeTime', { time: formatClock(next.end, place) }) : t('home.nextTime', { duration })}
        </AppText>}

        {day.specials.length > 0 || todayHolidays.length > 0 ? (
          <View style={styles.wrap}>
            {todayHolidays.map((h) => (
              <View
                key={h.id}
                style={[
                  styles.heroChip,
                  { backgroundColor: h.kind === 'govt' ? colors.holidayGovt : colors.holidayOffice },
                ]}
              >
                <MaterialCommunityIcons
                  name={h.kind === 'govt' ? 'bank-outline' : 'office-building-outline'}
                  size={13}
                  color={colors.heroAccent}
                />
                <AppText size={12} bold color={colors.heroText} style={{ flexShrink: 1 }}>
                  {tr(h.name)} · {tr(HOLIDAY_KIND_LABEL[h.kind])}
                </AppText>
              </View>
            ))}
            {day.specials.map((s) => (
              <View
                key={s.id}
                style={[
                  styles.heroChip,
                  s.id === 'karinaal' && { backgroundColor: '#9E2A2B' },
                ]}
              >
                <ObservanceIcon id={s.id} size={14} onDark />
                <AppText size={12} bold color={colors.heroText} style={{ flexShrink: 1 }}>
                  {tr(SPECIAL_DAYS[s.id])}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      <View style={styles.grid}>
        {gridTiles.map((f) => {
          const preview = livePreview[f.id];
          return (
            <Pressable
              key={f.id}
              accessibilityRole="button"
              onPress={() => openFeature(f)}
              style={({ pressed }) => [styles.cell, { width: tileWidth }, pressed && styles.pressed]}
            >
              <Card style={styles.tile}>
                <View style={styles.tileHead}>
                  {f.customIcon === 'lamp' ? (
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        backgroundColor: f.tintBg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ObservanceIcon id="karthigaiDeepam" size={30} />
                    </View>
                  ) : f.customIcon === 'rasiChakra' ? (
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        backgroundColor: f.tintBg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <RasiChakraIcon size={24} color={f.tint} />
                    </View>
                  ) : (
                    <IconBadge icon={f.icon} color={f.tint} bg={f.tintBg} size={42} />
                  )}
                  <MaterialCommunityIcons name="chevron-right" size={18} color={colors.border} />
                </View>
                <AppText bold size={15} color={colors.primaryDark}>
                  {tr(f.title)}
                </AppText>
                {preview ? (
                  <View style={[styles.tileBadge, { backgroundColor: f.tintBg }]}>
                    <AppText size={12} bold color={colors.primaryDark}>
                      {preview}
                    </AppText>
                  </View>
                ) : null}
              </Card>
            </Pressable>
          );
        })}
      </View>

      {bannerTile ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => openFeature(bannerTile)}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Card style={styles.bannerCard}>
            <IconBadge icon={bannerTile.icon} color={bannerTile.tint} bg={bannerTile.tintBg} size={48} />
            <View style={styles.flex}>
              <AppText bold size={16} color={colors.primaryDark}>
                {tr(bannerTile.title)}
              </AppText>
              <AppText size={12} color={colors.muted}>
                {tr(todayPadhigam.padhigam.title)}
              </AppText>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.primary} />
          </Card>
        </Pressable>
      ) : null}

      {toolFeatures.length > 0 ? (
        <>
          <SectionHeader icon="view-grid-outline" title={t('home.toolsTitle')} />
          <View style={styles.toolsGrid}>
            {toolFeatures.map((f) => (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                onPress={() => openFeature(f)}
                style={({ pressed }) => [styles.toolCell, width / fontScale < 325 && { width: '50%' }, pressed && styles.pressed]}
              >
                <Card style={styles.toolTile}>
                  {f.customIcon === 'muhurtham' ? (
                    <View
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 12,
                        backgroundColor: f.tintBg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MangalyamIcon size={28} />
                    </View>
                  ) : f.customIcon === 'vastu' ? (
                    <View
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 12,
                        backgroundColor: f.tintBg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <VastuIcon size={26} color={f.tint} />
                    </View>
                  ) : (
                    <IconBadge icon={f.icon} color={f.tint} bg={f.tintBg} size={38} />
                  )}
                  <AppText bold size={12} color={colors.primaryDark} center>
                    {tr(f.title)}
                  </AppText>
                </Card>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: colors.bg, flexGrow: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  heroCard: { gap: spacing.sm + 2 },
  heroHeader: { gap: 4 },
  heroSubRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  ctaPill: {
    minHeight: 36,
    justifyContent: 'center',
    backgroundColor: colors.heroSurface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.heroAlertBg,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  heroGrid: {
    flexDirection: 'row',
    backgroundColor: colors.heroSurface,
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  stacked: { flexDirection: 'column', gap: 8 },
  heroRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', justifyContent: 'space-between', gap: 4 },
  heroCol: { flex: 1, gap: 2 },
  heroDivider: { width: 1, backgroundColor: colors.heroDivider },
  heroChip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.heroSurface,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginRight: 6,
    marginBottom: 4,
  },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  cell: { width: '50%', padding: spacing.xs },
  tile: { flexGrow: 1, alignItems: 'stretch', gap: 6, minHeight: 110, justifyContent: 'space-between', padding: spacing.sm + 4 },
  tileHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tileBadge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 2,
  },
  bannerCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  toolsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  toolCell: { width: '33.333%', padding: spacing.xs },
  toolTile: { flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.xs },
});
