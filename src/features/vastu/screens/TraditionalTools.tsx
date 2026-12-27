import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GREGORIAN_MONTHS, TAMIL_MONTHS, WEEKDAYS } from '@core/astro/names';
import { placeById } from '@core/astro/places';
import { useNow } from '@core/hooks/useNow';
import { daysBetween, formatClock, formatClockRange, toLocal, weekdayOf } from '@core/astro/time';
import BottomSheet from '@core/components/BottomSheet';
import CalendarEventSheet from '@core/components/CalendarEventSheet';
import ShareTextSheet from '@core/components/ShareTextSheet';
import { type CalendarEventInput } from '@core/utils/calendarEvent';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { setVastuReminders } from '@core/store/settingsSlice';
import { allowReminders } from '@core/utils/reminders';
import { VASTU_ALERT_LIMIT, alertTimes, eventId, eventLabel, pendingBookings, type Lead, type VastuBooking, type VastuEvent } from '../utils/reminders';
import PlacePicker from '@core/components/PlacePicker';
import { AppText, Button, Card, PillButton, Segmented, Stepper, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { usePlace } from '@core/hooks/usePlace';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticSuccess, hapticTap } from '@core/utils/haptics';
import { useMemo, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { upcomingVastuDays, vastuDays, type VastuBasis } from '../utils/tradition';

export { default as ManaiyadiScreen } from './ManaiyadiScreen';

const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

function ReminderButton({ event, saved, now, select }: {
  event: VastuEvent; saved: VastuBooking[]; now: Date; select: (event: VastuEvent) => void;
}) {
  const { t } = useTranslation('vastu');
  const { lang } = useLang();
  if (Platform.OS === 'web') return null;
  const booked = saved.find(item => eventId(item) === eventId(event));
  if (!booked && alertTimes(event).hour <= +now) return null;
  const label = booked ? t(`traditional.${booked.lead}`) + ' · ' + t(booked.basis === 'sunrise' ? 'traditional.localSunrise' : 'traditional.fixed') : t('traditional.remind');
  return <PillButton icon="bell-outline" active={!!booked} label={label}
    accessibilityLabel={eventLabel(event, lang) + ' · ' + label} onPress={() => select(event)} />;
}

function LeadOptions({ selected, now, busy, saveReminder }: {
  selected: VastuEvent; now: Date; busy: boolean; saveReminder: (lead: Lead) => Promise<void>;
}) {
  const { t } = useTranslation('vastu');
  const { lang } = useLang();
  const times = alertTimes(selected);
  if (times.hour <= +now) return <AppText>{t('traditional.expired')}</AppText>;
  const leads: Lead[] = times.day > +now ? ['day', 'hour', 'both'] : ['hour'];
  return <>{leads.map(lead => {
    const title = lead === 'both' ? t('traditional.both')
      : t(`traditional.${lead}`) + ' · ' + formatClock(times[lead], placeById(selected.city));
    return <Button key={lead} title={title} accessibilityLabel={`${eventLabel(selected, lang)} · ${title}`}
      variant="outline" disabled={busy} onPress={() => void saveReminder(lead)} />;
  })}</>;
}

type VastuDay = ReturnType<typeof vastuDays>[number];

export function VastuDaysScreen() {
  const { t } = useTranslation('vastu');
  const { tr, lang } = useLang();
  const { colors } = useTheme();
  const currentPlace = usePlace();
  const [city, setCity] = useState(currentPlace.id);
  const place = placeById(city);
  const inset = useBottomInset();
  const now = useNow();
  const dispatch = useAppDispatch();
  const stored = useAppSelector(s => s.settings.vastuReminders);
  const saved = useMemo(() => pendingBookings(stored ?? [], +now).sort((a, b) => a.pooja - b.pooja), [stored, now]);
  const [selected, select] = useState<VastuEvent | null>(null);
  const [listing, setListing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [shareText, setShareText] = useState<string | null>(null);
  const [calendarDraft, setCalendarDraft] = useState<{ event: CalendarEventInput; dateSummary: string; timeSummary: string } | null>(null);
  const previous = selected && saved.find(item => eventId(item) === eventId(selected));
  const close = () => { select(null); setListing(false); };
  const basisName = (item: VastuEvent) => t(item.basis === 'sunrise' ? 'traditional.localSunrise' : 'traditional.fixed');

  async function saveReminder(lead?: Lead) {
    if (!selected || busy) return;
    setBusy(true);
    try {
      const next = saved.filter(item => eventId(item) !== eventId(selected));
      const removing = !lead;
      if (lead) {
        if (!await allowReminders()) {
          Alert.alert(t('traditional.permissionTitle'), t('traditional.permissionMessage'), [
            { text: t('common.cancel', { ns: 'translation' }), style: 'cancel' },
            { text: t('traditional.openSettings'), onPress: () => { void Linking.openSettings().catch(() => {}); } },
          ]);
          return;
        }
        const instant = Date.now();
        const item = { ...selected, lead };
        const [valid] = pendingBookings([item], instant);
        if (valid?.lead !== lead) return Alert.alert(t('traditional.expired'));
        next.push(item);
        const count = next.reduce((total, entry) => total + (entry.lead === 'both' ? 2 : 1), 0);
        if (count > VASTU_ALERT_LIMIT) return Alert.alert(t('traditional.limit', { count: VASTU_ALERT_LIMIT }));
      }
      dispatch(setVastuReminders(next));
      setNotice(t(removing ? 'traditional.reminderRemoved' : 'traditional.reminderSaved'));
      hapticSuccess();
      close();
    } catch {
      Alert.alert(t('settings.alertError', { ns: 'translation' }));
    } finally {
      setBusy(false);
    }
  }

  const today = toLocal(now, place).date;
  const [year, setYear] = useState(today.y);
  const [basis, setBasis] = useState<VastuBasis>('sunrise');
  const [view, setView] = useState<'upcoming' | 'year'>('upcoming');
  const days = useMemo(() => view === 'upcoming'
    ? [...vastuDays(today.y, place, basis), ...vastuDays(today.y + 1, place, basis)]
    : vastuDays(year, place, basis), [place, today.y, view, year, basis]);
  const shown = view === 'year' ? days : upcomingVastuDays(days, now);

  const shareDay = async ({ date, tamil, pooja, waking, end }: VastuDay) => {
    const lines = [
      `🪔 ${t('traditional.pooja')}`,
      `${tr(WEEKDAYS[weekdayOf(date)])} · ${date.d} ${tr(GREGORIAN_MONTHS[date.m - 1])} ${date.y}`,
      `${tr(TAMIL_MONTHS[tamil.month])} ${tamil.day}`,
      tr(place.name),
      `${t('traditional.pooja')} · ${formatClockRange({ start: pooja, end }, place)}`,
      `${t('traditional.waking')} · ${formatClockRange({ start: waking, end }, place)}`,
    ];
    const message = lines.join('\n');
    try {
      hapticTap();
      await Share.share({ message });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      if (Platform.OS === 'web') setShareText(message);
      else Alert.alert(t('traditional.shareFailed'));
    }
  };

  return <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: inset }]}>
    <PlacePicker selection={{ place, onChange: setCity }} />
    <Segmented value={view} onChange={setView} options={[
      { value: 'upcoming', label: t('traditional.upcoming') }, { value: 'year', label: t('traditional.year') },
    ]} />
    {view === 'year' && <Stepper label={String(year)} prevDisabled={year <= MIN_YEAR} nextDisabled={year >= MAX_YEAR}
      onPrev={() => setYear(y => Math.max(MIN_YEAR, y - 1))}
      onNext={() => setYear(y => Math.min(MAX_YEAR, y + 1))} />}
    <Segmented value={basis} onChange={setBasis} options={[
      { value: 'sunrise', label: t('traditional.localSunrise') }, { value: 'fixed', label: t('traditional.fixed') },
    ]} />
    <AppText size={13} color={colors.muted}>{t(basis === 'sunrise' ? 'traditional.timingSource' : 'traditional.fixedSource')}</AppText>
    {notice ? <AppText size={13} color={colors.good} accessibilityLiveRegion="polite">{notice}</AppText> : null}
    {Platform.OS === 'web' ? <AppText size={13}>{t('settings.webAlerts', { ns: 'translation' })}</AppText>
      : saved.length > 0 && <Button variant="outline" title={t('traditional.reminders') + ' (' + saved.length + ')'}
        accessibilityLabel={t('traditional.saved') + ' (' + saved.length + ')'}
        onPress={() => { setNotice(null); setListing(true); }} />}
    {shown.map((day) => {
      const { date, tamil, pooja, waking, end } = day;
      const event: VastuEvent = { date, city, basis, pooja: +pooja, end: +end };
      const daysAway = daysBetween(today, date);
      const countdown = daysAway === 0
        ? t('traditional.today')
        : daysAway === 1
          ? t('traditional.tomorrow')
          : daysAway > 1
            ? t('traditional.inDays', { count: daysAway })
            : '';
      return <Card key={date.y + '-' + date.m + '-' + date.d} style={styles.stack}>
        <View style={styles.eventHead}>
          <View style={styles.flex}>
            <AppText bold>
              {tr(WEEKDAYS[weekdayOf(date)])} · {date.d} {tr(GREGORIAN_MONTHS[date.m - 1])} {date.y}
            </AppText>
            <View style={styles.eventMeta}>
              <AppText size={14}>{tr(TAMIL_MONTHS[tamil.month])} {tamil.day}</AppText>
              {countdown ? (
                <View style={[styles.countdownPill, { backgroundColor: colors.primaryBg }]}>
                  <AppText size={11} bold color={colors.primaryDark}>
                    {countdown}
                  </AppText>
                </View>
              ) : null}
            </View>
          </View>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('common.calendarTitle', { ns: 'translation' })} · ${eventLabel(event, lang)}`}
              hitSlop={6}
              onPress={() => {
                hapticTap();
                setCalendarDraft({
                  event: {
                    title: `${t('traditional.pooja')} · ${eventLabel(event, lang)}`,
                    description: `${t('traditional.waking')} · ${formatClockRange({ start: waking, end }, place)} (${basisName(event)})`,
                    location: tr(place.name),
                    timezone: place.timeZone ?? 'UTC',
                    startMs: +pooja,
                    endMs: +end,
                  },
                  dateSummary: `${tr(WEEKDAYS[weekdayOf(date)])} · ${date.d} ${tr(GREGORIAN_MONTHS[date.m - 1])} ${date.y}`,
                  timeSummary: formatClockRange({ start: pooja, end }, place),
                });
              }}
              style={({ pressed }) => [styles.shareButton, { backgroundColor: colors.primaryBg }, pressed && { opacity: 0.65 }]}
            >
              <MaterialCommunityIcons name="calendar-plus" size={18} color={colors.primary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('traditional.share')} · ${eventLabel(event, lang)}`}
              hitSlop={6}
              onPress={() => void shareDay(day)}
              style={({ pressed }) => [styles.shareButton, { backgroundColor: colors.primaryBg }, pressed && { opacity: 0.65 }]}
            >
              <MaterialCommunityIcons name="share-variant-outline" size={18} color={colors.primary} />
            </Pressable>
          </View>
        </View>
        <AppText bold color={colors.primaryDark}>{t('traditional.pooja')} · {formatClockRange({ start: pooja, end }, place).replace(/ (AM|PM)/g, '\u00A0$1')}</AppText>
        <AppText size={13} color={colors.muted}>{t('traditional.waking')} · {formatClockRange({ start: waking, end }, place).replace(/ (AM|PM)/g, '\u00A0$1')}</AppText>
        <ReminderButton event={event} saved={saved} now={now} select={(next) => { setNotice(null); select(next); }} />
      </Card>;
    })}
    {shareText !== null && (
      <ShareTextSheet
        title={t('traditional.copyTitle')}
        text={shareText}
        onClose={() => setShareText(null)}
      />
    )}
    <CalendarEventSheet
      visible={calendarDraft !== null}
      event={calendarDraft?.event ?? null}
      dateSummary={calendarDraft?.dateSummary ?? ''}
      timeSummary={calendarDraft?.timeSummary ?? ''}
      onClose={() => setCalendarDraft(null)}
    />
    <BottomSheet visible={!!selected || listing} title={t(selected ? 'traditional.remind' : 'traditional.reminders')}
      titleAccessibilityLabel={listing && !selected ? t('traditional.saved') : undefined}
      onClose={() => { if (!busy) close(); }}>
      <ScrollView contentContainerStyle={styles.stack}>
        {selected ? <>
          <AppText bold>{eventLabel(selected, lang)}</AppText>
          <AppText>{basisName(selected)}</AppText>
          {previous && <>
            <AppText>{t('traditional.saved')} · {t(`traditional.${previous.lead}`)} · {basisName(previous)}</AppText>
            <AppText size={13}>{t('traditional.replace')}</AppText>
          </>}
          <LeadOptions selected={selected} now={now} busy={busy} saveReminder={saveReminder} />
          {previous && <Button variant="danger" disabled={busy} title={t('traditional.remove')}
            accessibilityLabel={`${eventLabel(selected, lang)} · ${t('traditional.remove')}`}
            onPress={() => void saveReminder()} />}
        </> : saved.map(item => <Card key={eventId(item)} style={styles.stack}>
          <AppText bold>{eventLabel(item, lang)}</AppText>
          <Button variant="outline" title={t(`traditional.${item.lead}`) + ' · ' + basisName(item)}
            accessibilityLabel={`${t(`traditional.${item.lead}`)} · ${basisName(item)} · ${eventLabel(item, lang)}`}
            onPress={() => select(item)} />
        </Card>)}
      </ScrollView>
    </BottomSheet>
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  stack: { gap: spacing.sm },
  flex: { flex: 1, gap: 4 },
  eventHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  eventMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  countdownPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  shareButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
