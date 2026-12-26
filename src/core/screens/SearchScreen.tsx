import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GREGORIAN_MONTHS, SPECIAL_DAYS } from '../astro/names';
import { toLocal } from '../astro/time';
import { AppText, Card, IconBadge, SectionHeader, useBottomInset } from '../components/ui';
import { GuideSheet } from '../components/InfoNote';
import { findTopics, type Topic } from '../data/guides';
import { TermRow } from './GlossaryScreen';
import { RULEBOOK_SECTIONS } from '../data/rulebook';
import { useLang } from '../hooks/useLang';
import { useNow } from '../hooks/useNow';
import { usePlace } from '../hooks/usePlace';
import { DESTINATIONS } from '../navigation/destinations';
import type { RootStackParamList } from '../navigation/types';
import { useTheme } from '../themeContext';
import { useAppSelector } from '../store/hooks';
import { spacing } from '../theme';
import { hapticTap } from '../utils/haptics';
import { upcomingFestivalTimings } from '../../features/nalla-neram/festivalTimings';

/**
 * N4: Offline bilingual global search grouped by Tools, Dates (festivals), and Guide.
 * Excludes private family profiles, Vastu plans, and query history.
 */
const FESTIVAL_ALIASES: Partial<Record<string, string[]>> = {
  deepavali: ['diwali', 'depavali', 'deepawali', 'தீபாவளி'],
  vinayakaChaturthi: ['ganesh chaturthi', 'ganesha', 'ganesh', 'pillaiyar', 'விநாயகர்'],
  krishnaJayanthi: ['janmashtami', 'gokulashtami', 'krishna', 'கிருஷ்ண'],
  mahaShivaratri: ['shivaratri', 'sivarathri', 'shiva', 'சிவராத்திரி'],
  pongal: ['makar sankranti', 'sankranti', 'thai pongal', 'பொங்கல்'],
  mattuPongal: ['pongal', 'மாட்டுப் பொங்கல்'],
  akshayaTritiya: ['akshaya', 'tritiya', 'gold', 'அட்சய'],
  karthigaiDeepam: ['deepam', 'karthigai', 'thiruvannamalai', 'தீபம்'],
  tamilNewYear: ['puthandu', 'new year', 'தமிழ் புத்தாண்டு'],
  vijayadashami: ['dussehra', 'dasara', 'ayudha', 'vidyarambham', 'விஜயதசமி'],
  saraswatiPooja: ['ayudha pooja', 'saraswathi', 'சரஸ்வதி', 'ஆயுத'],
  navarathri: ['navratri', 'navaratri', 'golu', 'kolu', 'நவராத்திரி'],
  thaiAmavasai: ['amavasai', 'amavasya', 'tharpanam', 'அமாவாசை'],
  aadiAmavasai: ['amavasai', 'amavasya', 'tharpanam', 'அமாவாசை'],
  mahalayaAmavasai: ['amavasai', 'amavasya', 'pitru', 'shraddha', 'மகாளய'],
  thaiPoosam: ['thaipusam', 'poosam', 'murugan', 'தைப்பூசம்'],
  panguniUthiram: ['panguni', 'uttaram', 'uthiram', 'பங்குனி'],
  chitraPournami: ['pournami', 'full moon', 'பௌர்ணமி'],
  aadiPerukku: ['pathinettam perukku', 'ஆடிப்பெருக்கு', 'ஆடி'],
};

const dateHitsOf = (festivalIndex: ReturnType<typeof upcomingFestivalTimings>, q: string) =>
  festivalIndex
    .filter((f) => {
      const sp = SPECIAL_DAYS[f.card.id];
      const aliases = FESTIVAL_ALIASES[f.card.id] ?? [];
      return (
        sp.ta.toLowerCase().includes(q) ||
        sp.en.toLowerCase().includes(q) ||
        f.card.id.toLowerCase().includes(q) ||
        f.card.heading.ta.toLowerCase().includes(q) ||
        f.card.heading.en.toLowerCase().includes(q) ||
        aliases.some((a) => a.toLowerCase().includes(q))
      );
    })
    .slice(0, 8);

export default function SearchScreen() {
  const { t } = useTranslation();
  const { tr } = useLang();
  const { colors } = useTheme();
  const place = usePlace();
  const basis = useAppSelector((s) => s.profile.dayPartBasis) ?? 'sun';
  const now = useNow(3_600_000);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const bottomInset = useBottomInset();
  const [query, setQuery] = useState('');

  const today = useMemo(() => toLocal(now, place).date, [now, place]);
  const q = query.trim().toLowerCase();

  const toolHits = useMemo(() => {
    if (!q) return DESTINATIONS.slice(0, 6);
    return DESTINATIONS.filter(
      (d) =>
        d.title.ta.toLowerCase().includes(q) ||
        d.title.en.toLowerCase().includes(q) ||
        d.subtitle.ta.toLowerCase().includes(q) ||
        d.subtitle.en.toLowerCase().includes(q) ||
        d.aliases.some((a) => a.toLowerCase().includes(q)),
    );
  }, [q]);

  // N4: Build the 12-month festival index once per (today, city, basis) — never rebuild per keystroke!
  const festivalIndex = useMemo(
    () => upcomingFestivalTimings(today, place, basis, 366),
    [today, place, basis],
  );

  const dateHits = useMemo(() => (q ? dateHitsOf(festivalIndex, q) : []), [q, festivalIndex]);

  const guideHits = useMemo(() => {
    if (!q) return [];
    return RULEBOOK_SECTIONS.filter(
      (s) =>
        s.title.ta.toLowerCase().includes(q) ||
        s.title.en.toLowerCase().includes(q) ||
        s.summary.ta.toLowerCase().includes(q) ||
        s.summary.en.toLowerCase().includes(q) ||
        s.rules.some((r) => r.ta.toLowerCase().includes(q) || r.en.toLowerCase().includes(q)),
    );
  }, [q]);

  const [topic, setTopic] = useState<Topic>();
  const terms = useMemo(() => q ? findTopics(q) : [], [q]);
  const noResults = Boolean(q) && !terms.length && toolHits.length === 0 && dateHits.length === 0 && guideHits.length === 0;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}
    >
      <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('search.placeholder')}
          placeholderTextColor={colors.muted}
          autoFocus
          style={[styles.input, { color: colors.text }]}
        />
        {query.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.clear')}
            hitSlop={8}
            onPress={() => setQuery('')}
          >
            <MaterialCommunityIcons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {!q ? (
        <Card>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              hapticTap();
              navigation.navigate('Glossary', { query: '' });
            }}
            style={({ pressed }) => [styles.glossaryRow, pressed && { opacity: 0.7 }]}
          >
            <IconBadge icon="book-alphabet" size={36} />
            <AppText bold size={14} style={styles.flex} color={colors.primaryDark}>
              {t('terms.title')}
            </AppText>
            <MaterialCommunityIcons name="chevron-right" size={18} color={colors.muted} />
          </Pressable>
        </Card>
      ) : terms.length > 0 ? (
        <Card style={styles.gap}>
          <SectionHeader icon="book-alphabet" title={t('terms.title')} />
          {terms.slice(0, 4).map((id) => (
            <TermRow key={id} topic={id} onSelect={setTopic} />
          ))}
          {terms.length > 4 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                hapticTap();
                navigation.navigate('Glossary', { query: q });
              }}
              style={({ pressed }) => [styles.glossaryRow, pressed && { opacity: 0.7 }]}
            >
              <IconBadge icon="book-alphabet" size={36} />
              <AppText bold size={14} style={styles.flex} color={colors.primaryDark}>
                {t('terms.title')} ({terms.length})
              </AppText>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </Card>
      ) : null}
      {topic && <GuideSheet topic={topic} onClose={() => setTopic(undefined)} />}
      {noResults ? (
        <Card>
          <AppText size={14} color={colors.muted} center>
            {t('search.noResults')}
          </AppText>
        </Card>
      ) : null}

      {toolHits.length > 0 ? (
        <Card style={styles.gap}>
          <SectionHeader icon="view-grid-outline" title={t('search.tools')} />
          {toolHits.map((dest) => (
            <Pressable
              key={dest.id}
              accessibilityRole="button"
              onPress={() => {
                hapticTap();
                dest.open(navigation as never);
              }}
              style={[styles.hitRow, { borderTopColor: colors.border }]}
            >
              <IconBadge icon={dest.icon} size={36} />
              <View style={styles.flex}>
                <AppText bold size={14} color={colors.primaryDark}>
                  {tr(dest.title)}
                </AppText>
                <AppText size={11} color={colors.muted}>
                  {tr(dest.subtitle)}
                </AppText>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </Card>
      ) : null}

      {dateHits.length > 0 ? (
        <Card style={styles.gap}>
          <SectionHeader icon="oil-lamp" title={t('search.dates')} />
          {dateHits.map((item) => {
            const options = item.card.alternateDates && item.card.alternateDates.length > 1
              ? item.card.alternateDates
              : null;
            if (options) {
              return (
                <View
                  key={`${item.card.id}-${item.date.y}-${item.date.m}-${item.date.d}`}
                  style={[styles.hitRow, { borderTopColor: colors.border, flexDirection: 'column', alignItems: 'stretch', gap: 8 }]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <IconBadge icon="calendar-star" size={36} />
                    <View style={styles.flex}>
                      <AppText bold size={14} color={colors.primaryDark}>
                        {tr(SPECIAL_DAYS[item.card.id])}
                      </AppText>
                      <AppText size={11} color={colors.muted}>
                        {options.map((d) => `${d.d} ${tr(GREGORIAN_MONTHS[d.m - 1])} ${d.y}`).join(' / ')} · {tr(place.name)}
                      </AppText>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingLeft: 46 }}>
                    {options.map((optDate, idx) => (
                      <Pressable
                        key={`${optDate.y}-${optDate.m}-${optDate.d}`}
                        accessibilityRole="button"
                        onPress={() => {
                          hapticTap();
                          navigation.navigate('NallaNeram', { date: optDate });
                        }}
                        style={({ pressed }) => ({
                          minHeight: 44,
                          justifyContent: 'center',
                          paddingHorizontal: 14,
                          borderRadius: 999,
                          borderWidth: 1,
                          borderColor: colors.primary,
                          backgroundColor: colors.primaryBg,
                          opacity: pressed ? 0.72 : 1,
                        })}
                      >
                        <AppText size={12} bold color={colors.primaryDark}>
                          {`#${idx + 1} · ${optDate.d} ${tr(GREGORIAN_MONTHS[optDate.m - 1])}`}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            }
            return (
              <Pressable
                key={`${item.card.id}-${item.date.y}-${item.date.m}-${item.date.d}`}
                accessibilityRole="button"
                onPress={() => {
                  hapticTap();
                  navigation.navigate('NallaNeram', { date: item.date });
                }}
                style={[styles.hitRow, { borderTopColor: colors.border }]}
              >
                <IconBadge icon="calendar-star" size={36} />
                <View style={styles.flex}>
                  <AppText bold size={14} color={colors.primaryDark}>
                    {tr(SPECIAL_DAYS[item.card.id])}
                  </AppText>
                  <AppText size={11} color={colors.muted}>
                    {item.date.d} {tr(GREGORIAN_MONTHS[item.date.m - 1])} {item.date.y} · {tr(place.name)}
                  </AppText>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={18} color={colors.muted} />
              </Pressable>
            );
          })}
        </Card>
      ) : null}

      {guideHits.length > 0 ? (
        <Card style={styles.gap}>
          <SectionHeader icon="book-open-variant" title={t('search.guide')} />
          {guideHits.map((sec) => (
            <Pressable
              key={sec.id}
              accessibilityRole="button"
              onPress={() => {
                hapticTap();
                navigation.navigate('Rulebook', { section: sec.id });
              }}
              style={[styles.hitRow, { borderTopColor: colors.border }]}
            >
              <IconBadge icon={sec.icon} size={36} />
              <View style={styles.flex}>
                <AppText bold size={14} color={colors.primaryDark}>
                  {tr(sec.title)}
                </AppText>
                <AppText size={11} color={colors.muted}>
                  {tr(sec.summary)}
                </AppText>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm + 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 48,
  },
  input: { flex: 1, fontSize: 15, paddingVertical: 2 },
  gap: { gap: spacing.xs },
  hitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    minHeight: 48,
  },
  glossaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
    minHeight: 44,
  },
  flex: { flex: 1 },
});
