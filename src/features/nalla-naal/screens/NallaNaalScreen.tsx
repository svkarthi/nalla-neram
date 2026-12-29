import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GREGORIAN_MONTHS, NAKSHATRAS, PAKSHA, SPECIAL_DAYS, TAMIL_MONTHS, WEEKDAYS, YOGAS, karanaName, tithiName } from '@core/astro/names';
import { HOLIDAY_KIND_LABEL, holidaysOn } from '@core/astro/holidays';
import { tithiSeverity } from '@core/astro/inauspicious';
import { pakshaOf } from '@core/astro/panchang';
import type { SpecialId } from '@core/astro/specialDays';
import type { Place } from '@core/astro/sunrise';
import { addDays, daysBetween, formatClock, formatClockRange, localInstant, toLocal } from '@core/astro/time';
import { NavigationContext } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import BottomSheet from '@core/components/BottomSheet';
import CalendarEventSheet from '@core/components/CalendarEventSheet';
import ExpandableSection from '@core/components/ExpandableSection';
import FamilySwitcher from '@core/components/FamilySwitcher';
import InfoNote from '@core/components/InfoNote';
import ObservanceIcon, { MuhurthamIcon, OBSERVANCE_COLOR, primaryObservance } from '@core/components/ObservanceIcon';
import PlacePicker from '@core/components/PlacePicker';
import ReminderDayChip from '@core/components/ReminderDayChip';
import { AppText, Button, Card, Chip, EmptyState, PillButton, Stepper, useBottomInset } from '@core/components/ui';
import { useContentDimensions } from '@core/hooks/useContentDimensions';
import { useLang } from '@core/hooks/useLang';
import { useNow } from '@core/hooks/useNow';
import { usePlace } from '@core/hooks/usePlace';
import type { RootStackParamList } from '@core/navigation/types';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { setPlannerView, setReminderDays, setReminders } from '@core/store/settingsSlice';
import { colors as defaultColors, spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import type { CalendarEventInput } from '@core/utils/calendarEvent';
import { hapticSuccess, hapticTap } from '@core/utils/haptics';
import { formatProfileSummary } from '@core/utils/profile';
import { REMINDABLE_SPECIALS, allowReminders } from '@core/utils/reminders';
import { useContext, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { labels as weddingLabels, reasons as weddingReasons } from '../../porutham/weddingLabels';
import { weddingDay, type WeddingDay } from '../../porutham/muhurtham';
import { eclipsePeaks } from '../../porutham/planets';
import DayTimes from '../../nalla-neram/components/DayTimes';
import { nallaNeramDay } from '../../nalla-neram/logic';
import DayCardSkeleton from '../components/DayCardSkeleton';
import { PURPOSES, PURPOSE_BY_ID, type PurposeId } from '../data/purposes';
import { judgeMonthDays, monthDays, nextGoodDay, type DayVerdict, type Grade, type MonthDay } from '../logic';

/** The Nalla Neram of one day, computed only when the day is opened. */
function DayDetail({ verdict, place, purposeName }: { verdict: DayVerdict; place: Place; purposeName: string }) {
  const { t } = useTranslation('nallaNaal');
  const { t: tn } = useTranslation('nallaNeram');
  const { t: tc } = useTranslation();
  const { tr, lang } = useLang();
  const { colors } = useTheme();
  const navigation = useContext(NavigationContext) as NativeStackNavigationProp<RootStackParamList> | undefined;
  const GRADE_COLOR: Record<Grade, string> = {
    excellent: colors.good,
    good: colors.good,
    fair: colors.ok,
    poor: colors.bad,
  };
  const basis = useAppSelector((s) => s.profile.dayPartBasis) ?? 'sun';
  const day = useMemo(() => verdict.wedding ? null : nallaNeramDay(verdict.date, place, basis), [verdict, place, basis]);

  const wedding = verdict.wedding;
  const best = wedding?.best;
  const status = !best ? weddingLabels.noWindows : best.status === 'good' ? weddingLabels.generalGood : weddingLabels[best.status];
  const details = [
    best && best.status !== 'avoid' && formatClockRange({ start: best.from, end: best.until }, place),
    ...(best?.status === 'avoid' ? best.avoid.filter(reason => wedding?.windows.every(w => w.avoid.includes(reason)))
      : best?.caution ?? []).map(reason => tr(weddingReasons[reason])),
  ].filter(Boolean).join(' · ');

  const shareVerdict = () => {
    const paksha = tr(PAKSHA[pakshaOf(verdict.tithi)]);
    const transitionLine =
      verdict.sunriseNakshatra !== verdict.nakshatra && verdict.nakshatraTransitionMs !== null
        ? [
            lang === 'ta'
              ? `உதய நட்சத்திரம்: ${tr(NAKSHATRAS[verdict.sunriseNakshatra])} → ${formatClock(verdict.nakshatraTransitionMs, place)} முதல் ${tr(NAKSHATRAS[verdict.nakshatra])} (காலை மதிப்பீடு: ${formatClock(verdict.assessmentTimeMs, place)})`
              : `Sunrise star: ${tr(NAKSHATRAS[verdict.sunriseNakshatra])} → changes to ${tr(NAKSHATRAS[verdict.nakshatra])} at ${formatClock(verdict.nakshatraTransitionMs, place)} (morning verdict at ${formatClock(verdict.assessmentTimeMs, place)})`,
          ]
        : [];
    const lines = [
      `📅 ${verdict.date.d} ${tr(GREGORIAN_MONTHS[verdict.date.m - 1])} ${verdict.date.y} (${tr(WEEKDAYS[verdict.weekday])})`,
      `🗓 ${tr(TAMIL_MONTHS[verdict.tamil.month])} ${verdict.tamil.day} · ${paksha} · ${tr(place.name)}`,
      wedding ? ['✨ ' + purposeName, tr(status), details].filter(Boolean).join(' · ') : `✨ ${purposeName}: ${t(`grade.${verdict.grade}`)} (${verdict.score}/100)`,
      `📜 ${tr(tithiName(verdict.tithi))} (${paksha}) · ${tr(NAKSHATRAS[verdict.nakshatra])}`,
      ...transitionLine,
      ...(verdict.specials.length > 0 ? [`🪔 ${verdict.specials.map((s) => tr(SPECIAL_DAYS[s.id])).join(', ')}`] : []),
      ...(day && day.muhurthaWindows.length > 0
        ? [`🪔 ${tn('good.muhurtham')}: ${day.muhurthaWindows.map((w) => formatClockRange(w, place)).join(', ')}`]
        : []),
      day ? `⛔ ${tn('avoid.rahu')}: ${formatClockRange(day.rahu, place)}` : tr(weddingLabels.publicNote),
    ];
    void Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  return (
    <View style={styles.gap}>
      {wedding && !!details && <AppText bold color={GRADE_COLOR[verdict.grade]}>{details}</AppText>}
      {verdict.sunriseNakshatra !== verdict.nakshatra && verdict.nakshatraTransitionMs !== null ? (
        <Card variant="tinted" style={{ paddingVertical: 8, paddingHorizontal: 10 }}>
          <AppText size={12} color={colors.muted}>
            {lang === 'ta'
              ? `உதய நட்சத்திரம்: ${tr(NAKSHATRAS[verdict.sunriseNakshatra])} → ${formatClock(verdict.nakshatraTransitionMs, place)} முதல் ${tr(NAKSHATRAS[verdict.nakshatra])} (காலை மதிப்பீடு: ${formatClock(verdict.assessmentTimeMs, place)})`
              : `Sunrise star: ${tr(NAKSHATRAS[verdict.sunriseNakshatra])} → changes to ${tr(NAKSHATRAS[verdict.nakshatra])} at ${formatClock(verdict.nakshatraTransitionMs, place)} (morning verdict at ${formatClock(verdict.assessmentTimeMs, place)})`}
          </AppText>
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <PillButton
          icon="share-variant-outline"
          label={t('common.share', { ns: 'translation' })}
          onPress={shareVerdict}
        />
        {navigation ? (
          <PillButton
            icon="help-circle-outline"
            label={tc('rulebook.whyResult', { defaultValue: tr({ ta: 'இந்த முடிவு ஏன்?', en: 'Why this result?' }) })}
            onPress={() => {
              hapticTap();
              navigation.navigate('Rulebook', { section: 'nallaNaal' });
            }}
          />
        ) : null}
      </View>
      {day && <>
        <AppText bold size={16} color={colors.primaryDark}>
          {t('details.timesTitle')}
        </AppText>
        <DayTimes day={day} date={verdict.date} place={place} compact />
      </>}
    </View>
  );
}

type FilterMode = 'good' | 'all' | 'muhurtham' | 'viratham' | 'holidays';

type Props = {
  route?: { params?: RootStackParamList['NallaNaal'] };
};

function NallaNaalContent({ initialFilter = 'all', reading, date }: NonNullable<RootStackParamList['NallaNaal']>) {
  const { t } = useTranslation('nallaNaal');
  const { tr, lang } = useLang();
  const { colors, isDark, touchMin } = useTheme();
  const { width } = useContentDimensions();
  // Give the seven columns room before spending space on outer and inner gutters.
  const calendarGutter = Math.max(0, Math.min(spacing.md, Math.floor((width - 7 * touchMin - 2) / 4)));
  const GRADE_COLOR: Record<Grade, string> = {
    excellent: colors.good,
    good: colors.good,
    fair: colors.ok,
    poor: colors.bad,
  };
  const dispatch = useAppDispatch();
  const place = usePlace();
  const now = useNow(60_000);
  const bottomInset = useBottomInset();
  const navigation = useContext(NavigationContext) as NativeStackNavigationProp<RootStackParamList> | undefined;
  const profile = useAppSelector((s) => s.profile);
  const { birthNakshatra, birthRashi } = reading ?? profile;
  const { reminders, reminderDays: storedReminderDays } = useAppSelector((s) => s.settings);
  const reminderDays = useMemo(() => storedReminderDays ?? [], [storedReminderDays]);
  const activeReminderSet = useMemo(() => new Set<SpecialId>(reminders ? reminderDays : []), [reminders, reminderDays]);

  const [reminderSheetOpen, setReminderSheetOpen] = useState(false);
  const [draftReminders, setDraftReminders] = useState<SpecialId[]>([]);
  const [savingReminders, setSavingReminders] = useState(false);
  const [calendarEvent, setCalendarEvent] = useState<{ event: CalendarEventInput; dateSummary: string; timeSummary: string } | null>(null);

  const openReminderSheet = (preselect?: SpecialId) => {
    hapticTap();
    const base = reminders && Platform.OS !== 'web' ? [...reminderDays] : [];
    if (Platform.OS !== 'web' && preselect && REMINDABLE_SPECIALS.includes(preselect) && !base.includes(preselect)) {
      base.push(preselect);
    }
    setDraftReminders(base);
    setReminderSheetOpen(true);
  };

  const toggleDraftReminder = (id: SpecialId) => {
    setDraftReminders((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const saveReminders = async (nextList: SpecialId[]) => {
    setSavingReminders(true);
    try {
      const enabled = nextList.length > 0;
      if (enabled && !(await allowReminders())) {
        Alert.alert(t('reminders.denied'));
        return;
      }
      dispatch(setReminderDays(nextList));
      dispatch(setReminders(enabled));
      hapticSuccess();
      setReminderSheetOpen(false);
      Alert.alert(t(enabled ? 'reminders.saved' : 'reminders.cleared'));
    } catch {
      Alert.alert(t('reminders.denied'));
    } finally {
      setSavingReminders(false);
    }
  };

  const todayLocal = useMemo(() => toLocal(now, place).date, [now, place]);

  const [purposeId, setPurposeId] = useState<PurposeId>('general');
  const [cursor, setCursor] = useState<{ y: number; m: number } | null>(() => {
    if (date) return date;
    if (reading && initialFilter === 'good') {
      return nextGoodDay(addDays(todayLocal, -1), place, reading) ?? null;
    }
    return null;
  });
  const [filter, setFilter] = useState<FilterMode>(initialFilter);
  const viewMode = useAppSelector(s => s.settings.plannerView) ?? 'list';
  const [showPast, setShowPast] = useState(Boolean(date && date.y === todayLocal.y && date.m === todayLocal.m && date.d < todayLocal.d));
  const [purposeOpen, setPurposeOpen] = useState(false);
  const viratham = filter === 'viratham';
  const holidayMode = filter === 'holidays';
  const [expanded, setExpanded] = useState<number | null>(date?.d ?? null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const cardYRef = useRef<Record<number, number>>({});

  const toggleDayCard = (dayNum: number, forceOpen: boolean) => {
    if (forceOpen) return;
    hapticTap();
    setExpanded((prev) => (prev === dayNum ? null : dayNum));
  };

  const month = cursor ?? { y: todayLocal.y, m: todayLocal.m };
  const shiftMonth = (delta: number) => {
    const first = addDays({ y: month.y, m: month.m, d: 1 }, delta > 0 ? 32 : -1);
    setShowPast(false);
    setCursor({ y: first.y, m: first.m });
    setExpanded(null);
  };

  const monthKey = `${month.y}-${month.m}-${place.id}`;
  const weddingView = !viratham && !holidayMode && (filter === 'muhurtham' || purposeId === 'marriage');
  const [data, setData] = useState<{ key: string; days: MonthDay[] } | null>(null);
  const [weddingMonth, setWeddingMonth] = useState<{ key: string; days: WeddingDay[] } | null>(null);
  const weddings = weddingMonth?.key === monthKey ? weddingMonth.days : undefined;
  useEffect(() => {
    const timer = setTimeout(() => setData({ key: monthKey, days: monthDays(month.y, month.m, place) }), 180);
    return () => clearTimeout(timer);
  }, [monthKey, month.y, month.m, place]);

  useEffect(() => {
    if (!weddingView || weddings || data?.key !== monthKey) return;
    const days = data.days;
    let timer = setTimeout(() => {
      const results: WeddingDay[] = [];
      const peaks = eclipsePeaks(localInstant(days[0].panchang.date, 0, place),
        localInstant(addDays(days[days.length - 1].panchang.date, 1), 0, place));
      // Reuse the same month across purposes and profiles. Yield between
      // batches to keep swiping responsive on slower devices.
      const run = () => {
        const deadline = Date.now() + 10;
        do {
          results.push(weddingDay(days[results.length].panchang.date, place, null, peaks));
        } while (results.length < days.length && Date.now() < deadline);
        if (results.length < days.length) timer = setTimeout(run, 1);
        else setWeddingMonth({ key: monthKey, days: results });
      };
      run();
    }, 1);
    return () => clearTimeout(timer);
  }, [monthKey, data, place, weddingView, weddings]);

  const verdicts = useMemo(() => data?.key === monthKey && (!weddingView || weddings)
    ? judgeMonthDays(data.days, PURPOSE_BY_ID[viratham ? 'general' : weddingView ? 'marriage' : purposeId],
      { birthNakshatra, birthRashi }, weddings) : null,
  [data, weddings, monthKey, weddingView, viratham, purposeId, birthNakshatra, birthRashi]);

  useEffect(() => {
    if (expanded === null || viewMode !== 'list') return;
    const timer = setTimeout(() => {
      const y = cardYRef.current[expanded];
      if (y !== undefined) {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [expanded, viewMode, verdicts]);

  const visible = useMemo(() => {
    if (verdicts === null) return [];
    if (filter === 'good') return verdicts.filter(v => v.grade === 'good' || v.grade === 'excellent');
    if (filter === 'muhurtham') return verdicts.filter(v => v.grade !== 'poor');
    if (filter === 'viratham') return verdicts.filter((v) => v.specials.some((s) => s.id !== 'karinaal'));
    if (filter === 'holidays') return verdicts.filter((v) => holidaysOn(v.date, v.specials.map((s) => s.id)).length > 0);
    return verdicts;
  }, [verdicts, filter]);

  const currentMonth = month.y === todayLocal.y && month.m === todayLocal.m;
  const list = currentMonth && !showPast ? visible.filter(v => v.date.d >= todayLocal.d) : visible;
  const jumpToday = () => {
    setCursor(null);
    setShowPast(false);
    if (!viratham) setFilter('all');
    setExpanded(viewMode === 'calendar' ? todayLocal.d : null);
  };

  const selectedVerdict = visible.find(v => v.date.d === expanded);

  const purposeName = tr(PURPOSE_BY_ID[weddingView ? 'marriage' : purposeId].name);
  const weddingLabel = (v: DayVerdict) => {
    const best = v.wedding?.best;
    return tr(!best ? weddingLabels.noWindows : best.status === 'good' ? weddingLabels.generalGood : weddingLabels[best.status]);
  };
  const profileSummary = formatProfileSummary(birthNakshatra, birthRashi, tr);

  const renderCard = (v: DayVerdict, forceOpen = false) => {
    if (holidayMode) {
      const days = daysBetween(todayLocal, v.date);
      const when = days === 0 ? t('datetime.today') : days === 1 ? t('tomorrow') : days > 1 ? t('daysAway', { days }) : '';
      const dayHols = holidaysOn(v.date, v.specials.map((s) => s.id));
      if (!dayHols.length) return null;
      return (
        <Card key={v.date.d} style={styles.gap}>
          <AppText size={13} bold color={colors.muted}>
            {v.date.d} {tr(GREGORIAN_MONTHS[v.date.m - 1])} · {tr(WEEKDAYS[v.weekday])} ·{' '}
            {t('tamilShort', { month: tr(TAMIL_MONTHS[v.tamil.month]), day: v.tamil.day })}
            {when && ` · ${when}`}
          </AppText>
          {dayHols.map((h) => (
            <View key={h.id} style={styles.row}>
              <MaterialCommunityIcons
                name={h.kind === 'govt' ? 'flag-outline' : 'bank-outline'}
                size={20}
                color={h.kind === 'govt' ? colors.holidayGovt : colors.holidayOffice}
              />
              <AppText bold color={colors.primaryDark} style={styles.flex}>
                {tr(h.name)}
              </AppText>
              <Chip
                label={tr(HOLIDAY_KIND_LABEL[h.kind])}
                color={h.kind === 'govt' ? colors.holidayGovt : colors.holidayOffice}
              />
            </View>
          ))}
        </Card>
      );
    }
    if (viratham) {
      const days = daysBetween(todayLocal, v.date);
      const when = days === 0 ? t('datetime.today') : days === 1 ? t('tomorrow') :
        days > 1 ? t('daysAway', { days }) : '';
      const events = v.specials.filter(s => s.id !== 'karinaal');
      if (!events.length) return null;
      return (
        <Card key={v.date.d} style={styles.gap}>
          <AppText size={13} bold color={colors.muted}>
            {v.date.d} {tr(GREGORIAN_MONTHS[v.date.m - 1])} · {tr(WEEKDAYS[v.weekday])}{when && ` · ${when}`}
          </AppText>
          {events.map(({ id, window }) => (
            <View key={id} style={styles.gap}>
              <View style={styles.row}>
                <ObservanceIcon id={id} size={28} />
                <View style={styles.flex}>
                  <AppText bold color={colors.primaryDark}>{tr(SPECIAL_DAYS[id])}</AppText>
                  {window && <AppText size={13}>
                    {id === 'sankashti' ? t('sankashtiWindow', { time: formatClockRange(window, place) }) : formatClockRange(window, place)}
                  </AppText>}
                </View>
                <InfoNote topic={id} date={v.date} />
              </View>
              <View style={styles.wrap}>
                <PillButton
                  icon="calendar-plus"
                  compact
                  label={t('common.addToCalendar', { ns: 'translation' })}
                  onPress={() =>
                    setCalendarEvent({
                      event: {
                        title: tr(SPECIAL_DAYS[id]),
                        location: tr(place.name),
                        timezone: place.timeZone ?? 'UTC',
                        ...(window ? { startMs: window.start, endMs: window.end } : { allDayDate: v.date }),
                      },
                      dateSummary: `${v.date.d} ${tr(GREGORIAN_MONTHS[v.date.m - 1])} ${v.date.y}`,
                      timeSummary: window
                        ? id === 'sankashti'
                          ? t('sankashtiWindow', { time: formatClockRange(window, place) })
                          : formatClockRange(window, place)
                        : t('common.calendarAllDay', { ns: 'translation' }),
                    })
                  }
                />
                {REMINDABLE_SPECIALS.includes(id) && Platform.OS !== 'web' && (
                  <PillButton
                    icon={activeReminderSet.has(id) ? 'bell-ring-outline' : 'bell-plus-outline'}
                    active={activeReminderSet.has(id)}
                    compact
                    label={t(activeReminderSet.has(id) ? 'booked' : 'reminders.button')}
                    accessibilityLabel={`${tr(SPECIAL_DAYS[id])} · ${t('reminders.button')}`}
                    onPress={() => openReminderSheet(id)}
                  />
                )}
              </View>
            </View>
          ))}
        </Card>
      );
    }
    const color = GRADE_COLOR[v.grade];
    const open = forceOpen || expanded === v.date.d;
    const isToday = v.date.y === todayLocal.y && v.date.m === todayLocal.m && v.date.d === todayLocal.d;
    const dayHolidays = holidaysOn(v.date, v.specials.map((s) => s.id));
    return (
      <View
        key={v.date.d}
        onLayout={(e) => {
          if (!forceOpen) cardYRef.current[v.date.d] = e.nativeEvent.layout.y;
        }}
      >
        <Card style={[styles.gap, isToday && { borderColor: colors.primary, borderWidth: 2 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            disabled={forceOpen}
            onPress={() => toggleDayCard(v.date.d, forceOpen)}
            style={({ pressed }) => [styles.gap, pressed && !forceOpen && { opacity: 0.86 }]}
          >
            <View style={styles.row}>
              <View style={[styles.dateBox, { backgroundColor: color + '14' }]}>
                <AppText bold size={21} color={colors.primaryDark} center>
                  {v.date.d}
                </AppText>
                <AppText size={10} bold color={colors.muted} center>
                  {tr(WEEKDAYS[v.weekday])}
                </AppText>
              </View>
              <View style={styles.flex}>
                <View style={styles.dateTitleRow}>
                  <AppText size={14} bold color={colors.primaryDark}>
                    {t('tamilShort', { month: tr(TAMIL_MONTHS[v.tamil.month]), day: v.tamil.day })}
                  </AppText>
                  {(() => {
                    const paksha = pakshaOf(v.tithi);
                    const waxing = paksha === 'shukla';
                    const fg = waxing ? (isDark ? '#FDE68A' : '#B45309') : (isDark ? '#CBD5E1' : '#475569');
                    const bg = waxing ? (isDark ? '#3A2B12' : '#FEF3C7') : (isDark ? '#2A2530' : '#F1F5F9');
                    return (
                      <View style={[styles.pakshaPill, { backgroundColor: bg }]}>
                        <MaterialCommunityIcons
                          name={waxing ? 'moon-waxing-crescent' : 'moon-waning-crescent'}
                          size={11}
                          color={fg}
                        />
                        <AppText size={10} bold color={fg}>
                          {tr(PAKSHA[paksha])}
                        </AppText>
                      </View>
                    );
                  })()}
                </View>
                <AppText size={12} color={colors.muted}>
                  <AppText
                    size={12}
                    color={tithiSeverity(v.tithi) === 'avoid' ? colors.bad : tithiSeverity(v.tithi) === 'caution' ? colors.ok : colors.muted}
                    bold={tithiSeverity(v.tithi) !== null}
                  >
                    {tr(tithiName(v.tithi))}
                  </AppText>
                  {' · '}
                  {tr(NAKSHATRAS[v.nakshatra])}
                </AppText>
              </View>
              {open && !forceOpen ? (
                <MaterialCommunityIcons name="chevron-up" size={20} color={colors.muted} />
              ) : null}
            </View>
            <View style={styles.badge}>
              <Chip label={weddingView ? weddingLabel(v) : open ? `${t(`grade.${v.grade}`)} · ${v.score}/100` : t(`grade.${v.grade}`)} color={color} style={styles.noMargin} />
            </View>
          </Pressable>
          {v.specials.length > 0 || dayHolidays.length > 0 ? (
            <View style={styles.wrap}>
              {dayHolidays.map((h) => {
                const hc = h.kind === 'govt' ? colors.holidayGovt : colors.holidayOffice;
                const nameText = tr(h.name);
                const kindText = tr(HOLIDAY_KIND_LABEL[h.kind]);
                const label = nameText.includes(kindText) ? nameText : `${nameText} · ${kindText}`;
                return (
                  <View key={h.id} style={[styles.obsChip, { backgroundColor: hc + '14', borderColor: hc + '66' }]}>
                    <MaterialCommunityIcons
                      name={h.kind === 'govt' ? 'flag-outline' : 'bank-outline'}
                      size={15}
                      color={hc}
                    />
                    <AppText size={12} bold color={hc} style={{ flexShrink: 1 }}>
                      {label}
                    </AppText>
                  </View>
                );
              })}
              {v.specials.map((s) => {
                const c = OBSERVANCE_COLOR[s.id];
                const remindable = REMINDABLE_SPECIALS.includes(s.id);
                const booked = activeReminderSet.has(s.id);
                const chipBody = (
                  <>
                    <ObservanceIcon id={s.id} size={20} />
                    <AppText size={12} bold color={c} style={{ flexShrink: 1 }}>
                      {tr(SPECIAL_DAYS[s.id])}
                    </AppText>
                    {booked ? <MaterialCommunityIcons name="bell-ring-outline" size={12} color={c} /> : null}
                  </>
                );
                if (!remindable) {
                  return (
                    <View key={s.id} style={[styles.obsChip, { backgroundColor: c + '16', borderColor: c + '66' }]}>
                      {chipBody}
                    </View>
                  );
                }
                const isWeb = Platform.OS === 'web';
                return (
                  <Pressable
                    key={s.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${tr(SPECIAL_DAYS[s.id])} · ${isWeb ? t('common.addToCalendar', { ns: 'translation' }) : t('reminders.button')}`}
                    hitSlop={4}
                    onPress={(e) => {
                      e.stopPropagation?.();
                      if (isWeb) {
                        setCalendarEvent({
                          event: {
                            title: tr(SPECIAL_DAYS[s.id]),
                            location: tr(place.name),
                            timezone: place.timeZone ?? 'UTC',
                            ...(s.window ? { startMs: s.window.start, endMs: s.window.end } : { allDayDate: v.date }),
                          },
                          dateSummary: `${v.date.d} ${tr(GREGORIAN_MONTHS[v.date.m - 1])} ${v.date.y}`,
                          timeSummary: s.window ? formatClockRange(s.window, place) : t('common.calendarAllDay', { ns: 'translation' }),
                        });
                      } else {
                        openReminderSheet(s.id);
                      }
                    }}
                    style={[
                      styles.obsChip,
                      {
                        minHeight: 44,
                        minWidth: 44,
                        justifyContent: 'center',
                        backgroundColor: c + '16',
                        borderColor: c + '66',
                      },
                    ]}
                  >
                    {chipBody}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {open ? (
            <View style={styles.gap}>
              {!weddingView && <>
                <View style={styles.wrap}>
                  {v.reasons.length === 0 ? (
                    <AppText size={13} color={colors.muted}>
                      {t('details.noReasons')}
                    </AppText>
                  ) : (
                    v.reasons.map((r) => (
                      <Chip
                        key={r.code}
                        label={t(`reason.${r.code}`, { name: r.name ? tr(r.name) : '' })}
                        color={r.good ? colors.good : colors.bad}
                      />
                    ))
                  )}
                </View>
                <AppText size={12} color={colors.muted}>
                  {t('details.yoga')}: {tr(YOGAS[v.yoga])} · {t('details.karana')}: {tr(karanaName(v.karana))}
                </AppText>
              </>}
              {navigation && weddingView && (
                <Button title={tr(weddingLabels.checkDate)} variant="outline"
                  onPress={() => navigation.navigate('Porutham', { weddingDate: v.date, venueId: place.id })} />
              )}
              <DayDetail verdict={v} place={place} purposeName={purposeName} />
              {!forceOpen ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => toggleDayCard(v.date.d, forceOpen)}
                  style={({ pressed }) => [styles.tapRow, { borderTopColor: colors.border }, pressed && { opacity: 0.72 }]}
                >
                  <AppText size={11} color={colors.muted} style={styles.tapHintText}>
                    {t('common.hide', { ns: 'translation' })}
                  </AppText>
                  <MaterialCommunityIcons name="chevron-up" size={16} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => toggleDayCard(v.date.d, forceOpen)}
              style={({ pressed }) => [styles.tapRow, { borderTopColor: colors.border }, pressed && { opacity: 0.72 }]}
            >
              <AppText size={11} color={colors.muted} style={styles.tapHintText}>
                {t('details.tapHint')}
              </AppText>
              <MaterialCommunityIcons name="chevron-down" size={16} color={colors.muted} />
            </Pressable>
          )}
        </Card>
      </View>
    );
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.flex}
      contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}
    >
      <View style={styles.controlsGroup}>
      <View style={styles.topBar}>
        <PlacePicker />
        <View style={styles.topActions}>
          {Platform.OS !== 'web' && (viratham || holidayMode) ? (
            <PillButton
              compact
              icon={activeReminderSet.size > 0 ? 'bell-ring-outline' : 'bell-plus-outline'}
              active={activeReminderSet.size > 0}
              label={
                activeReminderSet.size > 0
                  ? `${t('reminders.button')} (${activeReminderSet.size})`
                  : t('reminders.button')
              }
              onPress={() => openReminderSheet()}
            />
          ) : null}
          <View style={[styles.viewToggle, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('viewList')}
              accessibilityState={{ selected: viewMode === 'list' }}
              hitSlop={4}
              onPress={() => dispatch(setPlannerView('list'))}
              style={[styles.viewBtn, viewMode === 'list' && { backgroundColor: colors.primary }]}
            >
              <MaterialCommunityIcons
                name="format-list-bulleted"
                size={17}
                color={viewMode === 'list' ? colors.onPrimary : colors.primaryDark}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('viewCalendar')}
              accessibilityState={{ selected: viewMode === 'calendar' }}
              hitSlop={4}
              onPress={() => dispatch(setPlannerView('calendar'))}
              style={[styles.viewBtn, viewMode === 'calendar' && { backgroundColor: colors.primary }]}
            >
              <MaterialCommunityIcons
                name="calendar-month-outline"
                size={17}
                color={viewMode === 'calendar' ? colors.onPrimary : colors.primaryDark}
              />
            </Pressable>
          </View>
        </View>
      </View>

      {!viratham && !holidayMode && (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.utilityRow}>
            <PillButton compact icon="calendar-search" label={purposeName} accessibilityLabel={`${t('purpose')} ${purposeName}`}
              onPress={() => setPurposeOpen(true)} />
            {!weddingView && !reading && <PillButton compact icon="star-four-points-outline" label={profileSummary || t('profile.show')}
              onPress={() => navigation?.navigate('Profile')} />}
            {Platform.OS !== 'web' ? (
              <PillButton
                compact
                icon={activeReminderSet.size > 0 ? 'bell-ring-outline' : 'bell-plus-outline'}
                active={activeReminderSet.size > 0}
                label={
                  activeReminderSet.size > 0
                    ? `${t('reminders.button')} (${activeReminderSet.size})`
                    : t('reminders.button')
                }
                onPress={() => openReminderSheet()}
              />
            ) : null}
            {viewMode === 'list' && currentMonth && todayLocal.d > 1 && (
              <PillButton compact icon="history" active={showPast} label={t('earlier')}
                onPress={() => setShowPast(!showPast)} />
            )}
          </ScrollView>
          {weddingView && <AppText size={13} color={colors.muted}>{tr(weddingLabels.publicNote)}</AppText>}
        </>
      )}
      {!viratham && !holidayMode && !weddingView && (
        reading ? <AppText bold size={13} color={colors.primaryDark}>{profileSummary}</AppText>
          : <FamilySwitcher onManage={() => navigation?.navigate('Profile')} />
      )}
      <BottomSheet visible={purposeOpen} title={t('occasion')} titleAccessibilityLabel={t('purpose')} onClose={() => setPurposeOpen(false)}>
          <ScrollView showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {PURPOSES.map((p) => {
              const active = p.id === (weddingView ? 'marriage' : purposeId);
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    if (filter === 'muhurtham' && p.id !== 'marriage') setFilter('all');
                    setPurposeId(p.id);
                    setPurposeOpen(false);
                    setExpanded(null);
                  }}
                  style={({ pressed }) => [
                    styles.purpose,
                    { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <MaterialCommunityIcons name={p.icon} size={15} color={active ? '#fff' : colors.primary} />
                  <AppText size={13} style={styles.flex} bold={active} color={active ? '#fff' : colors.primaryDark}>
                    {tr(p.name)}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
      </BottomSheet>

      <Stepper
        label={`${tr(GREGORIAN_MONTHS[month.m - 1])} ${month.y}`}
        onPrev={() => shiftMonth(-1)}
        onNext={() => shiftMonth(1)}
        onReset={jumpToday}
        resetLabel={t('datetime.today')}
      />

      {initialFilter !== 'viratham' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ flex: 1, position: 'relative' }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 4, paddingVertical: 2, paddingRight: 18 }}
            >
              {(
                [
                  { value: 'all', label: t('filterAll') },
                  { value: 'good', label: t('filterGood') },
                  { value: 'muhurtham', label: t('filterMuhurtham') },
                  { value: 'viratham', label: t('filterViratham') },
                  { value: 'holidays', label: t('filterHolidays') },
                ] as const
              ).map((opt) => (
                <PillButton
                  key={opt.value}
                  compact
                  style={{ paddingHorizontal: 8, minWidth: touchMin }}
                  active={filter === opt.value}
                  label={opt.label}
                  onPress={() => {
                    setFilter(opt.value);
                    setExpanded(null);
                    setShowPast(false);
                  }}
                />
              ))}
            </ScrollView>
            <LinearGradient
              pointerEvents="none"
              colors={[colors.bg + '00', colors.bg]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.filterFade}
            />
          </View>
          <View style={{ flexShrink: 0, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border, paddingLeft: 2 }}>
            <InfoNote topic={holidayMode ? 'holidays' : viratham ? 'special' : weddingView ? 'wedding' : 'date'} />
          </View>
        </View>
      )}
      {(viratham || holidayMode) && viewMode === 'list' && currentMonth && todayLocal.d > 1 && (
        <PillButton compact icon="history" active={showPast} label={t('earlier')}
          style={{ alignSelf: 'flex-start' }} onPress={() => setShowPast(!showPast)} />
      )}
      </View>

      {verdicts === null ? (
        <DayCardSkeleton />
      ) : viewMode === 'calendar' ? (
        <>
          <Card style={[styles.gap, {
            marginHorizontal: calendarGutter - spacing.md,
            paddingHorizontal: calendarGutter,
          }]}>
            {holidayMode ? (
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <MaterialCommunityIcons name="flag-outline" size={14} color={colors.holidayGovt} />
                  <AppText size={11} color={colors.muted}>{tr(HOLIDAY_KIND_LABEL.govt)}</AppText>
                </View>
                <View style={styles.legendItem}>
                  <MaterialCommunityIcons name="bank-outline" size={14} color={colors.holidayOffice} />
                  <AppText size={11} color={colors.muted}>{tr(HOLIDAY_KIND_LABEL.bank)}</AppText>
                </View>
              </View>
            ) : !viratham && (
              <View style={styles.legendRow}>
                {weddingView ? (
                  <View style={styles.legendItem}>
                    <MuhurthamIcon size={16} />
                    <AppText size={11} color={colors.muted}>{t('muhurthamBadge')}</AppText>
                  </View>
                ) : null}
                <View style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: colors.good }]} />
                  <AppText size={11} color={colors.muted}>{weddingView ? tr(weddingLabels.generalGood) : t('grade.good')}</AppText>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: colors.ok }]} />
                  <AppText size={11} color={colors.muted}>{weddingView ? tr(weddingLabels.caution) : t('grade.fair')}</AppText>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: colors.bad }]} />
                  <AppText size={11} color={colors.muted}>{weddingView ? tr(weddingLabels.avoid) : t('grade.poor')}</AppText>
                </View>
              </View>
            )}
            <View style={styles.calRow}>
              {WEEKDAYS.map((w, idx) => (
                <View key={idx} style={styles.calCell}>
                  <AppText size={11} bold color={colors.muted} center>
                    {lang === 'ta' ? ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'][idx] : tr(w).slice(0, 3)}
                  </AppText>
                </View>
              ))}
            </View>
            <View style={styles.calGrid}>
              {Array.from({ length: verdicts[0].weekday }, (_, i) => (
                <View key={`empty-${i}`} style={styles.calCell} />
              ))}
              {verdicts.map((v) => {
                const matched = visible.includes(v);
                const dayHols = holidayMode ? holidaysOn(v.date, v.specials.map((s) => s.id)) : [];
                const gradeColor = holidayMode
                  ? (dayHols.some((h) => h.kind === 'govt') ? colors.holidayGovt : dayHols.length > 0 ? colors.holidayOffice : colors.neutral)
                  : viratham
                    ? colors.primary
                    : GRADE_COLOR[v.grade];
                const selected = matched && expanded === v.date.d;
                const isToday = v.date.y === todayLocal.y && v.date.m === todayLocal.m && v.date.d === todayLocal.d;
                const status = holidayMode || viratham ? undefined : v.wedding?.best?.status;
                const isMuhurtham = !holidayMode && (status === 'good' || status === 'caution');
                const obs = holidayMode ? undefined : primaryObservance(viratham ? v.specials.filter(s => s.id !== 'karinaal') : v.specials);
                const hasGovt = dayHols.some((h) => h.kind === 'govt');
                const hasBank = dayHols.some((h) => h.kind === 'bank');
                const dateLabel = `${v.date.d} ${tr(GREGORIAN_MONTHS[v.date.m - 1])} · ${tr(WEEKDAYS[v.weekday])}`;
                const details = holidayMode
                  ? dayHols.map((h) => `${tr(h.name)} (${tr(HOLIDAY_KIND_LABEL[h.kind])})`)
                  : viratham
                    ? v.specials.filter((s) => s.id !== 'karinaal').map((s) => tr(SPECIAL_DAYS[s.id]))
                    : [
                        isMuhurtham
                          ? status === 'caution' ? tr(weddingLabels.cautionBadge) : t('muhurthamBadge')
                          : weddingView ? weddingLabel(v) : t(`grade.${v.grade}`),
                        obs && tr(SPECIAL_DAYS[obs]),
                      ];
                const cellLabel = [dateLabel, ...details].filter(Boolean).join(' · ');
                return (
                  <Pressable
                    key={v.date.d}
                    accessibilityRole="button"
                    accessibilityLabel={cellLabel}
                    disabled={!matched}
                    accessibilityState={{ selected, disabled: !matched }}
                    onPress={() => {
                      hapticTap();
                      setExpanded(v.date.d);
                    }}
                    style={[
                      styles.calCell,
                      styles.calDay,
                      { borderColor: colors.border, minHeight: touchMin },
                      matched && { backgroundColor: gradeColor + '1A', borderColor: gradeColor + '88' },
                      !matched && styles.calDim,
                      isToday && { borderWidth: 2, borderColor: colors.primary },
                      selected && { backgroundColor: colors.primary, borderColor: colors.primary },
                    ]}
                  >
                    <AppText size={13} bold color={selected ? colors.onPrimary : colors.text} center>
                      {v.date.d}
                    </AppText>
                    <View style={styles.calSub}>
                      {holidayMode && (hasGovt || hasBank) ? (
                        <View style={styles.holIconRow}>
                          {hasGovt ? (
                            <MaterialCommunityIcons
                              name="flag-outline"
                              size={14}
                              color={selected ? colors.onPrimary : colors.holidayGovt}
                            />
                          ) : null}
                          {hasBank ? (
                            <MaterialCommunityIcons
                              name="bank-outline"
                              size={14}
                              color={selected ? colors.onPrimary : colors.holidayOffice}
                            />
                          ) : null}
                        </View>
                      ) : isMuhurtham ? (
                        <MuhurthamIcon size={20} onDark={selected} />
                      ) : obs ? (
                        <ObservanceIcon id={obs} size={20} onDark={selected} />
                      ) : (
                        <AppText size={9} color={selected ? colors.onPrimary : colors.muted} center>
                          {v.tamil.day}
                        </AppText>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <ExpandableSection
              title={t('symbols')}
              accessibilityLabel={t('calendarLegend')}
              icon="shape-outline"
              defaultOpen={false}
              color={colors.muted}
              bg={colors.surface}
            >
              <View style={[styles.obsLegend, { borderTopColor: colors.border }]}>
                {weddingView && <View style={styles.legendItem}>
                  <MuhurthamIcon size={18} />
                  <AppText size={10} color={colors.muted}>
                    {t('filterMuhurtham')}
                  </AppText>
                </View>}
                {(
                  [
                    { id: 'pradosham', label: SPECIAL_DAYS.pradosham },
                    { id: 'ekadashi', label: SPECIAL_DAYS.ekadashi },
                    { id: 'vinayakaChaturthi', label: { ta: 'சதுர்த்தி', en: 'Chaturthi' } },
                    { id: 'shashti', label: SPECIAL_DAYS.shashti },
                    { id: 'pournami', label: SPECIAL_DAYS.pournami },
                    { id: 'amavasai', label: SPECIAL_DAYS.amavasai },
                  ] as const
                ).map((item) => (
                  <View key={item.id} style={styles.legendItem}>
                    <ObservanceIcon id={item.id} size={18} />
                    <AppText size={10} color={colors.muted}>
                      {tr(item.label)}
                    </AppText>
                  </View>
                ))}
              </View>
            </ExpandableSection>
          </Card>
          {selectedVerdict ? renderCard(selectedVerdict, true) : null}
        </>
      ) : list.length === 0 ? (
        <EmptyState
          icon="calendar-remove-outline"
          message={
            visible.length > 0
              ? holidayMode
                ? (lang === 'ta' ? 'இந்த மாதத்தில் இனி விடுமுறைகள் இல்லை.' : 'No more holidays this month.')
                : viratham
                  ? (lang === 'ta' ? 'இந்த மாதத்தில் இனி விரத நாட்கள் இல்லை.' : 'No more fasting/observance days this month.')
                  : lang === 'ta'
                    ? `இந்த மாதத்தில் இனி ${filter === 'muhurtham' ? 'திருமணத்திற்கு ஏற்ற நாட்கள்' : purposeName} இல்லை.`
                    : `No more suitable ${filter === 'muhurtham' ? 'wedding' : purposeName} dates this month.`
              : holidayMode
                ? t('noHolidayDays')
                : viratham
                  ? t('noVirathamDays')
                  : filter === 'muhurtham'
                    ? t('noMuhurthamDays')
                    : t('noGoodDays')
          }
          actionLabel={t('nextMonth')}
          onAction={() => shiftMonth(1)}
        />
      ) : list.map(v => renderCard(v))}

      {!viratham && <AppText size={12} color={colors.muted}>{t('note')}</AppText>}

      <BottomSheet
        visible={reminderSheetOpen}
        onClose={() => setReminderSheetOpen(false)}
        title={t('reminders.title')}
        maxHeight="85%"
      >
        <View style={styles.remSheetBody}>
          <AppText size={13} color={colors.muted}>
            {Platform.OS === 'web' ? t('settings.webAlerts', { ns: 'translation' }) : t('reminders.subtitle')}
          </AppText>
          <ScrollView style={styles.remScroll} contentContainerStyle={styles.remGrid} showsVerticalScrollIndicator>
            {REMINDABLE_SPECIALS.map((id) => (
              <ReminderDayChip
                key={id}
                id={id}
                selected={draftReminders.includes(id)}
                disabled={Platform.OS === 'web'}
                onPress={() => toggleDraftReminder(id)}
                variant="gridItem"
              />
            ))}
          </ScrollView>
          {Platform.OS === 'web' ? (
            <Button title={t('common.close')} onPress={() => setReminderSheetOpen(false)} />
          ) : <View style={styles.remActions}>
            {draftReminders.length > 0 ? (
              <View style={styles.flex}>
                <Button
                  title={t('reminders.clear')}
                  variant="outline"
                  disabled={savingReminders}
                  onPress={() => void saveReminders([])}
                />
              </View>
            ) : null}
            <View style={styles.flex}>
              <Button
                title={t('common.save')}
                accessibilityLabel={t('reminders.save')}
                icon="bell-check-outline"
                disabled={savingReminders}
                onPress={() => void saveReminders(draftReminders)}
              />
            </View>
          </View>}
        </View>
      </BottomSheet>
      <CalendarEventSheet
        visible={calendarEvent !== null}
        event={calendarEvent?.event ?? null}
        dateSummary={calendarEvent?.dateSummary ?? ''}
        timeSummary={calendarEvent?.timeSummary ?? ''}
        onClose={() => setCalendarEvent(null)}
      />
      {navigation ? (
        <View style={{ alignItems: 'flex-start', marginTop: 4 }}>
          <PillButton
            icon="book-open-variant"
            label={t('rulebook.howCalculated', { ns: 'translation' })}
            onPress={() => {
              hapticTap();
              navigation.navigate('Rulebook', { section: 'nallaNaal' });
            }}
          />
        </View>
      ) : null}
    </ScrollView>
  );
}


/** Keyed by route param so changing the requested initial filter resets screen state. */
export default function NallaNaalScreen({ route }: Props = {}) {
  const params = route?.params ?? {};
  return <NallaNaalContent key={JSON.stringify(params)} {...params} />;
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm + 4, backgroundColor: defaultColors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm },
  topActions: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  pakshaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 999,
  },
  remSheetBody: {
    flexShrink: 1,
    gap: spacing.sm,
  },
  remScroll: {
    flexShrink: 1,
  },
  remGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 4,
  },
  remActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: defaultColors.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: defaultColors.border,
    padding: 2,
    gap: 2,
  },
  viewBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 38,
    height: 38,
    borderRadius: 999,
  },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: spacing.xs,
  },
  viewBtnActive: { backgroundColor: defaultColors.primary },
  chips: { gap: spacing.sm, paddingVertical: 2 },
  purpose: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: defaultColors.border,
    backgroundColor: defaultColors.card,
  },
  purposeActive: { backgroundColor: defaultColors.primary, borderColor: defaultColors.primary },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: defaultColors.border,
    paddingTop: 6,
  },
  tapHintText: { opacity: 0.72 },
  flex: { flex: 1 },
  controlsGroup: { gap: spacing.xs + 2 },
  filterFade: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 24,
  },
  gap: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dateBox: { width: 78, paddingVertical: 4, paddingHorizontal: 4, borderRadius: 12, alignItems: 'center' },
  badge: { alignSelf: 'flex-start', alignItems: 'flex-start', maxWidth: '100%' },
  noMargin: { marginRight: 0, marginBottom: 2 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  calRow: { flexDirection: 'row' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: '14.285%', padding: 2 },
  calDay: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: defaultColors.border,
    paddingVertical: 4,
    alignItems: 'center',
  },
  calSub: { height: 22, alignItems: 'center', justifyContent: 'center' },
  holIconRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  calDim: { opacity: 0.28 },
  obsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    flexShrink: 1,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2,
    marginRight: 6,
    marginBottom: 6,
  },
  obsLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: defaultColors.border,
  },
});
