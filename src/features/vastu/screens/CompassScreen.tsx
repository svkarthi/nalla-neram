import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { AppState, FlatList, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import CompassDial from '../components/CompassDial';
import BottomSheet from '@core/components/BottomSheet';
import ExpandableSection from '@core/components/ExpandableSection';
import { AppText, Button, Card, IconBadge, PillButton, SectionHeader, useBottomInset } from '@core/components/ui';
import { ROOMS } from '../data/rooms';
import { ZONE_BY_ID } from '../data/zones';
import { useHeading } from '../hooks/useHeading';
import { useContentDimensions } from '@core/hooks/useContentDimensions';
import { useLang } from '@core/hooks/useLang';
import { clearReadings, lockReading, setDeclination } from '../store/compassSlice';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { placeRoom, setRotation } from '../store/planSlice';
import { useTheme } from '@core/themeContext';
import { colors as defaultColors, spacing } from '@core/theme';
import { hapticImpact, hapticSuccess } from '@core/utils/haptics';
import { normalizeDegrees, zoneForHeading } from '../utils/heading';
import { speak } from '@core/utils/speech';

function cardinalOf(deg: number): 'N' | 'E' | 'S' | 'W' {
  const n = normalizeDegrees(deg);
  if (n >= 315 || n < 45) return 'N';
  if (n < 135) return 'E';
  if (n < 225) return 'S';
  return 'W';
}

export default function CompassScreen() {
  const { t } = useTranslation('vastu');
  const { lang, tr } = useLang();
  const { colors, fontScaleFactor } = useTheme();
  const navigation = useNavigation<{ navigate: (screen: string) => void }>();
  const dispatch = useAppDispatch();
  const focused = useIsFocused();
  const { width, height, fontScale } = useContentDimensions();
  const textScale = fontScaleFactor * Math.min(fontScale, 1.4);
  const shortAction = { flexGrow: 1, flexShrink: 1, flexBasis: Math.ceil((lang === 'ta' ? 168 : 142) * textScale) };
  const directionAction = { flexGrow: 1, flexShrink: 1, flexBasis: Math.ceil((lang === 'ta' ? 238 : 180) * textScale) };
  const bottomInset = useBottomInset();
  const voice = useAppSelector((s) => s.settings.voice);
  const { declination, history } = useAppSelector((s) => s.compass);
  const [retryKey, setRetryKey] = useState(0);
  const { heading, available, source, accuracy } = useHeading(focused, declination, retryKey);
  const [message, setMessage] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);

  const retry = () => setRetryKey((key) => key + 1);

  useEffect(() => {
    if (!focused || source === 'fused') return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setRetryKey((key) => key + 1);
    });
    return () => sub.remove();
  }, [focused, source]);

  const dial = Math.min(width - spacing.md * 2, 320, Math.max(170, height - 200));
  const zone = heading === null ? null : zoneForHeading(heading);
  const cardinal = heading === null ? null : cardinalOf(heading);
  const dialLabel = heading === null || zone === null
    ? t('compass.calibrating')
    : t('compass.dialLabel', { zone: tr(zone.name), deg: Math.round(heading) });

  const lock = (at: number) => {
    if (heading === null || zone === null) return;
    hapticImpact();
    const rounded = Math.round(heading);
    dispatch(lockReading({ id: String(at), heading: rounded, zone: zone.id, at }));
    setMessage(t('compass.locked', { zone: tr(zone.name), deg: rounded }));
    if (voice) speak(t('compass.speakFacing', { zone: tr(zone.name) }), lang);
  };

  const stepDeclination = (delta: number) =>
    dispatch(setDeclination(Math.round((declination + delta) * 10) / 10));

  const applyPlanHeading = () => {
    if (heading === null) return;
    hapticSuccess();
    const rotation = normalizeDegrees(-heading);
    dispatch(setRotation(rotation));
    setMessage(t('compass.planTopSet', { deg: Math.round(heading) }));
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      {available === false ? (
        <Card style={styles.stack}>
          <AppText color={colors.bad}>{t('compass.unavailable')}</AppText>
          <View style={styles.actionRow}>
            <Button title={t('tabs.guide')} icon="book-open-outline" variant="outline" onPress={() => navigation.navigate('Guide')} style={shortAction} />
            <Button title={t('tabs.plan')} icon="floor-plan" variant="outline" onPress={() => navigation.navigate('Plan')} style={shortAction} />
          </View>
          <Button title={t('compass.retryShort')} accessibilityLabel={t('compass.retry')} icon="refresh" variant="outline" onPress={retry} />
        </Card>
      ) : (
        <>
          <View style={styles.center}>
            <View accessible accessibilityRole="image" accessibilityLabel={dialLabel}>
              <CompassDial size={dial} heading={heading ?? 0} lang={lang} />
            </View>
            <AppText size={12} color={colors.muted} center>
              {t('compass.holdFlat')}
            </AppText>
            {accuracy !== null && accuracy <= 1 ? (
              <AppText size={13} color={colors.bad} accessibilityLiveRegion="polite" center>
                {t('compass.lowAccuracy')}
              </AppText>
            ) : null}
          </View>

          <Card style={styles.center}>
            <AppText size={13} color={colors.muted}>
              {t('compass.facing')}
            </AppText>
            <AppText bold size={24} color={colors.primaryDark} center>
              {zone ? tr(zone.name) : '—'}
            </AppText>
            <AppText size={18} color={colors.primary}>
              {heading === null ? '' : t('common.degrees', { value: Math.round(heading) })}
            </AppText>
          </Card>

          {source === 'magnetometer' ? (
            <Card variant="tinted" style={styles.stack}>
              <SectionHeader icon="crosshairs-gps" title={t('compass.fallbackTitle')} />
              <AppText size={13} color={colors.muted}>
                {t('compass.fallback')}
              </AppText>
              <AppText size={13} color={colors.muted}>
                {t('compass.calibrate')}
              </AppText>
              <View style={styles.actionRow}>
                <Button title={t('compass.retryShort')} accessibilityLabel={t('compass.retry')} icon="refresh" variant="outline" onPress={retry} style={shortAction} />
                <Button
                  title={t('settings.title')}
                  accessibilityLabel={t('compass.openSettings')}
                  icon="cog-outline"
                  variant="outline"
                  onPress={() => { void Linking.openSettings().catch(() => {}); }}
                  style={shortAction}
                />
              </View>
            </Card>
          ) : null}

          {cardinal ? (
            <Card variant="tinted" style={styles.declination}>
              <SectionHeader icon="home-outline" title={t('compass.facingGuide')} />
              <AppText size={13} color={colors.muted}>
                {t(`compass.facingSummary.${cardinal}`)}
              </AppText>
            </Card>
          ) : null}

          <View style={styles.actionRow}>
            <Button title={t('compass.lock')} icon="lock-outline" onPress={() => lock(Date.now())} disabled={heading === null} style={directionAction} />
            <Button
              title={t('compass.useAsPlanTop')}
              icon="compass-outline"
              onPress={applyPlanHeading}
              variant="outline"
              disabled={heading === null}
              style={directionAction}
            />
            <Button
              title={t('compass.assignRoom')}
              icon="map-marker-plus-outline"
              variant="outline"
              disabled={zone === null}
              onPress={() => setAssignOpen(true)}
              style={styles.fullAction}
            />
          </View>

          {message ? (
            <AppText size={14} color={colors.good} accessibilityLiveRegion="polite">
              {message}
            </AppText>
          ) : null}
        </>
      )}

      {source === 'magnetometer' ? (
        <ExpandableSection
          title={t('compass.advanced')}
          icon="tune-variant"
          color={colors.muted}
          bg={colors.surface}
          defaultOpen={false}
        >
          <Card style={styles.declination}>
            {declination !== 0 ? (
              <AppText size={12} color={colors.muted}>
                {t('compass.declinationApplied', { deg: declination })}
              </AppText>
            ) : null}
            <AppText bold>{t('compass.declination')}</AppText>
            <View style={styles.row}>
              <PillButton label="−0.5" onPress={() => stepDeclination(-0.5)} style={styles.flex} />
              <AppText bold size={20} center style={styles.declinationValue}>
                {declination}°
              </AppText>
              <PillButton label="+0.5" onPress={() => stepDeclination(0.5)} style={styles.flex} />
            </View>
            <AppText size={12} color={colors.muted}>
              {t('compass.declinationHint')}
            </AppText>
          </Card>
        </ExpandableSection>
      ) : null}

      {history.length > 0 ? (
        <ExpandableSection
          title={t('compass.historyShort')}
          accessibilityLabel={t('compass.history')}
          icon="history"
          color={colors.muted}
          bg={colors.surface}
          defaultOpen={false}
        >
          <View style={styles.historyList}>
            {history.map((h) => (
              <Card key={h.id} style={styles.historyItem}>
                <AppText bold style={styles.flex}>
                  {tr(ZONE_BY_ID[h.zone].name)}
                </AppText>
                <AppText color={colors.primary}>{t('common.degrees', { value: h.heading })}</AppText>
                <AppText size={12} color={colors.muted}>
                  {new Date(h.at).toLocaleTimeString(lang === 'ta' ? 'ta-IN' : 'en-IN')}
                </AppText>
              </Card>
            ))}
            <Button title={t('compass.clearHistory')} variant="outline" onPress={() => dispatch(clearReadings())} />
          </View>
        </ExpandableSection>
      ) : null}

      <BottomSheet
        visible={assignOpen && zone !== null}
        title={zone ? t('compass.assignTitle', { zone: tr(zone.name) }) : undefined}
        onClose={() => setAssignOpen(false)}
        maxHeight="70%"
      >
        {zone ? (
          <>
            <FlatList
              data={ROOMS}
              keyExtractor={(r) => r.id}
              style={styles.list}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${tr(item.name)} · ${tr(zone.name)}`}
                  onPress={() => {
                    hapticSuccess();
                    dispatch(placeRoom({ roomId: item.id, zone: zone.id }));
                    setMessage(t('compass.roomAssigned', { room: tr(item.name), zone: tr(zone.name) }));
                    setAssignOpen(false);
                  }}
                  style={({ pressed }) => [styles.option, pressed && { opacity: 0.7 }]}
                >
                  <IconBadge icon={item.icon} size={36} color={colors.primary} bg={colors.primaryBg} />
                  <AppText bold style={styles.flex}>
                    {tr(item.name)}
                  </AppText>
                </Pressable>
              )}
            />
            <Button title={t('common.cancel', { ns: 'translation' })} variant="outline" onPress={() => setAssignOpen(false)} />
          </>
        ) : null}
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: defaultColors.bg },
  center: { alignItems: 'center', gap: spacing.xs },
  stack: { gap: spacing.sm },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fullAction: { flexBasis: '100%' },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  declination: { gap: spacing.sm },
  declinationValue: { minWidth: 70 },
  historyList: { gap: spacing.sm },
  historyItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  list: { flexGrow: 0, flexShrink: 1 },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm },
});
