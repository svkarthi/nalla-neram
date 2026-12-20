import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GREGORIAN_MONTHS, NAKSHATRAS, RASHIS, WEEKDAYS } from '@core/astro/names';
import { addDays, sameDate, toLocal, type CivilDate } from '@core/astro/time';
import { NavigationContext } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import FamilySwitcher from '@core/components/FamilySwitcher';
import PlacePicker from '@core/components/PlacePicker';
import type { RootStackParamList } from '@core/navigation/types';
import { AppText, Card, Chip, IconBadge, Stepper, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useNow } from '@core/hooks/useNow';
import { usePlace } from '@core/hooks/usePlace';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { setBirthRashi } from '@core/store/profileSlice';
import { colors, spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';
import { useContext, useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { rasiPalanForDay, type PalanTone, type RasiPalanEntry } from '../logic';

const TONE_COLOR: Record<PalanTone, string> = {
  excellent: colors.good,
  good: '#0F766E',
  fair: colors.ok,
  caution: colors.bad,
};

export default function RasiPalanScreen() {
  const { t } = useTranslation('rasiPalan');
  const { tr } = useLang();
  const dispatch = useAppDispatch();
  const place = usePlace();
  const now = useNow(3_600_000);
  const bottomInset = useBottomInset();
  const navigation = useContext(NavigationContext) as NativeStackNavigationProp<RootStackParamList> | undefined;
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);

  const today = useMemo(() => toLocal(now, place).date, [now, place]);
  const [picked, setPicked] = useState<CivilDate | null>(null);
  const [expandedRashi, setExpandedRashi] = useState<number | null>(birthRashi);
  const date = picked ?? today;
  const isToday = sameDate(date, today);

  const palan = useMemo(() => rasiPalanForDay(date, place), [date, place]);

  const orderedEntries = useMemo(() => {
    if (birthRashi === null) return palan.entries;
    const mine = palan.entries.find((e) => e.rashi === birthRashi);
    const rest = palan.entries.filter((e) => e.rashi !== birthRashi);
    return mine ? [mine, ...rest] : palan.entries;
  }, [palan.entries, birthRashi]);

  const heading = `${tr(WEEKDAYS[palan.weekday])}, ${date.d} ${tr(GREGORIAN_MONTHS[date.m - 1])} ${date.y}`;

  const shareEntry = (entry: RasiPalanEntry) => {
    const lines = [
      `✨ ${t('title')} — ${tr(RASHIS[entry.rashi])} (${heading})`,
      `${t(`tone.${entry.tone}`)} · ${tr(entry.headline)}`,
      '',
      tr(entry.summary),
      `💡 ${tr(entry.advice)}`,
      `🎨 ${t('luckyColor')}: ${tr(entry.luckyColor)} · 🔢 ${t('luckyNumber')}: ${entry.luckyNumber} · 🧭 ${t('luckyDirection')}: ${tr(entry.luckyDirection)}`,
    ];
    // React Native Web rejects when the Web Share API is unavailable.
    void Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <View style={styles.topRow}>
        <PlacePicker />
      </View>

      <FamilySwitcher
        onSelectMember={(m) => {
          if (m.birthRashi !== null) setExpandedRashi(m.birthRashi);
        }}
        onManage={() => navigation?.navigate('Profile')}
      />

      <Stepper
        label={heading}
        onPrev={() => setPicked(addDays(date, -1))}
        onNext={() => setPicked(addDays(date, 1))}
        onReset={isToday ? undefined : () => setPicked(null)}
        resetLabel={t('goToday')}
      />

      <Card variant="hero" style={styles.heroCard}>
        <AppText bold size={17} color={colors.heroText} center>
          {t('subtitle')}
        </AppText>
        <View style={styles.heroPills}>
          <View style={styles.heroPill}>
            <MaterialCommunityIcons name="moon-waning-crescent" size={14} color={colors.heroAccent} />
            <AppText size={12} bold color={colors.heroText}>
              {t('moonTransit', {
                rashi: tr(RASHIS[palan.moonRashi]),
                star: tr(NAKSHATRAS[palan.nakshatra]),
              })}
            </AppText>
          </View>
          <View style={[styles.heroPill, styles.chandraPill]}>
            <MaterialCommunityIcons name="alert-circle-outline" size={14} color="#FFD8D8" />
            <AppText size={12} bold color="#FFD8D8">
              {t('chandrashtamaLine', { rashi: tr(RASHIS[palan.chandrashtamaFor]) })}
            </AppText>
          </View>
        </View>
      </Card>

      {orderedEntries.map((entry) => {
        const isMine = birthRashi === entry.rashi;
        const isOpen = expandedRashi === entry.rashi;
        const toneColor = TONE_COLOR[entry.tone];
        return (
          <Card
            key={entry.rashi}
            style={[
              styles.rashiCard,
              isMine && styles.mineCard,
              entry.isChandrashtama && !isMine && styles.cautionCard,
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => {
                hapticTap();
                setExpandedRashi(isOpen ? null : entry.rashi);
              }}
            >
              <View style={styles.cardHeader}>
                <IconBadge
                  icon={entry.icon}
                  color={toneColor}
                  bg={toneColor + '16'}
                  size={40}
                />
                <View style={styles.flex}>
                  <View style={styles.titleRow}>
                    <AppText bold size={16} color={colors.primaryDark}>
                      {tr(RASHIS[entry.rashi])}
                    </AppText>
                    {isMine ? (
                      <View style={styles.mineBadge}>
                        <MaterialCommunityIcons name="star" size={10} color="#fff" />
                        <AppText size={10} bold color="#fff">
                          {t('yourRashi')}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText size={12} bold color={toneColor} numberOfLines={1}>
                    {tr(entry.headline)}
                  </AppText>
                </View>
                <Chip label={t(`tone.${entry.tone}`)} color={toneColor} style={styles.noMargin} />
                <MaterialCommunityIcons
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.muted}
                />
              </View>

              {isOpen ? (
                <Animated.View entering={FadeInDown.duration(200)} style={styles.expandedBody}>
                  <AppText size={14} color={colors.text}>
                    {tr(entry.summary)}
                  </AppText>

                  <View style={styles.adviceBox}>
                    <MaterialCommunityIcons name="lightbulb-outline" size={15} color={colors.primary} />
                    <AppText size={12} color={colors.primaryDark} style={styles.flex}>
                      {tr(entry.advice)}
                    </AppText>
                  </View>

                  <View style={styles.luckyRow}>
                    <View style={styles.luckyPill}>
                      <AppText size={11} color={colors.muted}>
                        {t('luckyColor')}:{' '}
                        <AppText size={11} bold color={colors.primaryDark}>
                          {tr(entry.luckyColor)}
                        </AppText>
                      </AppText>
                    </View>
                    <View style={styles.luckyPill}>
                      <AppText size={11} color={colors.muted}>
                        {t('luckyNumber')}:{' '}
                        <AppText size={11} bold color={colors.primaryDark}>
                          {entry.luckyNumber}
                        </AppText>
                      </AppText>
                    </View>
                    <View style={styles.luckyPill}>
                      <AppText size={11} color={colors.muted}>
                        {t('luckyDirection')}:{' '}
                        <AppText size={11} bold color={colors.primaryDark}>
                          {tr(entry.luckyDirection)}
                        </AppText>
                      </AppText>
                    </View>
                  </View>
                </Animated.View>
              ) : null}
            </Pressable>

            {isOpen ? (
              <View style={styles.footerRow}>
                {!isMine ? (
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => {
                      hapticTap();
                      dispatch(setBirthRashi(entry.rashi));
                    }}
                    style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.7 }]}
                  >
                    <MaterialCommunityIcons name="star-outline" size={14} color={colors.primary} />
                    <AppText size={12} bold color={colors.primary}>
                      {t('setMine')}
                    </AppText>
                  </Pressable>
                ) : (
                  <View />
                )}
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => {
                    hapticTap();
                    shareEntry(entry);
                  }}
                  style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.7 }]}
                >
                  <MaterialCommunityIcons name="share-variant-outline" size={14} color={colors.primary} />
                  <AppText size={12} bold color={colors.primary}>
                    {t('common.share', { ns: 'translation' })}
                  </AppText>
                </Pressable>
              </View>
            ) : null}
          </Card>
        );
      })}

      <AppText size={12} color={colors.muted} style={styles.disclaimer}>
        {t('disclaimer')}
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm + 2, backgroundColor: colors.bg, flexGrow: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroCard: { gap: spacing.sm, alignItems: 'center' },
  heroPills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.heroSurface,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  chandraPill: { backgroundColor: colors.heroAlertBg },
  rashiCard: { gap: spacing.sm },
  mineCard: { borderColor: colors.primary, borderWidth: 2, backgroundColor: '#FFFDF8' },
  cautionCard: { borderColor: colors.bad + '55' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  expandedBody: { gap: spacing.sm, marginTop: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  mineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primary,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 999,
  },
  adviceBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  luckyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  luckyPill: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 2 },
  flex: { flex: 1 },
  noMargin: { marginRight: 0, marginBottom: 0 },
  disclaimer: { marginTop: 4, marginBottom: 8 },
});
