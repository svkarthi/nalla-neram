import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GREGORIAN_MONTHS, NAKSHATRAS, RASHIS, WEEKDAYS } from '@core/astro/names';
import { addDays, formatClock, sameDate, toLocal, type CivilDate } from '@core/astro/time';
import { NavigationContext } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import FamilySwitcher from '@core/components/FamilySwitcher';
import InfoNote, { GuideSheet } from '@core/components/InfoNote';
import PlacePicker from '@core/components/PlacePicker';
import SaveForSheet from '@core/components/SaveForSheet';
import ShareTextSheet from '@core/components/ShareTextSheet';
import type { ReadingProfile, RootStackParamList } from '@core/navigation/types';
import { AppText, Card, Chip, IconBadge, PillButton, Stepper, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useNow } from '@core/hooks/useNow';
import { usePlace } from '@core/hooks/usePlace';
import { useAppSelector } from '@core/store/hooks';
import { useTheme } from '@core/themeContext';
import { spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';
import { useContext, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { nextGoodDay } from '../../nalla-naal/logic';
import { rasiPalanForDay, type PalanTone, type RasiPalanEntry } from '../logic';

export default function RasiPalanScreen({ route }: { route?: { params?: RootStackParamList['RasiPalan'] } } = {}) {
  const reading = route?.params?.reading;
  return <RasiReading key={JSON.stringify(reading)} reading={reading} />;
}

function RasiReading({ reading }: { reading?: ReadingProfile }) {
  const { t } = useTranslation('rasiPalan');
  const { t: tc } = useTranslation();
  const { tr } = useLang();
  const { colors, touchMin } = useTheme();
  const place = usePlace();
  const now = useNow(60_000);
  const bottomInset = useBottomInset();
  const navigation = useContext(NavigationContext) as NativeStackNavigationProp<RootStackParamList> | undefined;
  const profile = useAppSelector((s) => s.profile);
  const { birthRashi, birthNakshatra } = reading ?? profile;
  const [explain, setExplain] = useState(false);
  const members = useAppSelector((s) => s.profile.members) ?? [];
  const activeMemberId = useAppSelector((s) => s.profile.activeMemberId) ?? null;
  const activeMember = !reading && activeMemberId ? members.find((m) => m.id === activeMemberId) : undefined;

  const today = useMemo(() => toLocal(now, place).date, [now, place]);
  const [picked, setPicked] = useState<CivilDate | null>(null);
  const [expandedRashi, setExpandedRashi] = useState<number | null>(birthRashi);
  const [saveTargetRashi, setSaveTargetRashi] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [shareText, setShareText] = useState<string | null>(null);

  const date = picked ?? today;
  const isToday = sameDate(date, today);

  const palan = useMemo(() => rasiPalanForDay(date, place), [date, place]);

  const ending = toLocal(palan.chandrashtamaEnd, place).date;
  const endLabel = t(palan.chandrashtamaEnd <= now ? 'ended' : 'endTime', {
    date: `${ending.d} ${tr(GREGORIAN_MONTHS[ending.m - 1])}`,
    time: formatClock(palan.chandrashtamaEnd, place),
  });
  const nextDay = useMemo(() => {
    if (expandedRashi === null || palan.entries[expandedRashi]?.tone !== 'caution') return;
    const person = { birthRashi: expandedRashi, birthNakshatra: expandedRashi === birthRashi ? birthNakshatra : null };
    const match = nextGoodDay(date, place, person);
    return match && { date: match, reading: person };
  }, [expandedRashi, palan, date, place, birthRashi, birthNakshatra]);

  const TONE_COLOR: Record<PalanTone, string> = {
    excellent: colors.good,
    good: '#0F766E',
    fair: colors.ok,
    caution: colors.bad,
  };

  const orderedEntries = useMemo(() => {
    if (birthRashi === null) return palan.entries;
    const mine = palan.entries.find((e) => e.rashi === birthRashi);
    const rest = palan.entries.filter((e) => e.rashi !== birthRashi);
    return mine ? [mine, ...rest] : palan.entries;
  }, [palan.entries, birthRashi]);

  const shortDate = `${date.d} ${tr(GREGORIAN_MONTHS[date.m - 1])} ${date.y}`;
  const heading = `${tr(WEEKDAYS[palan.weekday])}, ${shortDate}`;

  const shareEntry = (entry: RasiPalanEntry) => {
    const lines = [
      `✨ ${t('title')} — ${tr(RASHIS[entry.rashi])} (${heading} · ${tr(place.name)})`,
      `${t(isToday ? 'moonTransitToday' : 'moonTransit', { date: shortDate, rashi: tr(RASHIS[palan.moonRashi]), star: tr(NAKSHATRAS[palan.nakshatra]) })}`,
      `${t(`tone.${entry.tone}`)} · ${tr(entry.headline)}`,
      '',
      tr(entry.summary),
      ...(entry.isChandrashtama ? [endLabel] : []),
      `💡 ${tr(entry.advice)}`,
      `🎨 ${t('luckyColor')}: ${tr(entry.luckyColor)} · 🔢 ${t('luckyNumber')}: ${entry.luckyNumber} · 🧭 ${t('luckyDirection')}: ${tr(entry.luckyDirection)}`,
    ];
    const message = lines.join('\n');
    void Share.share({ message }).catch(() => {
      if (Platform.OS === 'web') setShareText(message);
    });
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <View style={[styles.topRow, { justifyContent: 'space-between', alignItems: 'center' }]}>
        <PlacePicker />
        <InfoNote topic="rasi" />
      </View>

      {!reading && <FamilySwitcher
        onSelectMember={(m) => {
          if (m.birthRashi !== null) setExpandedRashi(m.birthRashi);
        }}
        onManage={() => navigation?.navigate('Profile')}
      />}

      {activeMember ? (
        <AppText size={12} bold color={colors.primaryDark}>
          {t('readingFor', { name: activeMember.name })}
        </AppText>
      ) : null}

      {savedNotice ? (
        <Card style={[styles.notice, { backgroundColor: colors.goodBg, borderColor: colors.good }]}>
          <AppText size={12} bold color={colors.good}>
            {savedNotice}
          </AppText>
        </Card>
      ) : null}

      <Stepper
        label={heading}
        onPrev={() => setPicked(addDays(date, -1))}
        onNext={() => setPicked(addDays(date, 1))}
        onReset={isToday ? undefined : () => setPicked(null)}
        resetLabel={tc('datetime.today')}
        resetAccessibilityLabel={t('goToday')}
      />

      <Card variant="hero" style={styles.heroCard}>
        <AppText bold size={17} color={colors.heroText} center>
          {isToday ? t('subtitleToday') : t('subtitleDate', { date: shortDate })}
        </AppText>
        <View style={styles.heroPills}>
          <View style={styles.heroPill}>
            <MaterialCommunityIcons name="moon-waning-crescent" size={14} color={colors.heroAccent} />
            <AppText size={12} bold color={colors.heroText} style={{ flexShrink: 1 }}>
              {isToday
                ? t('moonTransitToday', { rashi: tr(RASHIS[palan.moonRashi]), star: tr(NAKSHATRAS[palan.nakshatra]) })
                : t('moonTransit', { date: shortDate, rashi: tr(RASHIS[palan.moonRashi]), star: tr(NAKSHATRAS[palan.nakshatra]) })}
            </AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('explainTransit', {
            sign: tr(RASHIS[palan.chandrashtamaFor]), end: endLabel,
          })} onPress={() => setExplain(true)}
            style={[styles.heroPill, { backgroundColor: colors.heroAlertBg, minHeight: touchMin }]}>
            <MaterialCommunityIcons name="information-outline" size={18} color="#FFD8D8" />
            <View style={{ flexShrink: 1 }}>
              <AppText size={12} bold color="#FFD8D8">
                {t('atSunrise', { sign: tr(RASHIS[palan.chandrashtamaFor]) })}
              </AppText>
              <AppText size={12} color={colors.heroText}>{endLabel}</AppText>
            </View>
          </Pressable>
          {explain && <GuideSheet topic="chandrashtama" onClose={() => setExplain(false)} />}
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
              isMine && { borderColor: colors.primary, borderWidth: 1.5 },
              entry.isChandrashtama && !isMine && { borderColor: colors.bad + '55' },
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
                  <View style={[styles.titleRow, { flexWrap: 'wrap' }]}>
                    <AppText bold size={16} color={colors.primaryDark}>
                      {tr(RASHIS[entry.rashi])}
                    </AppText>
                    {isMine ? (
                      <View style={[styles.mineBadge, { backgroundColor: colors.primary }]}>
                        <MaterialCommunityIcons name="star" size={10} color="#fff" />
                        <AppText size={10} bold color="#fff">
                          {reading ? t('calculated') : activeMember ? activeMember.name : t('yourRashi')}
                        </AppText>
                      </View>
                    ) : null}
                    <Chip label={t(`tone.${entry.tone}`)} color={toneColor} style={styles.noMargin} />
                  </View>
                  <AppText size={12} bold color={toneColor}>
                    {tr(entry.headline)}
                  </AppText>
                </View>
                <MaterialCommunityIcons
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.muted}
                />
              </View>
            </Pressable>

            {isOpen ? (
              <Animated.View entering={FadeInDown.duration(200)} style={styles.expandedBody}>
                <AppText size={14} color={colors.text}>
                  {tr(entry.summary)}
                </AppText>

                <View style={[styles.adviceBox, { backgroundColor: colors.surface }]}>
                  <MaterialCommunityIcons name="lightbulb-outline" size={15} color={colors.primary} />
                  <AppText size={12} color={colors.primaryDark} style={styles.flex}>
                    {tr(entry.advice)}
                  </AppText>
                </View>

                {entry.isChandrashtama && navigation ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      hapticTap();
                      navigation.navigate('Padhigam', {
                        screen: 'PadhigamReader',
                        params: { padhigamId: 'kolaru-padhigam' },
                      });
                    }}
                    style={({ pressed }) => [
                      styles.adviceBox,
                      { minHeight: touchMin, alignItems: 'center' },
                      { backgroundColor: colors.primaryBg, borderColor: colors.primary + '44', borderWidth: 1 },
                      pressed && { opacity: 0.78 },
                    ]}
                  >
                    <MaterialCommunityIcons name="book-open-page-variant-outline" size={15} color={colors.primary} />
                    <View style={styles.flex}>
                      <AppText size={12} color={colors.text}>{t('traditionalPrayer')}</AppText>
                      <AppText size={13} bold color={colors.primaryDark}>{t('readKolaru')}</AppText>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={16} color={colors.primary} />
                  </Pressable>
                ) : null}

                {nextDay && navigation && (
                  <PillButton icon="calendar-star" label={t('nextGood', {
                    date: `${nextDay.date.d} ${tr(GREGORIAN_MONTHS[nextDay.date.m - 1])}`,
                  })} onPress={() => navigation.navigate('NallaNaal', { ...nextDay, initialFilter: 'good' })} />
                )}

                <View style={styles.luckyRow}>
                  <View style={[styles.luckyPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <AppText size={11} color={colors.muted}>
                      {t('luckyColor')}:{' '}
                      <AppText size={11} bold color={colors.primaryDark}>
                        {tr(entry.luckyColor)}
                      </AppText>
                    </AppText>
                  </View>
                  <View style={[styles.luckyPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <AppText size={11} color={colors.muted}>
                      {t('luckyNumber')}:{' '}
                      <AppText size={11} bold color={colors.primaryDark}>
                        {entry.luckyNumber}
                      </AppText>
                    </AppText>
                  </View>
                  <View style={[styles.luckyPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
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

            {isOpen ? (
              <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => {
                    hapticTap();
                    setSaveTargetRashi(entry.rashi);
                  }}
                  style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.7 }]}
                >
                  <MaterialCommunityIcons name="account-arrow-right-outline" size={15} color={colors.primary} />
                  <AppText size={12} bold color={colors.primary}>
                    {t('setMine')}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => {
                    hapticTap();
                    shareEntry(entry);
                  }}
                  style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.7 }]}
                >
                  <MaterialCommunityIcons name="share-variant-outline" size={15} color={colors.primary} />
                  <AppText size={12} bold color={colors.primary}>
                    {tc('common.share')}
                  </AppText>
                </Pressable>
              </View>
            ) : null}
          </Card>
        );
      })}

      <AppText size={12} color={colors.muted}>
        {isToday ? t('disclaimerToday') : t('disclaimer', { date: shortDate })}
      </AppText>

      <SaveForSheet
        visible={saveTargetRashi !== null}
        newRashi={saveTargetRashi}
        onClose={() => setSaveTargetRashi(null)}
        onSaved={(name) => setSavedNotice(tc('profile.savedFor', { name }))}
      />

      {shareText !== null ? (
        <ShareTextSheet
          title={t('title')}
          hint={tc('common.share')}
          text={shareText}
          onClose={() => setShareText(null)}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm + 2 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  notice: { paddingVertical: 8, paddingHorizontal: 12 },
  heroCard: { gap: spacing.sm, alignItems: 'center' },
  heroPills: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  heroPill: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rashiCard: { paddingVertical: 10, paddingHorizontal: 12, gap: 6 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  mineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  noMargin: { marginRight: 0, marginBottom: 0 },
  expandedBody: { gap: 8, marginTop: 10 },
  adviceBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    padding: 8,
    borderRadius: 10,
  },
  luckyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  luckyPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 36 },
  flex: { flex: 1 },
});
