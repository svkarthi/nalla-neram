import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useMemo, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { chandrashtamaRashi } from '../astro/dayExtras';
import { formatHolidayBadge, holidaysOn } from '../astro/holidays';
import { GREGORIAN_MONTHS, NAKSHATRAS, PLANETS, RASHIS, SPECIAL_DAYS, TAMIL_MONTHS, TAMIL_YEARS, WEEKDAYS, tithiName } from '../astro/names';
import { upcoming } from '../../features/nalla-neram/upcoming';
import { formatClock, formatClockRange, sameDate, toLocal, type CivilDate } from '../astro/time';
import { FEATURES, type FeatureTile } from '../../features/registry';
import { MiniDaylightBar } from '../../features/nalla-neram/components/DaylightTimeline';
import { activeGoodHora, isKarinaalDay, nallaNeramDay, statusAt } from '../../features/nalla-neram/logic';
import { todayPadhigamRecommendation } from '../../features/padhigam/data';
import MangalyamIcon from '../components/MangalyamIcon';
import ObservanceIcon from '../components/ObservanceIcon';
import PlacePicker from '../components/PlacePicker';
import RasiChakraIcon from '../components/RasiChakraIcon';
import VastuIcon from '../components/VastuIcon';
import InfoNote from '../components/InfoNote';
import { AppText, Card, IconBadge, PillButton, SectionHeader, Segmented, useBottomInset } from '../components/ui';
import { useContentDimensions } from '../hooks/useContentDimensions';
import { useLang } from '../hooks/useLang';
import { useNow } from '../hooks/useNow';
import { usePlace } from '../hooks/usePlace';
import type { Lang } from '../i18n';
import { DESTINATION_BY_ID } from '../navigation/destinations';
import type { RootStackParamList } from '../navigation/types';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { markReviewPrompted, recordVisitDay, setLanguage, setOnboardingDismissed } from '../store/settingsSlice';
import { useTheme } from '../themeContext';
import { spacing } from '../theme';
import { localDateKey, requestNativeReview, shouldPromptForReview } from '../utils/storeReview';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { t: tn } = useTranslation('nallaNeram');
  const { tr } = useLang();
  const { colors, seniorMode, isDark } = useTheme();
  const tileTintBg = (f: FeatureTile) => (isDark ? f.tint + '24' : f.tintBg);
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const place = usePlace();
  const now = useNow();
  const bottomInset = useBottomInset();
  const { width, fontScale } = useContentDimensions();
  const stacked = width / fontScale < 435 || seniorMode;
  const tileWidth = seniorMode || width / fontScale < 290 ? '100%' : width >= 960 ? '25%' : width >= 640 ? '33.333%' : '50%';
  const basis = useAppSelector((s) => s.profile.dayPartBasis) ?? 'sun';
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);
  const birthNakshatra = useAppSelector((s) => s.profile.birthNakshatra);
  const members = useAppSelector((s) => s.profile.members) ?? [];
  const activeMemberId = useAppSelector((s) => s.profile.activeMemberId) ?? null;
  const activeMember = activeMemberId ? members.find((m) => m.id === activeMemberId) : undefined;
  const language = useAppSelector((s) => s.settings.language);
  const onboardingDismissed = useAppSelector((s) => s.settings.onboardingDismissed) ?? false;
  const favorites = useAppSelector((s) => s.settings.favorites) ?? [];
  const reviewVisitDays = useAppSelector((s) => s.settings.reviewVisitDays) ?? 0;
  const lastVisitDate = useAppSelector((s) => s.settings.lastVisitDate) ?? null;
  const lastReviewPromptAt = useAppSelector((s) => s.settings.lastReviewPromptAt) ?? null;
  const reviewAttemptedRef = useRef(false);

  // Quietly track distinct active days and trigger Google Play's native In-App Review after 2+ days.
  useEffect(() => {
    const key = localDateKey();
    if (lastVisitDate !== key) {
      dispatch(recordVisitDay(key));
    }
  }, [dispatch, lastVisitDate]);

  useEffect(() => {
    if (Platform.OS === 'web' || !onboardingDismissed || reviewAttemptedRef.current) return;
    if (!shouldPromptForReview(reviewVisitDays, lastReviewPromptAt)) return;
    reviewAttemptedRef.current = true;
    const timer = setTimeout(() => {
      void requestNativeReview().then((shown) => {
        if (shown) dispatch(markReviewPrompted(Date.now()));
      });
    }, 2500);
    return () => clearTimeout(timer);
  }, [dispatch, lastReviewPromptAt, onboardingDismissed, reviewVisitDays]);

  const today = useMemo(() => toLocal(now, place).date, [now, place]);
  const { y, m, d } = today;
  const day = useMemo(() => nallaNeramDay({ y, m, d }, place, basis), [y, m, d, place, basis]);
  const todayHolidays = useMemo(
    () => holidaysOn({ y, m, d }, day.specials.map((s) => s.id)),
    [y, m, d, day.specials],
  );

  const { tamil } = day.panchang;
  const nowMs = now.getTime();
  const primaryStatus = statusAt(day, nowMs);
  const goodHora = activeGoodHora(day, nowMs);
  const karinaal = isKarinaalDay(day);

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
  const { windows, observance, good } = useMemo(
    () => upcoming(day, { birthNakshatra, birthRashi }),
    [day, birthNakshatra, birthRashi],
  );
  // F3: Next status uses strictly displayed Nalla Neram slots & distinguishes tomorrow's slot!
  const next = windows.find((w) => w.end > nowMs);
  const remaining = next ? Math.ceil((next.start - nowMs) / 60000) : 0;
  const duration = t(remaining >= 60 ? 'home.hours' : 'home.minutes', {
    h: Math.floor(remaining / 60),
    m: remaining % 60,
  });
  const statusAvoid = primaryStatus && (primaryStatus.kind === 'rahu' || primaryStatus.kind === 'yama' || primaryStatus.kind === 'kuligai');
  const primaryLine = statusAvoid
    ? tn(`now.${primaryStatus.kind}`, { time: formatClock(primaryStatus.until, place) })
    : next
      ? remaining <= 0
        ? t('home.activeTime', { time: formatClock(next.end, place) })
        : next.isTomorrow
          ? t('home.nextTomorrow', { time: formatClock(next.start, place) })
          : t('home.nextTime', { duration })
      : t('home.noMoreToday');

  const afterAvoid = statusAvoid && next
    ? t(next.isTomorrow ? 'home.nextTomorrow' : 'home.nextAt', { time: formatClock(next.start, place) })
    : '';
  const horaLine = goodHora ? t('home.horaiActive', {
    planet: tr(PLANETS[goodHora.planet]), time: formatClock(goodHora.end, place),
  }) : '';
  const timelineLabel = [
    primaryLine, afterAvoid, horaLine, karinaal && t('home.karinaalNote'),
    tn('timeline.title'), formatClockRange({ start: day.panchang.sunrise, end: day.panchang.sunset }, place),
    ...windows.filter(w => !w.isTomorrow).map(w => tn('timeline.good') + ' ' + formatClockRange(w, place)),
    ...[day.rahu, day.yama, day.kuligai].map(w => tn('timeline.avoid') + ' ' + formatClockRange(w, place)),
  ].filter(Boolean).join('. ');

  const shortDate = (value: CivilDate) =>
    sameDate(value, today) ? t('datetime.today') : `${value.d} ${tr(GREGORIAN_MONTHS[value.m - 1])}`;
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

  // N2: Only show pinned shortcuts that aren't permanently in the daily grid, and omit them from the bottom row so nothing duplicates.
  const dailyIds = new Set(dailyFeatures.map((f) => f.id));
  const pinnedDestinations = favorites
    .filter((id) => !dailyIds.has(id))
    .map((id) => DESTINATION_BY_ID[id])
    .filter((d): d is NonNullable<typeof d> => Boolean(d));
  const pinnedIds = new Set(pinnedDestinations.map((d) => d.id));
  const visibleToolFeatures = toolFeatures.filter((f) => !pinnedIds.has(f.id));

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <Card variant="hero" style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={styles.flex}>
              <AppText size={14} color={colors.heroAccent}>
                {d} {tr(GREGORIAN_MONTHS[m - 1])} {y} · {tr(WEEKDAYS[day.weekday])}
              </AppText>
              <AppText bold size={19} color={colors.heroText}>
                {tr(TAMIL_YEARS[tamil.yearIndex])} · {tr(TAMIL_MONTHS[tamil.month])} {tamil.day}
              </AppText>
            </View>
            <InfoNote topic="start" color={colors.heroAccent} />
          </View>
          <View style={styles.heroSubRow}>
            <PlacePicker variant="hero" label={t('place.chooseCurrent')} />
            <Pressable
              accessibilityRole="button"
              hitSlop={5}
              accessibilityLabel={t('home.viewDay')}
              style={[styles.ctaPill, { backgroundColor: colors.heroSurface }]}
              onPress={() => navigation.navigate('NallaNeram')}
            >
              <AppText size={12} bold color={colors.heroAccent}>
                {t('home.details')}
              </AppText>
            </Pressable>
          </View>
          {activeMember ? (
            <AppText size={11} color={colors.heroMuted}>
              {t('home.activeProfile', { name: activeMember.name })}
            </AppText>
          ) : null}
        </View>

        {myChandrashtama && birthRashi !== null ? (
          <View style={[styles.heroAlert, { backgroundColor: colors.heroAlertBg }]}>
            <MaterialCommunityIcons name="alert-circle" size={16} color="#FFD8D8" />
            <AppText bold size={12} color="#FFD8D8" style={styles.flex}>
              {tn('chandrashtama.personalAlert', { rashi: tr(RASHIS[birthRashi]), until: myChandrashtamaUntil })}
            </AppText>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('NallaNeram')}
          style={[styles.heroGrid, { backgroundColor: colors.heroSurface }, stacked && styles.stacked]}
        >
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
          {!stacked && <View style={[styles.heroDivider, { backgroundColor: colors.heroDivider }]} />}
          <View style={stacked ? styles.heroRow : styles.heroCol}>
            <AppText size={12} bold color="#FFB4A9">
              {tn('avoid.rahu')}
            </AppText>
            <AppText bold size={15} color={colors.heroText}>
              {formatClockRange(day.rahu, place)}
            </AppText>
          </View>
        </Pressable>

        {/* F3: Clear, honest timing status dot + slim sunrise-to-sunset bar */}
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('NallaNeram')}
          accessibilityLabel={timelineLabel}
          accessibilityHint={t('home.openTimings')}
          style={styles.statusBlock}
        >
          {!statusAvoid && <View style={styles.statusLineRow}>
            {primaryStatus?.kind === 'good' && (
              <View style={[styles.statusDot, { backgroundColor: '#4ADE80' }]} />
            )}
            <AppText size={13} bold color={colors.heroAccent} style={{ flexShrink: 1 }}>
              {primaryLine}
            </AppText>
          </View>}
          {afterAvoid ? <AppText size={13} bold color={colors.heroText}>{afterAvoid}</AppText> : null}
          {horaLine ? <AppText size={12} color={colors.heroMuted}>{horaLine}</AppText> : null}
          {karinaal ? (
            <AppText size={11} bold color="#FFD8D8">
              {t('home.karinaalNote')}
            </AppText>
          ) : null}
          <MiniDaylightBar day={day} place={place} nowMs={nowMs} />
        </Pressable>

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
                  {formatHolidayBadge(h, tr)}
                </AppText>
              </View>
            ))}
            {day.specials.map((s) => (
              <View
                key={s.id}
                style={[
                  styles.heroChip,
                  { backgroundColor: s.id === 'karinaal' ? '#9E2A2B' : colors.heroSurface },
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

      {/* U1: Skippable inline first-use language/city strip (never blocks today's times) */}
      {!onboardingDismissed ? (
        <Card variant="tinted" style={styles.firstUseCard}>
          <View style={styles.firstUseHead}>
            <View style={styles.flex}>
              <AppText bold size={13} color={colors.primaryDark}>
                {t('home.firstUseTitle')}
              </AppText>
              <AppText size={11} color={colors.muted}>
                {t('home.firstUseHint')}
              </AppText>
            </View>
            <PillButton
              label={t('common.skip')}
              compact
              onPress={() => dispatch(setOnboardingDismissed(true))}
            />
          </View>
          <Segmented<Lang>
            value={language}
            onChange={(l) => dispatch(setLanguage(l))}
            options={[
              { value: 'ta', label: 'தமிழ்' },
              { value: 'en', label: 'English' },
            ]}
          />
          <PlacePicker label={t('place.chooseCurrent')} />
        </Card>
      ) : null}

      {/* N2: Clean daily header with All tools shortcut (Search is already in the top app bar) */}
      <SectionHeader
        icon="calendar-today"
        title={t('datetime.today')}
        right={
          <PillButton
            compact
            icon="view-grid-outline"
            label={t('search.tools')}
            accessibilityLabel={t('home.allTools')}
            onPress={() => navigation.navigate('AllTools')}
          />
        }
      />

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
                    <View style={[styles.customIconBox, { backgroundColor: tileTintBg(f) }]}>
                      <ObservanceIcon id="karthigaiDeepam" size={30} onDark={isDark} />
                    </View>
                  ) : f.customIcon === 'rasiChakra' ? (
                    <View style={[styles.customIconBox, { backgroundColor: tileTintBg(f) }]}>
                      <RasiChakraIcon size={24} color={f.tint} />
                    </View>
                  ) : (
                    <IconBadge icon={f.icon} color={f.tint} bg={tileTintBg(f)} size={42} />
                  )}
                  <MaterialCommunityIcons name="chevron-right" size={18} color={colors.muted} />
                </View>
                <AppText bold size={15} color={colors.primaryDark}>
                  {tr(f.title)}
                </AppText>
                {preview ? (
                  <View style={[styles.tileBadge, { backgroundColor: colors.surface }]}>
                    <AppText size={11} bold color={colors.primaryDark}>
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
            <IconBadge icon={bannerTile.icon} color={bannerTile.tint} bg={tileTintBg(bannerTile)} size={48} />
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

      {/* N2: Optional user-pinned favourites (default 0, max 4) */}
      {pinnedDestinations.length > 0 ? (
        <>
          <SectionHeader
            icon="pin-outline"
            title={t('home.favoritesTitle')}
            right={
              <Pressable accessibilityRole="button" onPress={() => navigation.navigate('AllTools')} hitSlop={8}>
                <AppText size={12} bold color={colors.primary}>
                  {t('home.manageFavorites')}
                </AppText>
              </Pressable>
            }
          />
          <View style={styles.quickRow}>
            {pinnedDestinations.map((dest) => (
              <PillButton
                key={dest.id}
                icon={dest.icon}
                label={tr(dest.title)}
                onPress={() => dest.open(navigation as never)}
              />
            ))}
          </View>
        </>
      ) : null}

      {visibleToolFeatures.length > 0 ? (
        <>
          <SectionHeader icon="view-grid-outline" title={t('home.toolsTitle')} />
          <View style={styles.toolsGrid}>
            {visibleToolFeatures.map((f) => (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                onPress={() => openFeature(f)}
                style={({ pressed }) => [
                  styles.toolCell,
                  (seniorMode || width / fontScale < 325) && { width: '50%' },
                  pressed && styles.pressed,
                ]}
              >
                <Card style={styles.toolTile}>
                  {f.customIcon === 'muhurtham' ? (
                    <View style={[styles.toolIconBox, { backgroundColor: tileTintBg(f) }]}>
                      <MangalyamIcon size={28} />
                    </View>
                  ) : f.customIcon === 'vastu' ? (
                    <View style={[styles.toolIconBox, { backgroundColor: tileTintBg(f) }]}>
                      <VastuIcon size={26} color={f.tint} />
                    </View>
                  ) : (
                    <IconBadge icon={f.icon} color={f.tint} bg={tileTintBg(f)} size={38} />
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
  container: { padding: spacing.md, gap: spacing.md, flexGrow: 1 },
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  heroGrid: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  stacked: { flexDirection: 'column', gap: 8 },
  heroRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', justifyContent: 'space-between', gap: 4 },
  heroCol: { flex: 1, gap: 2 },
  heroDivider: { width: 1 },
  statusBlock: { gap: 4 },
  statusLineRow: {
    flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start',
    maxWidth: '100%', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  heroChip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginRight: 6,
    marginBottom: 4,
  },
  firstUseCard: { gap: spacing.sm },
  firstUseHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  cell: { width: '50%', padding: spacing.xs },
  tile: { flexGrow: 1, alignItems: 'stretch', gap: 6, minHeight: 110, justifyContent: 'space-between', padding: spacing.sm + 4 },
  tileHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  customIconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  toolIconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileBadge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 2,
  },
  bannerCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  toolsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  toolCell: { width: '50%', padding: spacing.xs },
  toolTile: { flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.xs },
});
