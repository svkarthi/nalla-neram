import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationContext } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AYANA, chandrashtamaRashi, DAY_YOGA_NAMES, dayYoga, DIRECTION_NAMES, isDakshinayana, PARIHARAM, ritu, sakaYear } from '@core/astro/dayExtras';
import { formatHolidayBadge, HOLIDAY_KIND_LABEL, holidaysOn } from '@core/astro/holidays';
import { GREGORIAN_MONTHS, PLANETS, RASHIS, SPECIAL_DAYS, TAMIL_MONTHS, TAMIL_YEARS, WEEKDAYS } from '@core/astro/names';
import { addDays, daysBetween, daysInMonth, formatClock, formatClockRange, sameDate, toLocal, type CivilDate } from '@core/astro/time';
import BottomSheet from '@core/components/BottomSheet';
import CalendarEventSheet from '@core/components/CalendarEventSheet';
import ExpandableSection from '@core/components/ExpandableSection';
import InfoNote from '@core/components/InfoNote';
import ObservanceIcon from '@core/components/ObservanceIcon';
import PlacePicker from '@core/components/PlacePicker';
import ShareTextSheet from '@core/components/ShareTextSheet';
import { AppText, Button, Card, Chip, IconBadge, PillButton, Stepper, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useNow } from '@core/hooks/useNow';
import { usePlace } from '@core/hooks/usePlace';
import type { RootStackParamList } from '@core/navigation/types';
import { useAppSelector } from '@core/store/hooks';
import { colors as defaultColors, spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import type { CalendarEventInput } from '@core/utils/calendarEvent';
import { hapticTap } from '@core/utils/haptics';
import { useContext, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { todayPadhigamRecommendation } from '../../padhigam/data';
import CalendarShare from '../components/CalendarShare';
import DayTimes from '../components/DayTimes';
import { festivalTimingsForDay, formatFestivalRange, upcomingFestivalTimings, type FestivalTimingCard } from '../festivalTimings';
import { activeGoodHora, isKarinaalDay, nallaNeramDay, statusAt } from '../logic';

type Props = { route?: { params?: RootStackParamList['NallaNeram'] } };

export default function NallaNeramScreen({ route }: Props = {}) {
  const { t } = useTranslation('nallaNeram');
  const { tr } = useLang();
  const { colors } = useTheme();
  const QUALITY_COLOR = { good: colors.good, mixed: colors.ok, avoid: colors.bad };
  const place = usePlace();
  const basis = useAppSelector((s) => s.profile.dayPartBasis) ?? 'sun';
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);
  const now = useNow();
  const bottomInset = useBottomInset();
  const navigation = useContext(NavigationContext) as NativeStackNavigationProp<RootStackParamList> | undefined;
  const localNow = useMemo(() => toLocal(now, place), [now, place]);
  const today = localNow.date;
  const paramDate = route?.params?.date;
  const paramFestival = route?.params?.festival;
  const paramRequestId = route?.params?.requestId;
  const paramKey = JSON.stringify([paramDate?.y, paramDate?.m, paramDate?.d, paramFestival, paramRequestId]);
  const [picked, setPicked] = useState<CivilDate | null>(paramDate ?? null);
  const [lastParamKey, setLastParamKey] = useState(paramKey);
  const [festivalsOpen, setFestivalsOpen] = useState(Boolean(paramFestival));
  const [festival, setFestival] = useState(paramFestival);
  const [festivalDateOnly, setFestivalDateOnly] = useState(Boolean(paramDate && paramFestival));
  if (paramKey !== lastParamKey) {
    setLastParamKey(paramKey);
    if (paramDate) {
      setPicked(paramDate);
    }
    if (paramFestival) {
      setFestival(paramFestival);
      setFestivalDateOnly(Boolean(paramDate));
      setFestivalsOpen(true);
    }
  }
  const [shareOpen, setShareOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [shareText, setShareText] = useState<string | null>(null);
  const [calendarEvent, setCalendarEvent] = useState<{ event: CalendarEventInput; dateSummary: string; timeSummary: string } | null>(null);
  const [draft, setDraft] = useState<CivilDate>(today);

  const date = picked ?? today;
  const isToday = sameDate(date, today);
  const { y, m, d } = date;
  const day = useMemo(() => nallaNeramDay({ y, m, d }, place, basis), [y, m, d, place, basis]);
  const dayHolidays = useMemo(
    () => holidaysOn({ y, m, d }, day.specials.map((s) => s.id)),
    [y, m, d, day.specials],
  );
  const festivalCards = useMemo(() => festivalTimingsForDay(day), [day]);
  const sheetFestivals = useMemo(() => {
    if (!festivalsOpen) return [];
    if (festivalDateOnly) {
      return festivalCards
        .filter(card => card.id === festival)
        .map(card => ({ date: day.panchang.date, weekday: day.weekday, tamil: day.panchang.tamil, card }));
    }
    const upcoming = upcomingFestivalTimings(today, place, basis);
    return festival ? upcoming.filter(({ card }) => card.id === festival) : upcoming;
  }, [festivalsOpen, festivalDateOnly, festivalCards, festival, day, today, place, basis]);
  const status = isToday ? statusAt(day, now.getTime()) : null;
  const goodHora = isToday ? activeGoodHora(day, now.getTime()) : null;
  const karinaal = isKarinaalDay(day);
  const localHour = isToday ? Math.floor(localNow.minutes / 60) : undefined;
  const padhigamRec = useMemo(
    () => todayPadhigamRecommendation(day, birthRashi, localHour),
    [day, birthRashi, localHour],
  );

  const { tamil } = day.panchang;
  const heading = t('date.weekdayFull', {
    weekday: tr(WEEKDAYS[day.weekday]),
    day: date.d,
    month: tr(GREGORIAN_MONTHS[date.m - 1]),
    year: date.y,
  });

  const statusTone = !status
    ? { fg: colors.muted, bg: colors.surface, border: colors.border }
    : status.kind === 'good'
      ? { fg: colors.good, bg: colors.goodBg, border: colors.good }
      : status.kind === 'neutral'
        ? { fg: colors.muted, bg: colors.surface, border: colors.border }
        : { fg: colors.bad, bg: colors.badBg, border: colors.bad };
  const statusText = !status ? '' : t(`now.${status.kind}`, { time: 'until' in status ? formatClock(status.until, place) : '' });
  const myChandrashtama =
    birthRashi !== null ? day.moonRashi.find((s) => chandrashtamaRashi(s.index) === birthRashi) : undefined;
  const myChandrashtamaUntil = myChandrashtama
    ? sameDate(toLocal(myChandrashtama.end, place).date, date)
      ? t('panchang.until', { time: formatClock(myChandrashtama.end, place) })
      : t('panchang.untilNext', {
          time: formatClock(myChandrashtama.end, place),
          nextDay: t('datetime.nextDay', { ns: 'translation' }),
        })
    : '';

  const shareDay = () => {
    const tamilLine = t('date.tamilDate', {
      year: tr(TAMIL_YEARS[tamil.yearIndex]),
      month: tr(TAMIL_MONTHS[tamil.month]),
      day: tamil.day,
    });
    const nnM = day.calendarNallaNeram.morning ? formatClockRange(day.calendarNallaNeram.morning, place) : '—';
    const nnE = day.calendarNallaNeram.evening ? formatClockRange(day.calendarNallaNeram.evening, place) : '—';
    const gowriTimes = Object.values(day.gowriNallaNeram)
      .flatMap(window => window ? [formatClockRange(window, place)] : []);
    const dy = dayYoga(day.weekday, day.panchang.nakshatra[0].index);
    const lines = [
      `📅 ${heading} (${tr(place.name)})`,
      `🗓 ${tamilLine} · ${tr(DAY_YOGA_NAMES[dy])}`,
      ...(dayHolidays.length > 0
        ? [`🏛️ ${dayHolidays.map((h) => `${tr(h.name)} (${tr(HOLIDAY_KIND_LABEL[h.kind])})`).join(', ')}`]
        : []),
      ...(day.specials.length > 0 ? [`🪔 ${day.specials.map((s) => tr(SPECIAL_DAYS[s.id])).join(', ')}`] : []),
      ...festivalCards.flatMap((c) => [
        `✨ ${tr(c.heading)}:`,
        ...c.slots.map(
          (s) =>
            `  • ${tr(s.label)}: ${formatFestivalRange(s.window, date, place, tr, t('datetime.nextDay', { ns: 'translation' }))}`,
        ),
      ]),
      '',
      `🌅 ${t('good.brahmaMuhurtham')}: ${formatClockRange(day.brahmaMuhurtham, place)}`,
      `✅ ${t('good.nallaNeram')}: ${t('good.morning')} ${nnM} | ${t('good.evening')} ${nnE}`,
      `✅ ${t('good.gowriNallaNeram')}: ${gowriTimes.join(' | ')}`,
      ...(day.muhurthaWindows.length > 0
        ? [`🪔 ${t('good.muhurtham')}: ${day.muhurthaWindows.map((w) => formatClockRange(w, place)).join(', ')}`]
        : []),
      '',
      `⛔ ${t('avoid.rahu')}: ${formatClockRange(day.rahu, place)}`,
      `⛔ ${t('avoid.yama')}: ${formatClockRange(day.yama, place)}`,
      `⛔ ${t('avoid.kuligai')}: ${formatClockRange(day.kuligai, place)}`,
      `🧭 ${t('sulam.title')}: ${tr(DIRECTION_NAMES[day.sulam.direction])} (${tr(PARIHARAM[day.sulam.remedy])})`,
    ];
    void Share.share({ message: lines.join('\n') });
  };

  const shareFestivalCard = async (card: FestivalTimingCard, targetDate: CivilDate, targetWeekday: number) => {
    const dateLine = t('date.weekdayFull', {
      weekday: tr(WEEKDAYS[targetWeekday]),
      day: targetDate.d,
      month: tr(GREGORIAN_MONTHS[targetDate.m - 1]),
      year: targetDate.y,
    });
    const lines = [
      `🪔 ${tr(card.festival)} — ${tr(card.heading)}`,
      `📅 ${dateLine} (${tr(place.name)})`,
      '',
      ...card.slots.map(
        (s) =>
          `✅ ${tr(s.label)}: ${formatFestivalRange(s.window, targetDate, place, tr, t('datetime.nextDay', { ns: 'translation' }))}`,
      ),
      '',
      `💡 ${tr(card.tip)}`,
    ];
    const message = lines.join('\n');
    try {
      hapticTap();
      await Share.share({ message });
    } catch {
      if (Platform.OS === 'web') setShareText(message);
    }
  };

  const openJump = () => {
    setDraft(date);
    setJumpOpen(true);
  };

  const maxDay = daysInMonth(draft.y, draft.m);

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <View style={styles.topBar}>
        <PlacePicker />
        <PillButton
          compact
          icon="calendar-search"
          label={t('common.date')}
          accessibilityLabel={t('date.pickDate')}
          onPress={openJump}
        />
        <PillButton
          compact
          icon="share-variant-outline"
          label={t('common.share', { ns: 'translation' })}
          onPress={() => setShareOpen(true)}
        />
        <PillButton
          compact
          icon="oil-lamp"
          label={t('festival.button')}
          onPress={() => {
            hapticTap();
            setFestival(undefined);
            setFestivalDateOnly(false);
            setFestivalsOpen(true);
          }}
        />
      </View>

      <Stepper
        label={heading}
        onPrev={() => setPicked(addDays(date, -1))}
        onNext={() => setPicked(addDays(date, 1))}
        onReset={isToday ? undefined : () => setPicked(null)}
        resetLabel={t('datetime.today')}
        resetAccessibilityLabel={t('date.goToday')}
      />

      <Card variant="hero" style={styles.heroCenter}>
        <AppText bold size={19} color={colors.heroText} center>
          {t('date.tamilDate', {
            year: tr(TAMIL_YEARS[tamil.yearIndex]),
            month: tr(TAMIL_MONTHS[tamil.month]),
            day: tamil.day,
          })}
        </AppText>
        <AppText size={12} color={colors.heroAccent} center>
          {t('calendar.ritu', {
            ayana: tr(isDakshinayana(tamil.month) ? AYANA.dakshinayana : AYANA.uttarayana),
            ritu: tr(ritu(tamil.month).sanskrit),
            season: tr(ritu(tamil.month).tamil),
            saka: sakaYear(tamil.yearStartGregorian),
          })}
        </AppText>
        <View style={styles.sunRow}>
          <View style={styles.sunPill}>
            <MaterialCommunityIcons name="weather-sunset-up" size={15} color={colors.heroAccent} />
            <AppText size={12} color={colors.heroText}>
              {t('date.sunrise')} {formatClock(day.panchang.sunrise, place)}
            </AppText>
          </View>
          <View style={styles.sunPill}>
            <MaterialCommunityIcons name="weather-sunset-down" size={15} color={colors.heroAccent} />
            <AppText size={12} color={colors.heroText}>
              {t('date.sunset')} {formatClock(day.panchang.sunset, place)}
            </AppText>
          </View>
        </View>
        {dayHolidays.length > 0 ? (
          <View style={styles.sunRow}>
            {dayHolidays.map((h) => (
              <View
                key={h.id}
                style={[styles.sunPill, { backgroundColor: h.kind === 'govt' ? colors.holidayGovt : colors.holidayOffice }]}
              >
                <MaterialCommunityIcons
                  name={h.kind === 'govt' ? 'bank-outline' : 'office-building-outline'}
                  size={14}
                  color={colors.heroAccent}
                />
                <AppText size={12} bold color={colors.heroText} style={{ flexShrink: 1 }}>
                  {formatHolidayBadge(h, tr)}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      {status || (myChandrashtama && birthRashi !== null) ? (
        <Card
          style={[
            styles.statusCard,
            {
              borderColor: myChandrashtama && birthRashi !== null ? colors.bad : statusTone.border,
              backgroundColor: myChandrashtama && birthRashi !== null ? colors.badBg : statusTone.bg,
            },
          ]}
        >
          {status ? (
            <AppText bold size={14} color={statusTone.fg} center>
              {statusText}
            </AppText>
          ) : null}
          {goodHora ? (
            <AppText size={12} color={colors.muted} center>
              {t('home.horaiActive', {
                ns: 'translation',
                planet: tr(PLANETS[goodHora.planet]),
                time: formatClock(goodHora.end, place),
              })}
            </AppText>
          ) : null}
          {karinaal ? (
            <AppText bold size={12} color={colors.bad} center>
              {t('home.karinaalNote', { ns: 'translation' })}
            </AppText>
          ) : null}
          {status && myChandrashtama && birthRashi !== null ? <View style={styles.statusDivider} /> : null}
          {myChandrashtama && birthRashi !== null ? (
            <View style={styles.row}>
              <MaterialCommunityIcons name="alert-circle" size={18} color={colors.bad} />
              <AppText bold size={13} color={colors.bad} style={styles.flex}>
                {t('chandrashtama.personalAlert', { rashi: tr(RASHIS[birthRashi]), until: myChandrashtamaUntil })}
              </AppText>
            </View>
          ) : null}
        </Card>
      ) : null}

      {festivalCards.map((card) => (
        <Card key={card.id} variant="tinted" style={styles.festivalCard}>
          <View style={styles.row}>
            <ObservanceIcon id={card.id} size={34} />
            <View style={styles.flex}>
              <AppText size={11} bold color={colors.primary}>
                {tr(card.festival)}
              </AppText>
              <AppText bold size={15} color={colors.primaryDark}>
                {tr(card.heading)}
              </AppText>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {card.slots.length === 1 ? (
              <PillButton
                icon="calendar-plus"
                compact
                label={t('common.addToCalendar', { ns: 'translation' })}
                onPress={() => {
                  const onlySlot = card.slots[0];
                  const slotStartDate = toLocal(new Date(onlySlot.window.start), place).date;
                  setCalendarEvent({
                    event: {
                      title: `${tr(card.festival)} — ${tr(onlySlot.label)}`,
                      description: tr(card.tip),
                      location: tr(place.name),
                      timezone: place.timeZone ?? 'UTC',
                      startMs: onlySlot.window.start,
                      endMs: onlySlot.window.end,
                    },
                    dateSummary: `${slotStartDate.d} ${tr(GREGORIAN_MONTHS[slotStartDate.m - 1])} ${slotStartDate.y}`,
                    timeSummary: formatFestivalRange(onlySlot.window, slotStartDate, place, tr, t('datetime.nextDay', { ns: 'translation' })),
                  });
                }}
              />
            ) : null}
            <PillButton
              icon="share-variant-outline"
              compact
              label={t('common.share', { ns: 'translation' })}
              onPress={() => void shareFestivalCard(card, date, day.weekday)}
            />
          </View>
          <View style={styles.slotList}>
            {card.slots.map((s, idx) => {
              const slotStartDate = toLocal(new Date(s.window.start), place).date;
              const slotDateLabel = `${slotStartDate.d} ${tr(GREGORIAN_MONTHS[slotStartDate.m - 1])} ${slotStartDate.y}`;
              const slotTimeLabel = formatFestivalRange(s.window, date, place, tr, t('datetime.nextDay', { ns: 'translation' }));
              return (
                <View key={idx} style={styles.slotRow}>
                  <AppText size={13} color={colors.text} style={styles.flex}>
                    {tr(s.label)}
                  </AppText>
                  <AppText bold size={13} color={colors.good} style={styles.slotTime}>
                    {slotTimeLabel}
                  </AppText>
                  {card.slots.length > 1 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${t('common.addToCalendar', { ns: 'translation' })} · ${tr(s.label)} · ${slotDateLabel}`}
                      hitSlop={6}
                      onPress={() =>
                        setCalendarEvent({
                          event: {
                            title: `${tr(card.festival)} — ${tr(s.label)}`,
                            description: tr(card.tip),
                            location: tr(place.name),
                            timezone: place.timeZone ?? 'UTC',
                            startMs: s.window.start,
                            endMs: s.window.end,
                          },
                          dateSummary: slotDateLabel,
                          timeSummary: formatFestivalRange(s.window, slotStartDate, place, tr, t('datetime.nextDay', { ns: 'translation' })),
                        })
                      }
                      style={({ pressed }) => ({
                        minWidth: 44,
                        minHeight: 44,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 22,
                        backgroundColor: colors.primaryBg,
                        opacity: pressed ? 0.65 : 1,
                      })}
                    >
                      <MaterialCommunityIcons name="calendar-plus" size={18} color={colors.primary} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>
          <AppText size={12} color={colors.muted}>
            {tr(card.tip)}
          </AppText>
        </Card>
      ))}

      <DayTimes day={day} date={date} place={place} nowMs={isToday ? now.getTime() : null} />
      {shareOpen && <CalendarShare day={day} heading={heading} onClose={() => setShareOpen(false)} onText={shareDay} />}

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          hapticTap();
          navigation?.navigate('Padhigam', {
            screen: 'PadhigamReader',
            params: { padhigamId: padhigamRec.padhigam.id },
          });
        }}
        style={({ pressed }) => pressed && { opacity: 0.86, transform: [{ scale: 0.99 }] }}
      >
        <Card variant="tinted" style={styles.padhigamCard}>
          <View style={styles.row}>
            <IconBadge icon="book-open-page-variant-outline" color={colors.saffron} bg={colors.primaryBg} size={40} />
            <View style={styles.flex}>
              <View style={styles.padhigamTopRow}>
                <AppText size={11} bold color={colors.primary}>
                  {t('todayBanner.nallaNeramTitle', { ns: 'padhigam' })} · {tr(padhigamRec.badge)}
                </AppText>
              </View>
              <AppText bold size={14} color={colors.primaryDark}>
                {tr(padhigamRec.padhigam.title)}
              </AppText>
              <AppText size={12} color={colors.muted} numberOfLines={2}>
                {tr(padhigamRec.reason)}
              </AppText>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.primary} />
          </View>
        </Card>
      </Pressable>

      <ExpandableSection
        title={t('hora.title')}
        icon="orbit"
        color={colors.primaryDark}
        bg={colors.surface}
        defaultOpen={false}
        extra={<InfoNote title={t('hora.title')} topic="hora" />}
      >
        <Card style={styles.gap}>
          {day.horas.map((h, i) => {
            const active = isToday && now.getTime() >= h.start && now.getTime() < h.end;
            return (
              <View
                key={h.start}
                style={[
                  styles.horaItem,
                  active && {
                    backgroundColor: colors.primaryBg,
                    borderRadius: 10,
                    padding: 8,
                    borderBottomWidth: 0,
                  },
                ]}
              >
                <View style={styles.horaMainRow}>
                  <AppText size={12} color={active ? colors.primary : colors.muted} bold={active}>
                    {h.night ? t('hora.night') : t('hora.day')} {(i % 12) + 1}
                  </AppText>
                  <AppText bold size={14} style={styles.flex} color={active ? colors.primaryDark : colors.text}>
                    {tr(PLANETS[h.planet])}
                  </AppText>
                  <AppText size={12} color={colors.muted} style={styles.horaTime}>
                    {formatClockRange(h, place)}
                  </AppText>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {active ? <Chip label={t('hora.now')} color={colors.primary} variant="solid" style={styles.noMargin} /> : null}
                  <Chip
                    label={t(`hora.quality.${h.quality}`)}
                    color={QUALITY_COLOR[h.quality]}
                    style={[styles.noMargin, styles.horaQuality]}
                  />
                </View>
                <AppText size={11} color={colors.muted}>
                  {t(`hora.use.${h.planet}` as const)}
                </AppText>
              </View>
            );
          })}
        </Card>
      </ExpandableSection>

      <AppText size={12} color={colors.muted}>
        {t('note')}
      </AppText>
      {navigation ? (
        <View style={{ alignItems: 'flex-start' }}>
          <PillButton
            icon="book-open-variant"
            label={t('rulebook.howCalculated', { ns: 'translation' })}
            onPress={() => {
              hapticTap();
              navigation.navigate('Rulebook', { section: 'dayparts' });
            }}
          />
        </View>
      ) : null}

      <BottomSheet scrollable visible={jumpOpen} title={t('date.jumpTitle')} onClose={() => setJumpOpen(false)} maxHeight="85%">
        <Stepper
          label={String(draft.y)}
          onPrev={() => setDraft((p) => ({ ...p, y: p.y - 1, d: Math.min(p.d, daysInMonth(p.y - 1, p.m)) }))}
          onNext={() => setDraft((p) => ({ ...p, y: p.y + 1, d: Math.min(p.d, daysInMonth(p.y + 1, p.m)) }))}
        />
        <View style={styles.monthGrid}>
          {GREGORIAN_MONTHS.map((gm, idx) => {
            const mm = idx + 1;
            const active = draft.m === mm;
            return (
              <Pressable
                key={mm}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  hapticTap();
                  setDraft((p) => ({ ...p, m: mm, d: Math.min(p.d, daysInMonth(p.y, mm)) }));
                }}
                style={[styles.monthCell, active && styles.cellActive]}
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
            const active = draft.d === dd;
            return (
              <Pressable
                key={dd}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  hapticTap();
                  setPicked({ y: draft.y, m: draft.m, d: dd });
                  setJumpOpen(false);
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
        <Button title={t('common.cancel', { ns: 'translation' })} variant="outline" onPress={() => setJumpOpen(false)} />
      </BottomSheet>

      <BottomSheet
        visible={festivalsOpen}
        title={festival ? tr(SPECIAL_DAYS[festival]) : t('festival.sheetTitle')}
        onClose={() => setFestivalsOpen(false)}
        maxHeight="88%"
      >
        <ScrollView contentContainerStyle={styles.gap}>
          <AppText size={12} color={colors.muted}>
            {festival ? t('festival.city', { city: tr(place.name) }) : t('festival.sheetHint', { city: tr(place.name) })}
          </AppText>
          {sheetFestivals.length === 0 && (
            <AppText>{t(festivalDateOnly ? 'festival.noSlotsForDate' : 'festival.noUpcomingSlots')}</AppText>
          )}
          {sheetFestivals.map(({ date: fDate, weekday: fWeekday, tamil: fTamil, card }) => {
            const delta = daysBetween(today, fDate);
            const when =
              delta === 0
                ? t('datetime.today', { ns: 'translation' })
                : delta === 1
                  ? t('festival.tomorrow')
                  : t('festival.inDays', { days: delta });
            return (
              <Card key={`${card.id}-${fDate.y}-${fDate.m}-${fDate.d}`} style={styles.gap}>
                <View style={styles.row}>
                  <ObservanceIcon id={card.id} size={30} />
                  <View style={styles.flex}>
                    <AppText bold size={14} color={colors.primaryDark}>
                      {tr(card.festival)}
                    </AppText>
                    <AppText size={12} color={colors.muted}>
                      {fDate.d} {tr(GREGORIAN_MONTHS[fDate.m - 1])} {fDate.y} · {tr(WEEKDAYS[fWeekday])} ·{' '}
                      {tr(TAMIL_MONTHS[fTamil.month])} {fTamil.day}
                    </AppText>
                  </View>
                  {delta >= 0 && <Chip label={when} color={colors.primary} style={styles.noMargin} />}
                </View>
                <AppText bold size={13} color={colors.primary}>
                  {tr(card.heading)}
                </AppText>
                <View style={styles.slotList}>
                  {card.slots.map((s, idx) => (
                    <View key={idx} style={styles.slotRow}>
                      <AppText size={12} color={colors.text} style={styles.flex}>
                        {tr(s.label)}
                      </AppText>
                      <AppText bold size={12} color={colors.good} style={styles.slotTime}>
                        {formatFestivalRange(s.window, fDate, place, tr, t('datetime.nextDay', { ns: 'translation' }))}
                      </AppText>
                    </View>
                  ))}
                </View>
                {(festival || card.alternateDates) && (
                  <AppText size={12} color={colors.muted}>{tr(card.tip)}</AppText>
                )}
                <View style={styles.festivalActions}>
                  {(card.alternateDates ?? [fDate]).map((option) => (
                    <PillButton
                      key={`${option.y}-${option.m}-${option.d}`}
                      icon="calendar-arrow-right"
                      label={card.alternateDates
                        ? `${t('festival.openDay')} · ${option.d} ${tr(GREGORIAN_MONTHS[option.m - 1])}`
                        : t('festival.openDay')}
                      onPress={() => {
                        hapticTap();
                        setPicked(option);
                        setFestivalsOpen(false);
                      }}
                    />
                  ))}
                  <PillButton
                    icon="share-variant-outline"
                    label={t('common.share', { ns: 'translation' })}
                    onPress={() => void shareFestivalCard(card, fDate, fWeekday)}
                  />
                </View>
              </Card>
            );
          })}
          {festivalDateOnly && (
            <Button variant="outline" title={t('festival.upcoming')} onPress={() => setFestivalDateOnly(false)} />
          )}
        </ScrollView>
      </BottomSheet>

      {shareText !== null && (
        <ShareTextSheet
          title={t('common.share', { ns: 'translation' })}
          text={shareText}
          onClose={() => setShareText(null)}
        />
      )}
      <CalendarEventSheet
        visible={calendarEvent !== null}
        event={calendarEvent?.event ?? null}
        dateSummary={calendarEvent?.dateSummary ?? ''}
        timeSummary={calendarEvent?.timeSummary ?? ''}
        onClose={() => setCalendarEvent(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: defaultColors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs, maxWidth: '100%' },
  heroCenter: { alignItems: 'center', gap: 6 },
  sunRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center', maxWidth: '100%' },
  sunPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '100%',
    backgroundColor: defaultColors.heroSurface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusCard: { borderWidth: 1.5, paddingVertical: 10, gap: spacing.sm },
  statusDivider: { height: StyleSheet.hairlineWidth, backgroundColor: defaultColors.border },
  padhigamCard: { borderColor: defaultColors.primary + '44', paddingVertical: 12 },
  padhigamTopRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gap: { gap: spacing.sm },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  horaItem: { gap: 4 },
  horaMainRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  horaTime: { flexShrink: 0 },
  horaQuality: { alignSelf: 'flex-start' },
  noMargin: { marginRight: 0, marginBottom: 0 },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  monthCell: {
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
  festivalCard: { gap: spacing.sm, borderColor: defaultColors.primary + '55' },
  slotList: { gap: 6 },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: defaultColors.card,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: defaultColors.border,
  },
  slotTime: { flexShrink: 1, textAlign: 'right' },
  festivalActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
