import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GREGORIAN_MONTHS, TAMIL_MONTHS, WEEKDAYS } from '@core/astro/names';
import { placeById } from '@core/astro/places';
import { useNow } from '@core/hooks/useNow';
import { formatClock, toLocal, weekdayOf } from '@core/astro/time';
import BottomSheet from '@core/components/BottomSheet';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { setVastuReminders } from '@core/store/settingsSlice';
import { allowReminders } from '@core/utils/reminders';
import { VASTU_ALERT_LIMIT, alertTimes, eventId, eventLabel, pendingBookings, type Lead, type VastuBooking, type VastuEvent } from '../utils/reminders';
import PlacePicker from '@core/components/PlacePicker';
import { AppText, Button, Card, PillButton, Segmented, Stepper, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { usePlace } from '@core/hooks/usePlace';
import { colors, spacing } from '@core/theme';
import { hapticSuccess, hapticTap } from '@core/utils/haptics';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ROOM_BY_ID } from '../data/rooms';
import type { VastuStackParamList } from '../navigation/types';
import { measureRoomSide, upcomingVastuDays, vastuDays, type VastuBasis } from '../utils/tradition';

const MIN_YEAR = 1900;
const MAX_YEAR = 2100;
const NON_DIGITS = /\D/g;

function Side({ axis }: { axis: 'length' | 'width' }) {
  const { t } = useTranslation('vastu');
  const [feet, setFeet] = useState('');
  const [inches, setInches] = useState('');
  const touched = feet !== '' || inches !== '';
  const errors: { feet?: string; inches?: string; total?: string } = {};
  if (feet !== '' && !/^\d{1,3}$/.test(feet)) {
    errors.feet = t('traditional.feetRange');
  }
  if (inches !== '' && (!/^\d{1,2}$/.test(inches) || Number(inches) > 11)) {
    errors.inches = t('traditional.inchesRange');
  }
  if (!errors.feet && !errors.inches && feet !== '') {
    const total = Number(feet) + (inches === '' ? 0 : Number(inches)) / 12;
    if (!(total > 0)) errors.total = t('traditional.positiveMeasure');
  }
  const invalid = Boolean(errors.feet || errors.inches || errors.total);
  const assessment = !invalid && feet !== '' ? measureRoomSide(feet, inches) : null;
  const statusColor = assessment?.status === 'favourable'
    ? colors.good
    : assessment?.status === 'unfavourable' ? colors.bad : colors.muted;
  const statusIcon = assessment?.status === 'favourable'
    ? 'check-circle-outline'
    : assessment?.status === 'unfavourable' ? 'alert-circle-outline' : 'help-circle-outline';
  const clear = () => {
    setFeet('');
    setInches('');
  };
  return <Card style={styles.stack}>
    <View style={styles.sideHeader}>
      <AppText bold>{t(`traditional.${axis}`)}</AppText>
      {touched ? (
        <PillButton
          label={t('traditional.clear')}
          accessibilityLabel={`${t(`traditional.${axis}`)} · ${t('traditional.clear')}`}
          onPress={clear}
        />
      ) : null}
    </View>
    <View style={styles.row}>
      <MeasureField label={t('traditional.feet')} axisLabel={t(`traditional.${axis}`)} value={feet} onChange={setFeet} error={errors.feet} />
      <MeasureField label={t('traditional.inches')} axisLabel={t(`traditional.${axis}`)} value={inches} onChange={setInches} error={errors.inches} />
    </View>
    {errors.total ? (
      <AppText size={12} color={colors.bad} accessibilityLiveRegion="polite">
        {errors.total}
      </AppText>
    ) : null}
    {assessment ? <>
      <View style={styles.statusRow}>
        <MaterialCommunityIcons name={statusIcon} size={18} color={statusColor} />
        <AppText bold size={14} color={statusColor} style={styles.flex}>
          {t(`traditional.${assessment.status}`)}
        </AppText>
      </View>
      {assessment.theme ? <AppText size={13}>{t(`traditional.themes.${assessment.theme}`)}</AppText> : null}
      {assessment.status !== 'favourable' && assessment.alternatives.length > 0
        ? <AppText size={13}>{t('traditional.nearby', { sizes: assessment.alternatives.join(' · ') })}</AppText>
        : null}
    </> : null}
  </Card>;
}

function MeasureField({ label, axisLabel, value, onChange, error }: {
  label: string; axisLabel: string; value: string; onChange: (value: string) => void; error?: string;
}) {
  return <View style={styles.flex}>
    <AppText size={13}>{label}</AppText>
    <TextInput
      accessibilityLabel={axisLabel + ' · ' + label}
      accessibilityHint={error}
      value={value}
      keyboardType="number-pad"
      onChangeText={(text) => onChange(text.replace(NON_DIGITS, ''))}
      style={[styles.input, error && styles.inputError]}
    />
    {error ? (
      <AppText size={12} color={colors.bad} accessibilityLiveRegion="polite">
        {error}
      </AppText>
    ) : null}
  </View>;
}

export function ManaiyadiScreen({ route }: Pick<NativeStackScreenProps<VastuStackParamList, 'Manaiyadi'>, 'route'>) {
  const { t } = useTranslation('vastu');
  const { tr } = useLang();
  const inset = useBottomInset();
  const room = route.params?.roomId;
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.container, { paddingBottom: inset }]}>
    {room && <AppText bold>{tr(ROOM_BY_ID[room].name)}</AppText>}
    <AppText size={14}>{t('traditional.measureHint')}</AppText>
    <Side axis="length" />
    <Side axis="width" />
    <AppText size={12} color={colors.muted}>{t('traditional.measureSource')}</AppText>
  </ScrollView>;
}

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
      : t(`traditional.${lead}`) + ' · ' + formatClock(new Date(times[lead]), placeById(selected.city));
    return <Button key={lead} title={title} accessibilityLabel={`${eventLabel(selected, lang)} · ${title}`}
      variant="outline" disabled={busy} onPress={() => void saveReminder(lead)} />;
  })}</>;
}

type VastuDay = ReturnType<typeof vastuDays>[number];

export function VastuDaysScreen() {
  const { t } = useTranslation('vastu');
  const { tr, lang } = useLang();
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
            { text: t('traditional.openSettings'), onPress: () => { void Linking.openSettings(); } },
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
  const clock = (instant: Date) => formatClock(instant, place);

  const shareDay = async ({ date, tamil, pooja, waking, end }: VastuDay) => {
    const lines = [
      `🪔 ${t('traditional.pooja')}`,
      `${tr(WEEKDAYS[weekdayOf(date)])} · ${date.d} ${tr(GREGORIAN_MONTHS[date.m - 1])} ${date.y}`,
      `${tr(TAMIL_MONTHS[tamil.month])} ${tamil.day}`,
      tr(place.name),
      `${t('traditional.pooja')} · ${clock(pooja)} – ${clock(end)}`,
      `${t('traditional.waking')} · ${clock(waking)} – ${clock(end)}`,
    ];
    try {
      hapticTap();
      await Share.share({ message: lines.join('\n') });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      Alert.alert(t('traditional.shareFailed'));
    }
  };

  return <ScrollView contentContainerStyle={[styles.container, { paddingBottom: inset }]}>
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
      : saved.length > 0 && <Button variant="outline" title={t('traditional.saved') + ' (' + saved.length + ')'}
        onPress={() => { setNotice(null); setListing(true); }} />}
    {shown.map((day) => {
      const { date, tamil, pooja, waking, end } = day;
      const event: VastuEvent = { date, city, basis, pooja: +pooja, end: +end };
      return <Card key={date.y + '-' + date.m + '-' + date.d} style={styles.stack}>
        <View style={styles.eventHead}>
          <AppText bold style={styles.flex}>
            {tr(WEEKDAYS[weekdayOf(date)])} · {date.d} {tr(GREGORIAN_MONTHS[date.m - 1])} {date.y}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('traditional.share')} · ${eventLabel(event, lang)}`}
            hitSlop={6}
            onPress={() => void shareDay(day)}
            style={({ pressed }) => [styles.shareButton, pressed && { opacity: 0.65 }]}
          >
            <MaterialCommunityIcons name="share-variant-outline" size={18} color={colors.primary} />
          </Pressable>
        </View>
        <AppText size={14}>{tr(TAMIL_MONTHS[tamil.month])} {tamil.day}</AppText>
        <AppText bold color={colors.primaryDark}>{t('traditional.pooja')} · {clock(pooja)} – {clock(end)}</AppText>
        <AppText size={13} color={colors.muted}>{t('traditional.waking')} · {clock(waking)} – {clock(end)}</AppText>
        <ReminderButton event={event} saved={saved} now={now} select={(next) => { setNotice(null); select(next); }} />
      </Card>;
    })}
    <BottomSheet visible={!!selected || listing} title={t(selected ? 'traditional.remind' : 'traditional.saved')}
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
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: colors.bg },
  stack: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1, gap: 4 },
  sideHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  input: { borderRadius: 10, borderColor: colors.border, borderWidth: 1, minHeight: 46, paddingHorizontal: 10, color: colors.text },
  inputError: { borderColor: colors.bad, borderWidth: 1.5 },
  eventHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  shareButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryBg,
  },
});
