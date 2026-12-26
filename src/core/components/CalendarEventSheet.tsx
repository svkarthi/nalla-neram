import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../themeContext';
import { spacing } from '../theme';
import { exportCalendarEvent, type CalendarEventInput, type CalendarExportOutcome } from '../utils/calendarEvent';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import BottomSheet from './BottomSheet';
import { AppText, Button } from './ui';

type Props = {
  visible: boolean;
  event: CalendarEventInput | null;
  timeSummary: string;
  dateSummary: string;
  onClose: () => void;
};

/**
 * N3: Preview modal before exporting a single festival, observance, wedding window, or Vastu pooja
 * as an offline `.ics` calendar file. Zero profile or birth details are included.
 */
export default function CalendarEventSheet({ visible, event, timeSummary, dateSummary, onClose }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<CalendarExportOutcome | null>(null);

  if (!event) return null;

  const handleExport = async () => {
    setBusy(true);
    setStatus(null);
    const outcome = await exportCalendarEvent(event);
    setBusy(false);
    setStatus(outcome);
    if (outcome === 'saved' || outcome === 'downloaded') hapticSuccess();
  };

  return (
    <BottomSheet
        scrollable
      visible={visible}
      title={t('common.preview')}
      titleAccessibilityLabel={t('common.calendarTitle')}
      onClose={() => {
        setStatus(null);
        onClose();
      }}
      maxHeight="70%"
    >
      <View style={[styles.preview, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText bold size={16} color={colors.primaryDark}>
          {event.title}
        </AppText>
        <AppText size={13} color={colors.text}>
          {dateSummary} · {timeSummary}
        </AppText>
        <AppText size={12} color={colors.muted}>
          {t('common.calendarCity')}: {event.location} · {t('common.calendarTimezone')}: {event.timezone}
        </AppText>
        {event.description ? (
          <AppText size={12} color={colors.muted}>
            {event.description}
          </AppText>
        ) : null}
      </View>

      <AppText size={11} color={colors.muted}>
        {t('common.calendarShareNote')}
      </AppText>

      {status === 'saved' ? (
        <AppText bold size={12} color={colors.good}>
          {t('common.calendarSaved')}
        </AppText>
      ) : status === 'downloaded' ? (
        <AppText bold size={12} color={colors.good}>
          {t('common.calendarDownloaded')}
        </AppText>
      ) : status === 'opened' ? (
        <AppText bold size={12} color={colors.ok}>
          {t('common.calendarOpened')}
        </AppText>
      ) : status === 'shared' ? (
        <AppText bold size={12} color={colors.ok}>
          {t('common.calendarShared')}
        </AppText>
      ) : status === 'cancelled' ? (
        <AppText size={12} color={colors.muted}>
          {t('common.calendarCancelled')}
        </AppText>
      ) : status === 'error' ? (
        <AppText bold size={12} color={colors.bad} accessibilityLiveRegion="polite">
          {t('common.calendarError')}
        </AppText>
      ) : null}

      <View style={styles.actions}>
        <View style={styles.flex}>
          <Button
            title={t('common.close')}
            variant="outline"
            onPress={() => {
              hapticTap();
              setStatus(null);
              onClose();
            }}
          />
        </View>
        <View style={styles.flex}>
          <Button
            title={Platform.OS === 'web' ? t('common.download') : t('common.addToCalendar')}
            accessibilityLabel={Platform.OS === 'web' ? t('common.calendarExportIcs') : undefined}
            icon="calendar-plus"
            disabled={busy}
            onPress={() => void handleExport()}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  preview: {
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    gap: 6,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: { flex: 1 },
});
