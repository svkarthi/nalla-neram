import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GREGORIAN_MONTHS, NAKSHATRAS, PAKSHA, RASHIS, SPECIAL_DAYS, TAMIL_MONTHS, WEEKDAYS, YOGAS, karanaName, tithiName } from '@core/astro/names';
import { HOLIDAY_KIND_LABEL, holidaysOn } from '@core/astro/holidays';
import { tithiSeverity } from '@core/astro/inauspicious';
import { pakshaOf } from '@core/astro/panchang';
import type { SpecialId } from '@core/astro/specialDays';
import type { Place } from '@core/astro/sunrise';
import { addDays, formatClock } from '@core/astro/time';
import { NavigationContext } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import BottomSheet from '@core/components/BottomSheet';
import ExpandableSection from '@core/components/ExpandableSection';
import ObservanceIcon, { MUHURTHAM_COLOR, MuhurthamIcon, OBSERVANCE_COLOR, primaryObservance } from '@core/components/ObservanceIcon';
import PlacePicker from '@core/components/PlacePicker';
import { AppText, Button, Card, Chip, EmptyState, PillButton, Segmented, Stepper, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useNow } from '@core/hooks/useNow';
import { usePlace } from '@core/hooks/usePlace';
import type { RootStackParamList } from '@core/navigation/types';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { setReminderDays, setReminders } from '@core/store/settingsSlice';
import { colors, spacing } from '@core/theme';
import { hapticSuccess, hapticTap } from '@core/utils/haptics';
import { REMINDABLE_SPECIALS, syncReminders } from '@core/utils/reminders';
import { useContext, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import DayTimes from '../../nalla-neram/components/DayTimes';
import { nallaNeramDay } from '../../nalla-neram/logic';
import DayCardSkeleton from '../components/DayCardSkeleton';
import { PURPOSES, PURPOSE_BY_ID, type PurposeId } from '../data/purposes';
import { judgeMonthDays, monthDays, type DayVerdict, type Grade, type MonthDay } from '../logic';

const GRADE_COLOR: Record<Grade, string> = {
  excellent: colors.good,
  good: colors.good,
  fair: colors.ok,
  poor: colors.bad,
};

type FilterMode = 'all' | 'muhurtham' | 'viratham';
type ViewMode = 'list' | 'calendar';

/** The Nalla Neram of one day, computed only when the day is opened. */
function DayDetail({ verdict, place, purposeName }: { verdict: DayVerdict; place: Place; purposeName: string }) {
  const { t } = useTranslation('nallaNaal');
  const { t: tn } = useTranslation('nallaNeram');
  const { tr } = useLang();
  const basis = useAppSelector((s) => s.profile.dayPartBasis) ?? 'sun';
  const day = useMemo(() => nallaNeramDay(verdict.date, place, basis), [verdict.date, place, basis]);

  const clock = (ms: number | Date) => formatClock(new Date(ms), place.utcOffsetMin);
  const range = (i: { start: number; end: number }) => `${clock(i.start)} – ${clock(i.end)}`;

  const shareVerdict = () => {
    const paksha = tr(PAKSHA[pakshaOf(verdict.tithi)]);
    const lines = [
      `📅 ${verdict.date.d} ${tr(GREGORIAN_MONTHS[verdict.date.m - 1])} ${verdict.date.y} (${tr(WEEKDAYS[verdict.weekday])})`,
      `🗓 ${tr(TAMIL_MONTHS[verdict.tamil.month])} ${verdict.tamil.day} · ${paksha} · ${tr(place.name)}`,
      `✨ ${purposeName}: ${t(`grade.${verdict.grade}`)} (${verdict.score}/100)`,
      `📜 ${tr(tithiName(verdict.tithi))} (${paksha}) · ${tr(NAKSHATRAS[verdict.nakshatra])}`,
      ...(verdict.specials.length > 0 ? [`🪔 ${verdict.specials.map((s) => tr(SPECIAL_DAYS[s.id])).join(', ')}`] : []),
      ...(day.muhurthaWindows.length > 0
        ? [`🪔 ${tn('good.muhurtham')}: ${day.muhurthaWindows.map(range).join(', ')}`]
        : []),
      `⛔ ${tn('avoid.rahu')}: ${range(day.rahu)}`,
    ];
    void Share.share({ message: lines.join('\n') });
  };

  return (
    <View style={styles.gap}>
      <Button
        title={t('common.share', { ns: 'translation' })}
        icon="share-variant-outline"
        variant="outline"
        onPress={shareVerdict}
      />
      <AppText bold size={16} color={colors.primaryDark}>
        {t('details.timesTitle')}
      </AppText>
      <DayTimes day={day} date={verdict.date} place={place} compact />
    </View>
  );
}

type Props = {
  route?: { params?: { initialFilter?: FilterMode } };
};

function NallaNaalContent({ initialFilter }: { initialFilter: FilterMode }) {
  const { t } = useTranslation('nallaNaal');
  const { tr } = useLang();
  const dispatch = useAppDispatch();
  const place = usePlace();
  const now = useNow(3_600_000);
  const bottomInset = useBottomInset();
  const navigation = useContext(NavigationContext) as NativeStackNavigationProp<RootStackParamList> | undefined;
  const { birthNakshatra, birthRashi } = useAppSelector((s) => s.profile);
  const { reminders, reminderDays: storedReminderDays, language } = useAppSelector((s) => s.settings);
  const reminderDays = storedReminderDays ?? [];
  const activeReminderSet = useMemo(() => new Set<SpecialId>(reminders ? reminderDays : []), [reminders, reminderDays]);

  const [reminderSheetOpen, setReminderSheetOpen] = useState(false);
  const [draftReminders, setDraftReminders] = useState<SpecialId[]>([]);
  const [savingReminders, setSavingReminders] = useState(false);

  const openReminderSheet = (preselect?: SpecialId) => {
    hapticTap();
    const base = reminders ? [...reminderDays] : [];
    if (preselect && REMINDABLE_SPECIALS.includes(preselect) && !base.includes(preselect)) {
      base.push(preselect);
    }
    setDraftReminders(base);
    setReminderSheetOpen(true);
  };

  const toggleDraftReminder = (id: SpecialId) => {
    hapticTap();
    setDraftReminders((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const saveReminders = async (nextList: SpecialId[]) => {
    setSavingReminders(true);
    try {
      const enabled = nextList.length > 0;
      const res = await syncReminders(enabled, place, birthRashi, language, nextList);
      if (!res.ok) {
        Alert.alert(t('reminders.denied'));
        return;
      }
      dispatch(setReminderDays(nextList));
      dispatch(setReminders(enabled));
      hapticSuccess();
      setReminderSheetOpen(false);
      if (!enabled) {
        Alert.alert(t('reminders.cleared'));
      } else if (res.webOnly) {
        Alert.alert(t('reminders.webNote'));
      } else {
        Alert.alert(t('reminders.savedCount', { count: res.count }));
      }
    } catch {
      Alert.alert(t('reminders.denied'));
    } finally {
      setSavingReminders(false);
    }
  };

  const todayLocal = useMemo(() => {
    const shifted = new Date(now.getTime() + place.utcOffsetMin * 60_000);
    return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate() };
  }, [now, place.utcOffsetMin]);

  const [purposeId, setPurposeId] = useState<PurposeId>('general');
  const [cursor, setCursor] = useState<{ y: number; m: number } | null>(null);
  const [filter, setFilter] = useState<FilterMode>(initialFilter);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [expanded, setExpanded] = useState<number | null>(null);

  const month = cursor ?? { y: todayLocal.y, m: todayLocal.m };
  const shiftMonth = (delta: number) => {
    const first = addDays({ y: month.y, m: month.m, d: 1 }, delta > 0 ? 32 : -1);
    setCursor({ y: first.y, m: first.m });
    setExpanded(null);
  };

  const monthKey = `${month.y}-${month.m}-${place.id}`;
  const [data, setData] = useState<{ key: string; days: MonthDay[] } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      const days = monthDays(month.y, month.m, place);
      if (!cancelled) setData({ key: monthKey, days });
    }, 30);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthKey]);

  const verdicts = useMemo(
    () =>
      data && data.key === monthKey
        ? judgeMonthDays(data.days, PURPOSE_BY_ID[purposeId], { birthNakshatra, birthRashi })
        : null,
    [data, monthKey, purposeId, birthNakshatra, birthRashi],
  );

  const muhurthamDaySet = useMemo(() => {
    if (!data || data.key !== monthKey) return new Set<number>();
    const list =
      purposeId === 'marriage' && verdicts
        ? verdicts
        : judgeMonthDays(data.days, PURPOSE_BY_ID.marriage, { birthNakshatra, birthRashi });
    return new Set(list.filter((v) => v.score >= 70).map((v) => v.date.d));
  }, [data, monthKey, purposeId, verdicts, birthNakshatra, birthRashi]);

  const visible = useMemo(() => {
    if (verdicts === null) return [];
    if (filter === 'muhurtham') return verdicts.filter((v) => muhurthamDaySet.has(v.date.d));
    if (filter === 'viratham') return verdicts.filter((v) => v.specials.some((s) => s.id !== 'karinaal'));
    return verdicts;
  }, [verdicts, filter, muhurthamDaySet]);

  const selectedVerdict = useMemo(
    () => (verdicts && expanded !== null ? verdicts.find((v) => v.date.d === expanded) ?? null : null),
    [verdicts, expanded],
  );

  const purposeName = tr(PURPOSE_BY_ID[purposeId].name);
  const profileSummary = [
    birthNakshatra !== null ? tr(NAKSHATRAS[birthNakshatra]) : null,
    birthRashi !== null ? tr(RASHIS[birthRashi]) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const renderCard = (v: DayVerdict, forceOpen = false) => {
    const color = GRADE_COLOR[v.grade];
    const open = forceOpen || expanded === v.date.d;
    const isToday = v.date.y === todayLocal.y && v.date.m === todayLocal.m && v.date.d === todayLocal.d;
    const isMuhurtham = muhurthamDaySet.has(v.date.d);
    const dayHolidays = holidaysOn(v.date, v.specials.map((s) => s.id));
    return (
      <Animated.View key={v.date.d} layout={LinearTransition.springify().damping(18)}>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          hapticTap();
          setExpanded(expanded === v.date.d && !forceOpen ? null : v.date.d);
        }}
        style={({ pressed }) => pressed && !open && { opacity: 0.88 }}
      >
        <Card style={[styles.gap, isToday && { borderColor: colors.primary, borderWidth: 2 }]}>
          <View style={styles.row}>
            <View style={[styles.dateBox, { backgroundColor: color + '14' }]}>
              <AppText bold size={21} color={colors.primaryDark} center>
                {v.date.d}
              </AppText>
              <AppText size={10} bold color={colors.muted} center numberOfLines={1}>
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
                  const fg = waxing ? '#B45309' : '#475569';
                  const bg = waxing ? '#FEF3C7' : '#F1F5F9';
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
          </View>
          <View style={styles.badge}>
            <Chip label={`${t(`grade.${v.grade}`)} · ${v.score}`} color={color} style={styles.noMargin} />
          </View>
          {isMuhurtham || v.specials.length > 0 || dayHolidays.length > 0 ? (
            <View style={styles.wrap}>
              {dayHolidays.map((h) => {
                const hc = h.kind === 'govt' ? '#1D4ED8' : '#0F766E';
                return (
                  <View key={h.id} style={[styles.obsChip, { backgroundColor: hc + '14', borderColor: hc + '66' }]}>
                    <MaterialCommunityIcons
                      name={h.kind === 'govt' ? 'bank-outline' : 'office-building-outline'}
                      size={15}
                      color={hc}
                    />
                    <AppText size={12} bold color={hc}>
                      {tr(h.name)} · {tr(HOLIDAY_KIND_LABEL[h.kind])}
                    </AppText>
                  </View>
                );
              })}
              {isMuhurtham ? (
                <View
                  style={[
                    styles.obsChip,
                    { backgroundColor: MUHURTHAM_COLOR + '18', borderColor: MUHURTHAM_COLOR + '77' },
                  ]}
                >
                  <MuhurthamIcon size={20} />
                  <AppText size={12} bold color={MUHURTHAM_COLOR}>
                    {t('muhurthamBadge')}
                  </AppText>
                </View>
              ) : null}
              {v.specials.map((s) => {
                const c = OBSERVANCE_COLOR[s.id];
                const remindable = REMINDABLE_SPECIALS.includes(s.id);
                const booked = activeReminderSet.has(s.id);
                const chipBody = (
                  <>
                    <ObservanceIcon id={s.id} size={20} />
                    <AppText size={12} bold color={c}>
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
                return (
                  <Pressable
                    key={s.id}
                    accessibilityRole="button"
                    onPress={(e) => {
                      e.stopPropagation?.();
                      openReminderSheet(s.id);
                    }}
                    style={[styles.obsChip, { backgroundColor: c + '16', borderColor: c + '66' }]}
                  >
                    {chipBody}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {open ? (
            <Animated.View entering={FadeInDown.duration(220)} style={styles.gap}>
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
              <DayDetail verdict={v} place={place} purposeName={purposeName} />
            </Animated.View>
          ) : (
            <View style={styles.tapRow}>
              <AppText size={10} color={colors.muted} style={styles.tapHintText}>
                {t('details.tapHint')}
              </AppText>
              <MaterialCommunityIcons name="chevron-down" size={15} color={colors.muted} />
            </View>
          )}
        </Card>
      </Pressable>
      </Animated.View>
    );
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <View style={styles.topBar}>
        <PlacePicker />
        <View style={styles.topActions}>
          <PillButton
            icon={activeReminderSet.size > 0 ? 'bell-ring-outline' : 'bell-plus-outline'}
            active={activeReminderSet.size > 0}
            label={
              activeReminderSet.size > 0
                ? `${t('reminders.button')} (${activeReminderSet.size})`
                : t('reminders.button')
            }
            onPress={() => openReminderSheet()}
          />
          <View style={styles.viewToggle}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('viewList')}
              accessibilityState={{ selected: viewMode === 'list' }}
              hitSlop={8}
              onPress={() => setViewMode('list')}
              style={[styles.viewBtn, viewMode === 'list' && styles.viewBtnActive]}
            >
              <MaterialCommunityIcons
                name="format-list-bulleted"
                size={17}
                color={viewMode === 'list' ? '#fff' : colors.primaryDark}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('viewCalendar')}
              accessibilityState={{ selected: viewMode === 'calendar' }}
              hitSlop={8}
              onPress={() => setViewMode('calendar')}
              style={[styles.viewBtn, viewMode === 'calendar' && styles.viewBtnActive]}
            >
              <MaterialCommunityIcons
                name="calendar-month-outline"
                size={17}
                color={viewMode === 'calendar' ? '#fff' : colors.primaryDark}
              />
            </Pressable>
          </View>
        </View>
      </View>

      {filter !== 'viratham' ? (
        <View style={styles.gapXs}>
          <AppText bold size={13} color={colors.muted}>
            {t('purpose')}
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {PURPOSES.map((p) => {
              const active = p.id === purposeId;
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    setPurposeId(p.id);
                    setExpanded(null);
                  }}
                  style={({ pressed }) => [styles.purpose, active && styles.purposeActive, pressed && { opacity: 0.8 }]}
                >
                  <MaterialCommunityIcons name={p.icon} size={15} color={active ? '#fff' : colors.primary} />
                  <AppText size={13} bold={active} color={active ? '#fff' : colors.primaryDark}>
                    {tr(p.name)}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <Stepper
        label={`${tr(GREGORIAN_MONTHS[month.m - 1])} ${month.y}`}
        onPrev={() => shiftMonth(-1)}
        onNext={() => shiftMonth(1)}
        onReset={month.y === todayLocal.y && month.m === todayLocal.m ? undefined : () => { setCursor(null); setExpanded(null); }}
        resetLabel={t('goCurrentMonth')}
      />

      <Segmented<FilterMode>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: t('filterAll') },
          { value: 'muhurtham', label: t('filterMuhurtham') },
          { value: 'viratham', label: t('filterViratham') },
        ]}
      />

      {filter !== 'viratham' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('profile.title')} — ${t('profile.edit')}`}
          onPress={() => {
            hapticTap();
            navigation?.navigate('Profile');
          }}
          style={({ pressed }) => pressed && { opacity: 0.85 }}
        >
          <Card style={styles.profileCard}>
            <View style={styles.row}>
              <MaterialCommunityIcons name="star-four-points-outline" size={18} color={colors.primary} />
              <AppText bold size={13} color={colors.primaryDark} style={styles.flex} numberOfLines={1}>
                {profileSummary ? profileSummary : t('profile.title')}
              </AppText>
              <AppText size={12} bold color={colors.primary}>
                {t('profile.edit')}
              </AppText>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.primary} />
            </View>
          </Card>
        </Pressable>
      ) : null}

      {verdicts === null ? (
        <DayCardSkeleton />
      ) : viewMode === 'calendar' ? (
        <>
          <Card style={styles.gap}>
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors.good }]} />
                <AppText size={11} color={colors.muted}>{t('grade.good')}</AppText>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors.ok }]} />
                <AppText size={11} color={colors.muted}>{t('grade.fair')}</AppText>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors.bad }]} />
                <AppText size={11} color={colors.muted}>{t('grade.poor')}</AppText>
              </View>
            </View>
            <View style={styles.calRow}>
              {WEEKDAYS.map((w, idx) => (
                <View key={idx} style={styles.calCell}>
                  <AppText size={11} bold color={colors.muted} center>
                    {tr(w).slice(0, 3)}
                  </AppText>
                </View>
              ))}
            </View>
            <View style={styles.calGrid}>
              {Array.from({ length: verdicts[0].weekday }, (_, i) => (
                <View key={`empty-${i}`} style={styles.calCell} />
              ))}
              {verdicts.map((v) => {
                const matched =
                  filter === 'all' ||
                  (filter === 'muhurtham' && muhurthamDaySet.has(v.date.d)) ||
                  (filter === 'viratham' && v.specials.some((s) => s.id !== 'karinaal'));
                const gradeColor = GRADE_COLOR[v.grade];
                const selected = expanded === v.date.d;
                const isToday = v.date.y === todayLocal.y && v.date.m === todayLocal.m && v.date.d === todayLocal.d;
                const isMuhurtham = muhurthamDaySet.has(v.date.d);
                const obs = primaryObservance(v.specials);
                return (
                  <Pressable
                    key={v.date.d}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      hapticTap();
                      setExpanded(v.date.d);
                    }}
                    style={[
                      styles.calCell,
                      styles.calDay,
                      matched && { backgroundColor: gradeColor + '1A', borderColor: gradeColor + '88' },
                      !matched && styles.calDim,
                      isToday && { borderWidth: 2, borderColor: colors.primary },
                      selected && { backgroundColor: colors.primary, borderColor: colors.primary },
                    ]}
                  >
                    <AppText size={13} bold color={selected ? '#fff' : colors.text} center>
                      {v.date.d}
                    </AppText>
                    <View style={styles.calSub}>
                      {filter === 'muhurtham' && isMuhurtham ? (
                        <MuhurthamIcon size={20} onDark={selected} />
                      ) : obs ? (
                        <ObservanceIcon id={obs} size={20} onDark={selected} />
                      ) : isMuhurtham ? (
                        <MuhurthamIcon size={20} onDark={selected} />
                      ) : (
                        <AppText size={9} color={selected ? '#fff' : colors.muted} center>
                          {v.tamil.day}
                        </AppText>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <ExpandableSection
              title={t('calendarLegend')}
              icon="shape-outline"
              defaultOpen={false}
              color={colors.muted}
              bg={colors.surface}
            >
              <View style={styles.obsLegend}>
                <View style={styles.legendItem}>
                  <MuhurthamIcon size={18} />
                  <AppText size={10} color={colors.muted}>
                    {t('filterMuhurtham')}
                  </AppText>
                </View>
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
      ) : visible.length === 0 ? (
        <EmptyState
          icon="calendar-remove-outline"
          message={
            filter === 'viratham'
              ? t('noVirathamDays')
              : filter === 'muhurtham'
                ? t('noMuhurthamDays')
                : t('noGoodDays')
          }
          actionLabel={filter === 'all' ? undefined : t('filterAll')}
          onAction={filter === 'all' ? undefined : () => setFilter('all')}
        />
      ) : (
        visible.map((v) => renderCard(v))
      )}

      <AppText size={12} color={colors.muted}>
        {t('note')}
      </AppText>

      <BottomSheet
        visible={reminderSheetOpen}
        onClose={() => setReminderSheetOpen(false)}
        title={t('reminders.title')}
        maxHeight="85%"
      >
        <View style={styles.remSheetBody}>
          <AppText size={13} color={colors.muted}>
            {t('reminders.subtitle')}
          </AppText>
          <ScrollView style={styles.remScroll} contentContainerStyle={styles.remGrid} showsVerticalScrollIndicator>
            {REMINDABLE_SPECIALS.map((id) => {
              const selected = draftReminders.includes(id);
              const c = OBSERVANCE_COLOR[id];
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => toggleDraftReminder(id)}
                  style={[
                    styles.remItem,
                    selected && { backgroundColor: c + '1A', borderColor: c },
                  ]}
                >
                  <ObservanceIcon id={id} size={22} />
                  <AppText size={12} bold={selected} color={selected ? c : colors.text} style={styles.flex} numberOfLines={1}>
                    {tr(SPECIAL_DAYS[id])}
                  </AppText>
                  <MaterialCommunityIcons
                    name={selected ? 'bell-ring' : 'bell-outline'}
                    size={15}
                    color={selected ? c : colors.muted}
                  />
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.remActions}>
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
                title={t('reminders.save')}
                icon="bell-check-outline"
                disabled={savingReminders}
                onPress={() => void saveReminders(draftReminders)}
              />
            </View>
          </View>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}


/** Keyed by route param so changing the requested initial filter resets screen state. */
export default function NallaNaalScreen({ route }: Props = {}) {
  const initialFilter: FilterMode = route?.params?.initialFilter ?? 'all';
  return <NallaNaalContent key={initialFilter} initialFilter={initialFilter} />;
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm + 4, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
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
  remItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '48.5%',
    flexGrow: 1,
    minWidth: 155,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  remActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 2,
    gap: 2,
  },
  viewBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: 999,
  },
  viewBtnActive: { backgroundColor: colors.primary },
  chips: { gap: spacing.sm, paddingVertical: 2 },
  purpose: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  purposeActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 6,
  },
  tapHintText: { opacity: 0.72 },
  flex: { flex: 1 },
  gap: { gap: spacing.sm },
  gapXs: { gap: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  profileCard: { paddingVertical: 11, gap: spacing.sm },
  dateBox: { width: 66, paddingVertical: 4, paddingHorizontal: 4, borderRadius: 12, alignItems: 'center' },
  badge: { alignSelf: 'flex-start', alignItems: 'flex-start', maxWidth: '100%' },
  noMargin: { marginRight: 0, marginBottom: 2 },
  legendRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  calRow: { flexDirection: 'row' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: '14.285%', padding: 2 },
  calDay: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 4,
    alignItems: 'center',
  },
  calSub: { height: 22, alignItems: 'center', justifyContent: 'center' },
  calDim: { opacity: 0.28 },
  obsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
    borderTopColor: colors.border,
  },
});
