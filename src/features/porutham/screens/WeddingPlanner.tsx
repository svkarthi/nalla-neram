import InfoNote from '@core/components/InfoNote';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GREGORIAN_MONTHS, NAKSHATRAS, PAKSHA, RASHIS, WEEKDAYS, tithiName } from '@core/astro/names';
import { pakshaOf } from '@core/astro/panchang';
import { placeById } from '@core/astro/places';
import type { Place } from '@core/astro/sunrise';
import { addDays, daysBetween, daysInMonth, formatClockRange, localInstant, toLocal, weekdayOf, type CivilDate } from '@core/astro/time';
import CalendarEventSheet from '@core/components/CalendarEventSheet';
import ExpandableSection from '@core/components/ExpandableSection';
import PlacePicker from '@core/components/PlacePicker';
import { AppText, Button, Card, Segmented } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { usePlace } from '@core/hooks/usePlace';
import { useTheme } from '@core/themeContext';
import { spacing } from '@core/theme';
import type { CalendarEventInput } from '@core/utils/calendarEvent';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import BirthTimeSheet from '../../birth-star/components/BirthTimeSheet';
import BirthTimeNotice from '../../birth-star/components/BirthTimeNotice';
import { resolveBirth, formatBirthTime, type Occurrence } from '../../birth-star/logic';
import { rashisForNakshatra } from '../logic';
import { hasClearMoonPosition, personalChecks, weddingDay, type Couple, type Reason, type WeddingDay, type WeddingWindow } from '../muhurtham';
import { eclipsePeaks } from '../planets';
import { labels as l, reasonDetails, reasons } from '../weddingLabels';

const pad = (n: number) => String(n).padStart(2, '0');
const display = ({ d, m, y }: CivilDate) => [pad(d), pad(m), y].join('/');
function parseDate(value: string) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return null;
  const [d, m, y] = value.split('/').map(Number);
  return y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) ? { d, m, y } : null;
}

function Field({ label, value, change, person, error }: {
  person?: string;
  label: string; value: string; change: (s: string) => void; error?: string;
}) {
  const { colors } = useTheme();
  return <View style={styles.flex}>
    <AppText size={13} bold>{label}</AppText>
    <TextInput accessibilityLabel={person ? person + ' · ' + label : label} accessibilityHint={error}
      value={value} style={[styles.input, { backgroundColor: colors.card, borderColor: error ? colors.bad : colors.border, color: colors.text }]} keyboardType="number-pad"
      placeholder="DD/MM/YYYY" placeholderTextColor={colors.muted}
      onChangeText={s => {
        const digits = s.replace(/\D/g, '').slice(0, 8);
        const groups = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)];
        change(groups.filter(Boolean).join('/'));
      }} />
    {error && <AppText size={12} color={colors.bad}>{error}</AppText>}
  </View>;
}

type Birth = { date: string; minutes: number | null; city: string; occurrence?: Occurrence };
function birthResolution(input: Birth) {
  const date = parseDate(input.date);
  const { minutes } = input;
  if (!date || minutes === null) return null;
  const place = placeById(input.city);
  return resolveBirth(date, minutes, place, input.occurrence);
}

function BirthFields({ title, input, change, resolution }: {
  title: string; input: Birth; change: (v: Birth) => void; resolution: ReturnType<typeof birthResolution>;
}) {
  const { tr } = useLang();
  const { t } = useTranslation('porutham');
  const { colors } = useTheme();
  const birthTimeLabel = t('birthTime', { ns: 'birthStar' });
  const chooseTimeLabel = t('pickTime', { ns: 'birthStar' });
  const [timeOpen, setTimeOpen] = useState(false);
  const result = resolution?.chart;
  const dateError = input.date.length === 10 && !parseDate(input.date) ? tr(l.invalidDate) : undefined;
  return <Card style={styles.stack}>
    <AppText bold color={colors.primaryDark}>{title}</AppText>
    <View style={styles.row}>
      <Field person={title} label={tr(l.birth)} value={input.date} error={dateError}
        change={date => change({ ...input, date, occurrence: undefined })} />
      <View style={styles.flex}>
        <AppText size={13} bold>{birthTimeLabel}</AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={title + ' · ' + birthTimeLabel}
          accessibilityHint={input.minutes === null ? chooseTimeLabel : formatBirthTime(input.minutes)}
          style={[styles.input, styles.timeButton]}
          onPress={() => setTimeOpen(true)}
        >
          <AppText bold size={14} color={colors.primaryDark}>
            {input.minutes === null ? chooseTimeLabel : formatBirthTime(input.minutes)}
          </AppText>
        </Pressable>
      </View>
      {timeOpen && <BirthTimeSheet
        initialMinutes={input.minutes}
        onClose={() => setTimeOpen(false)}
        onConfirm={minutes => {
          change({ ...input, minutes, occurrence: undefined });
          setTimeOpen(false);
        }}
      />}
    </View>
    <PlacePicker prefixText={tr(l.city) + ' · '} selection={{ place: placeById(input.city), onChange: city => change({ ...input, city, occurrence: undefined }) }} />
    {resolution && <BirthTimeNotice resolution={resolution} occurrence={input.occurrence}
      onSelect={occurrence => change({ ...input, occurrence })} />}
    {result && <AppText size={14} color={colors.primaryDark}>
      {tr(NAKSHATRAS[result.nakshatra])} · {tr(RASHIS[result.rashi])} · {tr(l.lagna)} {tr(RASHIS[result.lagna])}
    </AppText>}
  </Card>;
}

function DayResult({ day, place, single, publicDate, onShare, onFindNext, onCancelFindNext, findingNext, nextNotFound, nextError, earliestCaution, onOpenCaution }: {
  day: WeddingDay;
  place: Place;
  single: boolean;
  publicDate: boolean;
  onShare: (message: string) => void;
  onFindNext?: () => void;
  onCancelFindNext?: () => void;
  findingNext?: boolean;
  nextNotFound?: boolean;
  nextError?: boolean;
  earliestCaution?: WeddingDay | null;
  onOpenCaution?: () => void;
}) {
  const { tr, lang } = useLang();
  const { t } = useTranslation('porutham');
  const { t: tc } = useTranslation();
  const { colors } = useTheme();
  const tint = { good: colors.good, caution: colors.ok, avoid: colors.bad };
  const { date, best, windows } = day;
  const [showBlocked, setShowBlocked] = useState(false);
  const [calEvent, setCalEvent] = useState<{ event: CalendarEventInput; dateSummary: string; timeSummary: string } | null>(null);
  const title = date.d + ' ' + tr(GREGORIAN_MONTHS[date.m - 1]) + ' ' + date.y + ' · ' + tr(WEEKDAYS[weekdayOf(date)]);
  if (!best) return <Card style={styles.stack}>
    <AppText bold>{title}</AppText>
    <AppText size={13} color={colors.muted}>{tr(l.noWindows)}</AppText>
  </Card>;

  // U5: Order suitable -> caution -> collapsed exclusions, keeping every interval & reason intact.
  const orderWeight = { good: 0, caution: 1, avoid: 2 } as const;
  const sortedWindows = [...windows].sort((a, b) => orderWeight[a.status] - orderWeight[b.status] || a.from - b.from);
  const commonAvoid =
    best.status === 'avoid'
      ? best.avoid.filter((r) => windows.every((w) => w.avoid.includes(r)))
      : [];
  const topAvoidReasons = (() => {
    if (best.status !== 'avoid') return [] as { reason: Reason; count: number }[];
    const counts = new Map<Reason, number>();
    for (const w of windows) {
      for (const r of new Set([...w.avoid, ...(w.bride?.avoid ?? []), ...(w.groom?.avoid ?? [])])) counts.set(r, (counts.get(r) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([reason, count]) => ({ reason, count }));
  })();
  const suitableWindows = sortedWindows.filter((w) => w.status !== 'avoid');
  const blockedCount = sortedWindows.length - suitableWindows.length;

  const verdict = (status: WeddingWindow['status']) => tr(publicDate && status === 'good' ? l.generalGood : l[status]);
  const times = (w: WeddingWindow) => formatClockRange({ start: w.from, end: w.until }, place);
  const explain = (list: Reason[]) => list.map(key => tr(reasons[key])).join(', ');
  const shareWindow = (w: WeddingWindow, label: string) => {
    const lines = [
      `💍 ${tr(l.wedding)}`,
      title,
      `${times(w)} · ${label}`,
      `${tr(NAKSHATRAS[w.star])} · ${tr(PAKSHA[pakshaOf(w.tithi)])} ${tr(tithiName(w.tithi))} · ${tr(l.lagna)} ${tr(RASHIS[w.lagna])}`,
    ];
    if (w.avoid.length) lines.push(`⛔ ${explain(w.avoid)}`);
    if (w.caution.length) lines.push(`⚠️ ${explain(w.caution)}`);
    for (const who of ['bride', 'groom'] as const) {
      const person = w[who];
      if (!person) continue;
      lines.push(`${t(who)} · ${t('tara')} ${person.tara} · ${t('chandra')} ${person.chandra} · ${explain([...person.avoid, ...person.caution]) || '✓'}`);
    }
    lines.push('', tr(l.note));
    onShare(lines.join('\n'));
  };
  const summaryText =
    best.status === 'avoid'
      ? (lang === 'ta' ? 'ஏற்ற நேரம் இல்லை' : 'No suitable window') +
        (commonAvoid.length ? ' · ' + explain(commonAvoid) : '')
      : verdict(best.status) + ' · ' + times(best);
  return <ExpandableSection title={title}
    defaultOpen={single} summaryColor={tint[best.status]}
    summary={summaryText}>
    <Card
      style={[
        styles.verdictBanner,
        {
          borderColor: tint[best.status] + '66',
          backgroundColor: best.status === 'good' ? colors.goodBg : best.status === 'caution' ? colors.okBg : colors.badBg,
        },
      ]}
    >
      <View style={styles.windowHeader}>
        <MaterialCommunityIcons
          name={best.status === 'good' ? 'check-circle-outline' : best.status === 'caution' ? 'alert-outline' : 'close-circle-outline'}
          size={18}
          color={tint[best.status]}
        />
        <AppText bold size={14} color={tint[best.status]} style={styles.flex}>
          {best.status === 'avoid'
            ? (lang === 'ta' ? 'இந்த நாளில் ஏற்ற முகூர்த்த நேரம் இல்லை' : 'No suitable muhurtham window on this date')
            : `${verdict(best.status)} · ${times(best)}`}
        </AppText>
      </View>
      {best.status === 'avoid' && topAvoidReasons.length > 0 ? (
        <AppText size={12} color={colors.text}>
          {lang === 'ta' ? 'முக்கியக் காரணங்கள்: ' : 'Main reasons: '}
          {topAvoidReasons
            .map(({ reason, count }) =>
              count === windows.length ? tr(reasons[reason]) : `${tr(reasons[reason])} (${count}/${windows.length})`,
            )
            .join(' · ')}
        </AppText>
      ) : null}
      {best.status === 'avoid' && topAvoidReasons.length > 0 && (
        <AppText size={13}>{tr(reasonDetails[topAvoidReasons[0].reason])}</AppText>
      )}
      {single && best.status === 'avoid' && onFindNext ? (
        <>
          <Button
            variant="outline"
            icon={findingNext ? 'close' : 'calendar-arrow-right'}
            title={
              findingNext
                ? `${tr(l.cancel)} · ${lang === 'ta' ? 'தேடுகிறது…' : 'Searching…'}`
                : (lang === 'ta' ? 'அடுத்த ஏற்ற நாளைக் காட்டுக' : 'Find next suitable date')
            }
            onPress={() => {
              if (findingNext) onCancelFindNext?.();
              else onFindNext();
            }}
          />
          {nextError ? (
            <AppText size={12} color={colors.bad} accessibilityLiveRegion="polite">
              {tr(l.failed)}
            </AppText>
          ) : nextNotFound ? (
            <View style={{ gap: 6 }}>
              <AppText size={12} color={colors.muted}>
                {lang === 'ta'
                  ? 'அடுத்த 90 நாட்களில் முழுமையாக ஏற்ற முகூர்த்த நாள் கிடைக்கவில்லை.'
                  : 'No fully suitable date found in the next 90 days.'}
              </AppText>
              {earliestCaution && onOpenCaution ? (
                <Button
                  variant="outline"
                  icon="alert-outline"
                  title={
                    lang === 'ta'
                      ? `கவனத்திற்குரிய முதல் நாள் (${display(earliestCaution.date)})`
                      : `Show earliest caution date (${display(earliestCaution.date)})`
                  }
                  onPress={onOpenCaution}
                />
              ) : null}
            </View>
          ) : null}
        </>
      ) : null}
    </Card>
    {blockedCount > 0 ? (
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: showBlocked }}
        style={styles.toggle} onPress={() => setShowBlocked(!showBlocked)}>
        <AppText bold size={14} color={colors.primary}>
          {showBlocked ? '− ' : '+ '}
          {tr(l.blocked)} ({blockedCount})
        </AppText>
      </Pressable>
    ) : null}
    {sortedWindows.filter(w => showBlocked || w.status !== 'avoid').map(w => <View key={w.from} style={[styles.window, { borderColor: colors.border }]}>
      <View style={styles.windowHeader}>
        <AppText bold color={tint[w.status]} style={styles.flex}>{times(w)} · {verdict(w.status)}</AppText>
        {w.status !== 'avoid' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${tc('common.addToCalendar')} · ${times(w)}`}
            hitSlop={8}
            onPress={() =>
              setCalEvent({
                event: {
                  title: `${tr(l.wedding)} — ${verdict(w.status)}`,
                  description: `${tr(NAKSHATRAS[w.star])} · ${tr(PAKSHA[pakshaOf(w.tithi)])} ${tr(tithiName(w.tithi))} · ${tr(l.lagna)} ${tr(RASHIS[w.lagna])}`,
                  location: tr(place.name),
                  timezone: place.timeZone ?? 'UTC',
                  startMs: w.from,
                  endMs: w.until,
                },
                dateSummary: title,
                timeSummary: times(w),
              })
            }
            style={({ pressed }) => [styles.shareButton, { backgroundColor: colors.primaryBg }, pressed && { opacity: 0.65 }]}
          >
            <MaterialCommunityIcons name="calendar-plus" size={18} color={colors.primary} />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${tr(l.shareTime)} · ${times(w)}`}
          hitSlop={8}
          onPress={() => shareWindow(w, verdict(w.status))}
          style={({ pressed }) => [styles.shareButton, { backgroundColor: colors.primaryBg }, pressed && { opacity: 0.65 }]}
        >
          <MaterialCommunityIcons name="share-variant-outline" size={18} color={colors.primary} />
        </Pressable>
      </View>
      <AppText size={13}>{tr(NAKSHATRAS[w.star])} · {tr(PAKSHA[pakshaOf(w.tithi)])} {tr(tithiName(w.tithi))} · {tr(l.lagna)} {tr(RASHIS[w.lagna])}</AppText>
      {w.avoid.length > 0 && <AppText size={13} color={colors.bad}>{explain(w.avoid)}</AppText>}
      {w.caution.length > 0 && <AppText size={13} color={colors.ok}>{explain(w.caution)}</AppText>}
      {!publicDate && <AppText size={12} color={colors.muted}>{tr(l.checks)}</AppText>}
      {publicDate && w.status !== 'avoid' && <EligibleStars window={w} />}
      {(['bride', 'groom'] as const).map(who => {
        const person = w[who];
        if (!person) return null;
        return <AppText key={who} size={13} color={person.avoid.length ? colors.bad : person.caution.length ? colors.ok : colors.good}>
          {t(who)} · {t('tara')} {person.tara} · {t('chandra')} {person.chandra} · {explain([...person.avoid, ...person.caution]) || '✓'}
        </AppText>;
      })}
      {w.status !== 'good' && <WindowReasons window={w} />}
    </View>)}
    <CalendarEventSheet
      visible={calEvent !== null}
      event={calEvent?.event ?? null}
      dateSummary={calEvent?.dateSummary ?? ''}
      timeSummary={calEvent?.timeSummary ?? ''}
      onClose={() => setCalEvent(null)}
    />
  </ExpandableSection>;
}

function WindowReasons({ window }: { window: WeddingWindow }) {
  const { lang, tr } = useLang();
  const { colors, touchMin } = useTheme();
  const [open, setOpen] = useState(false);
  const keys = new Set([window, window.bride, window.groom].flatMap(
    check => check ? [...check.avoid, ...check.caution] : [],
  ));
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
        onPress={() => setOpen(value => !value)} style={{ minHeight: touchMin, justifyContent: 'center' }}>
        <AppText bold size={13} color={colors.primaryDark}>
          {open ? '− ' : '+ '}{lang === 'ta' ? 'இந்த நேரத்திற்கான காரணங்கள்' : 'Why was this time flagged?'}
        </AppText>
      </Pressable>
      {open && [...keys].map(key => <AppText key={key} size={13}>• {tr(reasonDetails[key])}</AppText>)}
    </View>
  );
}

function EligibleStars({ window }: { window: WeddingWindow }) {
  const { tr } = useLang();
  const [open, setOpen] = useState(false);
  return <ExpandableSection title={tr(l.eligible)} open={open} onToggle={() => setOpen(value => !value)}>
    {open && NAKSHATRAS.map((star, nakshatra) => {
      const entries = rashisForNakshatra(nakshatra).flatMap(rashi => {
        const check = personalChecks({ nakshatra, rashi }, window.star, window.moon, window.lagna);
        if (check.avoid.length) return [];
        return [tr(RASHIS[rashi]) + (check.caution.length ? ' (' + tr(l.caution) + ')' : '')];
      });
      return entries.length > 0 && <AppText key={nakshatra} size={13}>{tr(star)} · {entries.join(' / ')}</AppText>;
    })}
  </ExpandableSection>;
}

type Query = { place: Place; start: CivilDate; count: number; couple: Couple | null };
function Search({ query, hint, initialDay, onShare, onJumpDate }: {
  query: Query | null;
  hint?: string;
  initialDay?: WeddingDay | null;
  onShare: (message: string) => void;
  onJumpDate?: (day: WeddingDay) => void;
}) {
  const { tr } = useLang();
  const { colors } = useTheme();
  const [request, setRequest] = useState<Query | null>(null);
  const [days, setDays] = useState<WeddingDay[]>(() => (initialDay ? [initialDay] : []));
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<'good' | 'caution' | 'all'>(() => (initialDay ? 'all' : 'good'));
  const [limit, setLimit] = useState(10);
  const [findingNext, setFindingNext] = useState(false);
  const [nextNotFound, setNextNotFound] = useState(false);
  const [nextError, setNextError] = useState(false);
  const [earliestCaution, setEarliestCaution] = useState<WeddingDay | null>(null);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelledRef = useRef(false);

  const cancelFindNext = () => {
    cancelledRef.current = true;
    if (nextTimerRef.current !== null) {
      clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    setFindingNext(false);
  };

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (nextTimerRef.current !== null) {
        clearTimeout(nextTimerRef.current);
        nextTimerRef.current = null;
      }
    };
  }, []);

  const openCandidate = (candidate: WeddingDay) => {
    setFindingNext(false);
    setNextNotFound(false);
    setNextError(false);
    setEarliestCaution(null);
    setDays([candidate]);
    setFilter('all');
    onJumpDate?.(candidate);
  };

  const findNextDate = (fromDate: CivilDate) => {
    if (!query || findingNext) return;
    cancelledRef.current = false;
    setFindingNext(true);
    setNextNotFound(false);
    setNextError(false);
    setEarliestCaution(null);
    const startSearch = addDays(fromDate, 1);
    const maxDays = 90;
    let peaks: number[];
    let offset = 0;
    let firstCaution: WeddingDay | null = null;
    const step = () => {
      if (cancelledRef.current) return;
      try {
        peaks ??= eclipsePeaks(localInstant(startSearch, 0, query.place), localInstant(addDays(startSearch, maxDays), 0, query.place));
        const deadline = Date.now() + 12;
        while (offset < maxDays && Date.now() < deadline) {
          if (cancelledRef.current) return;
          const candidate = weddingDay(addDays(startSearch, offset), query.place, query.couple, peaks);
          offset += 1;
          if (candidate.best?.status === 'good') {
            nextTimerRef.current = null;
            openCandidate(candidate);
            return;
          }
          if (!firstCaution && candidate.best?.status === 'caution') {
            firstCaution = candidate;
          }
        }
        if (offset < maxDays) {
          nextTimerRef.current = setTimeout(step, 1);
        } else {
          nextTimerRef.current = null;
          setFindingNext(false);
          setEarliestCaution(firstCaution);
          setNextNotFound(true);
        }
      } catch {
        nextTimerRef.current = null;
        if (!cancelledRef.current) {
          setFindingNext(false);
          setEarliestCaution(null);
          setNextError(true);
        }
      }
    };
    nextTimerRef.current = setTimeout(step, 1);
  };
  useEffect(() => {
    if (!request) return;
    const { count, place, start, couple } = request;
    const results: WeddingDay[] = [];
    let peaks: number[];
    let timer: ReturnType<typeof setTimeout>;
    const run = () => {
      try {
        peaks ??= eclipsePeaks(localInstant(start, 0, place), localInstant(addDays(start, count), 0, place));
        const deadline = Date.now() + 12;
        do {
          results.push(weddingDay(addDays(start, results.length), place, couple, peaks));
        } while (results.length < count && Date.now() < deadline);
        setProgress(results.length);
        if (results.length < count) timer = setTimeout(run, 1);
        else {
          setDays(results);
          setFilter(count === 1 ? 'all' : results.some(d => d.best?.status === 'good') ? 'good' :
            results.some(d => d.best?.status === 'caution') ? 'caution' : 'all');
          setRequest(null);
        }
      } catch {
        setError(true);
        setRequest(null);
      }
    };
    timer = setTimeout(run, 1);
    return () => clearTimeout(timer);
  }, [request]);
  if (request) return <Button variant="outline" title={tr(l.cancel) + ' · ' + progress + '/' + request.count} onPress={() => setRequest(null)} />;
  if (!days.length || !query) return <>
    <Button disabled={!query} title={tr(l.searchButton)} accessibilityLabel={tr(l.search)} onPress={() => { setError(false); setProgress(0); setRequest(query); }} />
    {!query && hint && <AppText size={12} color={colors.muted} center>{hint}</AppText>}
    {error && <AppText color={colors.bad}>{tr(l.failed)}</AppText>}
  </>;
  const select = (kind: typeof filter) => days.filter(d => kind === 'all' || d.best?.status === kind);
  const list = days.length === 1 ? days : select(filter);
  return <>
    {query.couple && !hasClearMoonPosition(query.couple) &&
      <AppText size={13} color={colors.muted}>{tr(l.persistent)}</AppText>}
    {days.length > 1 && <Segmented value={filter} onChange={value => { setLimit(10); setFilter(value); }}
      options={(['good', 'caution', 'all'] as const).map(value => {
        const count = ' (' + select(value).length + ')';
        return {
          value,
          label: tr(l[value]) + count,
          accessibilityLabel: value === 'all' ? tr(l.allDates) + count : undefined,
        };
      })} />}
    {!list.length && <AppText>{tr(l.empty)}</AppText>}
    {list.slice(0, limit).map(day => (
      <DayResult
        key={display(day.date)}
        day={day}
        place={query.place}
        single={days.length === 1}
        publicDate={!query.couple}
        onShare={onShare}
        onFindNext={days.length === 1 ? () => findNextDate(day.date) : undefined}
        onCancelFindNext={cancelFindNext}
        findingNext={findingNext}
        nextNotFound={nextNotFound}
        nextError={nextError}
        earliestCaution={earliestCaution}
        onOpenCaution={earliestCaution ? () => openCandidate(earliestCaution) : undefined}
      />
    ))}
    {limit < list.length && <Button title={tr(l.more)} accessibilityLabel={tr(l.moreDates)} variant="outline" onPress={() => setLimit(limit + 10)} />}
  </>;
}

// Owned by Porutham so switching tabs preserves the in-memory draft.
export function useWeddingDraft(initial?: { weddingDate: CivilDate; venueId: string }) {
  const current = usePlace();
  const empty: Birth = { city: current.id, date: '', minutes: null };
  const [mode, updateMode] = useState<'basic' | 'detailed' | 'public'>(initial ? 'public' : 'basic');
  const [bride, setBride] = useState(empty);
  const [groom, setGroom] = useState(empty);
  const [city, setCity] = useState(initial?.venueId ?? current.id);
  const place = placeById(city);
  const today = toLocal(new Date(), place).date;
  const [period, setPeriod] = useState<'range' | 'day'>(initial ? 'day' : 'range');
  const [from, setFrom] = useState(display(initial?.weddingDate ?? today));
  const [to, setTo] = useState(display(addDays(today, 29)));
  const setMode = (next: typeof mode) => {
    if (next === 'public') setPeriod('day');
    updateMode(next);
  };
  const reset = () => {
    const venue = initial?.venueId ?? current.id;
    const first = initial?.weddingDate ?? toLocal(new Date(), placeById(venue)).date;
    setBride(empty);
    setGroom(empty);
    setCity(venue);
    setMode(initial ? 'public' : 'basic');
    setPeriod(initial ? 'day' : 'range');
    setFrom(display(first));
    setTo(display(addDays(first, 29)));
  };
  return { mode, setMode, bride, setBride, groom, setGroom, place, setCity,
    period, setPeriod, from, setFrom, to, setTo, reset };
}

export default function WeddingPlanner({ manual, children, draft, onShare }: {
  manual: Couple; children: ReactNode; draft: ReturnType<typeof useWeddingDraft>; onShare: (message: string) => void;
}) {
  const { tr } = useLang();
  const { t } = useTranslation('porutham');
  const { colors } = useTheme();
  const { mode, setMode, bride, setBride, groom, setGroom, place, setCity,
    period, setPeriod, from, setFrom, to, setTo } = draft;
  const today = toLocal(new Date(), place).date;
  const start = parseDate(from);
  const single = mode === 'public' || period === 'day';
  const end = single ? start : parseDate(to);
  const count = start && end ? daysBetween(start, end) + 1 : 0;
  const valid = start && (single || daysBetween(today, start) >= 0) && count > 0 && count <= 366;
  const brideTime = mode === 'detailed' ? birthResolution(bride) : null;
  const groomTime = mode === 'detailed' ? birthResolution(groom) : null;
  const a = mode === 'basic' ? manual.bride : brideTime?.chart;
  const b = mode === 'basic' ? manual.groom : groomTime?.chart;
  const couple = mode !== 'public' && a && b && a.nakshatra >= 0 && b.nakshatra >= 0 && a.rashi >= 0 && b.rashi >= 0
    ? { bride: a, groom: b } : null;
  const query = valid && (mode === 'public' || couple) ? { start, count, place, couple } : null;
  const fromError = from.length === 10 && !start ? tr(l.invalidDate) : undefined;
  const toError = !single && to.length === 10 && !parseDate(to) ? tr(l.invalidDate) : undefined;
  const rangeError = !single && start && end
    ? daysBetween(today, start) < 0 ? tr(l.invalidRange)
      : daysBetween(start, end) < 0 ? tr(l.endBeforeStart)
        : count > 366 ? tr(l.rangeTooLong)
          : undefined
    : undefined;
  const birthIncomplete = mode === 'detailed' && (
    bride.date.length < 10 || groom.date.length < 10 || bride.minutes === null || groom.minutes === null
    || (bride.date.length === 10 && !parseDate(bride.date))
    || (groom.date.length === 10 && !parseDate(groom.date))
  );
  const hint = query ? undefined
    : from.length < 10 || (!single && to.length < 10) ? tr(l.missingDate)
      : fromError || toError || rangeError ? undefined
        : mode === 'basic' && !couple ? tr(l.missingProfile)
          : birthIncomplete ? tr(l.missingBirth)
            : undefined;
  const searchKeyFor = (nextFrom: string) => JSON.stringify([mode, manual, bride, groom, place.id, period, nextFrom, to]);
  const searchKey = searchKeyFor(from);
  const [jumpedResult, setJumpedResult] = useState<{ key: string; day: WeddingDay } | null>(null);
  const matchingJumpedDay = jumpedResult?.key === searchKey ? jumpedResult.day : null;
  const preset = (key: 'current' | 'next' | 'six') => {
    const monthStart = (n: number) => addDays({ y: today.y, m: today.m + n, d: 1 }, 0);
    setFrom(display(key === 'next' ? monthStart(1) : today));
    const sixth = monthStart(6);
    setTo(display(key === 'six' ? addDays(sixth, Math.min(today.d, daysInMonth(sixth.y, sixth.m)) - 2)
      : addDays(monthStart(key === 'current' ? 1 : 2), -1)));
  };
  return <>
    <View style={styles.windowHeader}>
      <AppText bold size={14} style={styles.flex} color={colors.primaryDark}>{tr(l.intro)}</AppText>
      <InfoNote topic="wedding" />
    </View>
    <Segmented value={mode} onChange={setMode} options={(['basic', 'detailed', 'public'] as const).map(value => ({ value, label: tr(l[value]) }))} />
    <AppText size={13} color={colors.muted}>{tr(({ basic: l.basicHint, detailed: l.detailedHint, public: l.publicHint })[mode])}</AppText>
    {mode === 'basic' ? children : mode === 'detailed' && <>
      <BirthFields title={t('bride')} input={bride} change={setBride} resolution={brideTime} />
      <BirthFields title={t('groom')} input={groom} change={setGroom} resolution={groomTime} />
    </>}
    <Card style={styles.stack}>
      <PlacePicker prefixText={tr(l.venue) + ' · '} selection={{ place, onChange: setCity }} />
      {mode !== 'public' && <Segmented value={period} onChange={next => {
        const through = parseDate(to);
        if (next === 'range' && start && (!through || daysBetween(start, through) < 0)) {
          setTo(display(addDays(start, 29)));
        }
        setPeriod(next);
      }} options={(['range', 'day'] as const).map(value => ({ value, label: tr(l[value]) }))} />}
      {!single && <View style={styles.presets}>
        {(['current', 'next', 'six'] as const).map(key => <Pressable key={key} accessibilityRole="button" style={styles.toggle} onPress={() => preset(key)}>
          <AppText bold size={13} color={colors.primary}>{tr(l[key])}</AppText>
        </Pressable>)}
      </View>}
      <View style={styles.row}>
        <Field label={tr(single ? l.date : l.start)} value={from} error={fromError} change={setFrom} />
        {!single && <Field label={tr(l.end)} value={to} error={toError} change={setTo} />}
      </View>
      {rangeError && <AppText size={13} color={colors.bad}>{rangeError}</AppText>}
      <AppText size={12} color={colors.muted}>{tr(l.note)}</AppText>
    </Card>
    <Search
      key={searchKey}
      query={query}
      hint={hint}
      initialDay={matchingJumpedDay}
      onShare={onShare}
      onJumpDate={(nextDay) => {
        const nextFrom = display(nextDay.date);
        setJumpedResult({ key: searchKeyFor(nextFrom), day: nextDay });
        setFrom(nextFrom);
      }}
    />
    <ExpandableSection title={tr(l.rules)} defaultOpen={false}><View style={styles.stack}>
      <AppText size={13}>{tr(l.ruleText)}</AppText>
      <AppText size={13}>{tr(l.cautionRules)}</AppText>
      <AppText size={13}>{tr(l.detailedRules)}</AppText>
    </View></ExpandableSection>
  </>;
}

const styles = StyleSheet.create({
  stack: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  presets: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  toggle: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  flex: { flex: 1, gap: 4 },
  input: { borderRadius: 10, borderWidth: 1, minHeight: 46, paddingHorizontal: 8, fontSize: 15 },
  inputError: {},
  timeButton: { justifyContent: 'center' },
  window: { borderTopWidth: 1, paddingVertical: spacing.sm, gap: 4 },
  verdictBanner: { gap: spacing.xs + 2, borderWidth: 1, marginBottom: spacing.xs },
  windowHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  shareButton: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
