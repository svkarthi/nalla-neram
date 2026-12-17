import { holidaysOn } from '@core/astro/holidays';
import { NAKSHATRAS, SPECIAL_DAYS, TAMIL_MONTHS, TAMIL_YEARS, tithiName } from '@core/astro/names';
import { formatClock } from '@core/astro/time';
import BottomSheet from '@core/components/BottomSheet';
import { AppText, Button } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { colors, spacing } from '@core/theme';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { NallaNeramDay } from '../logic';

type Props = {
  day: NallaNeramDay;
  heading: string;
  onClose: () => void;
  onText: () => void;
};

export default function CalendarShare({ day, heading, onClose, onText }: Props) {
  const { t } = useTranslation('nallaNeram');
  const { tr } = useLang();
  const card = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { tamil, place, date, nakshatra, tithi } = day.panchang;
  const clock = (ms: number) => formatClock(new Date(ms), place);
  const range = (w: { start: number; end: number }) => `${clock(w.start)} – ${clock(w.end)}`;
  const { morning, evening } = day.calendarNallaNeram;
  const events = new Set([
    ...holidaysOn(date, day.specials.map(s => s.id)).map(h => tr(h.name)),
    ...day.specials.map(s => tr(SPECIAL_DAYS[s.id])),
  ]);
  const web = Platform.OS === 'web';

  const [png, setPng] = useState<string>();
  useEffect(() => {
    if (!web) return;
    let active = true;
    const prepare = async () => {
      await document.fonts.ready;
      const { captureRef } = await import('react-native-view-shot');
      if (!active) return;
      const image = await captureRef(card, { format: 'png', result: 'data-uri' });
      if (active) setPng(image);
    };
    void prepare().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [web, day, heading]);

  const exportCard = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const sharing = await import('expo-sharing');
      if (!(await sharing.isAvailableAsync())) throw new Error('Sharing unavailable');
      const { captureRef, releaseCapture } = await import('react-native-view-shot');
      const uri = await captureRef(card, { format: 'png', result: 'tmpfile' });
      try {
        await sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: heading });
      } finally {
        releaseCapture(uri);
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet visible title={t('common.share')} onClose={onClose} maxHeight="94%">
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={styles.preview}>
        <View ref={card} collapsable={false} style={styles.card}>
          <View style={styles.header}>
            <AppText center size={14} bold color={colors.heroAccent}>{tr(place.name)}</AppText>
            <AppText center bold size={19} color={colors.heroText}>{heading}</AppText>
            <AppText center size={15} color={colors.heroText}>
              {tr(TAMIL_YEARS[tamil.yearIndex])} · {tr(TAMIL_MONTHS[tamil.month])} {tamil.day}
            </AppText>
          </View>
          <View style={styles.body}>
            <AppText center size={14} color={colors.primaryDark}>
              {tr(NAKSHATRAS[nakshatra[0].index])} · {tr(tithiName(tithi[0].index))}
            </AppText>
            <View style={styles.times}>
              <AppText center bold size={14} color={colors.good}>{t('good.nallaNeram')}</AppText>
              {morning && <AppText center bold size={18}>{range(morning)}</AppText>}
              {evening && <AppText center bold size={18}>{range(evening)}</AppText>}
            </View>
            <AppText center size={14} bold color={colors.bad}>{t('avoid.rahu')}</AppText>
            <AppText center bold size={17}>{range(day.rahu)}</AppText>
            {events.size > 0 && (
              <AppText center size={14} bold color={colors.primaryDark}>
                {Array.from(events).join(' · ')}
              </AppText>
            )}
          </View>
          <AppText bold center size={12} color={colors.heroAccent} style={styles.footer}>
            நல்ல நேரம் · Nalla Neram
          </AppText>
        </View>
      </ScrollView>
      {failed && <AppText center color={colors.bad} size={13}>{t('failed')}</AppText>}
      {web ? (
        <a download={`Nalla-Neram-${date.y}-${date.m}-${date.d}.png`} href={png} aria-disabled={!png}
          style={{ background: colors.primary, opacity: png ? 1 : 0.5, textDecoration: 'none', borderRadius: 12, padding: 12 }}>
          <AppText center bold size={14} color="#fff">{t('download')}</AppText>
        </a>
      ) : (
        <Button disabled={busy} icon="image-outline" title={t('shareImage')} onPress={exportCard} />
      )}
      <Button disabled={busy} variant="outline" title={t('shareText')} onPress={onText} />
      <Button variant="outline" title={t('common.close')} onPress={onClose} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center' },
  card: { width: '100%', maxWidth: 420, padding: 5, backgroundColor: colors.heroBg },
  header: { gap: 4, padding: spacing.md, borderWidth: 1, borderColor: colors.heroAccent },
  body: { backgroundColor: colors.bg, padding: spacing.md, gap: 8 },
  times: { paddingVertical: 12, gap: 4, backgroundColor: colors.goodBg, borderRadius: 12 },
  footer: { paddingVertical: spacing.sm },
});
