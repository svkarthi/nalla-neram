import InfoNote from '@core/components/InfoNote';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { toLocal } from '@core/astro/time';
import BottomSheet from '@core/components/BottomSheet';
import ObservanceIcon from '@core/components/ObservanceIcon';
import { AppText, Button, Card, Chip, EmptyState, PillButton, SectionHeader, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useNow } from '@core/hooks/useNow';
import { usePlace } from '@core/hooks/usePlace';
import { CollapsibleHeader, useHideOnScrollHeader } from '@core/navigation/CollapsibleHeader';
import { HeaderBackButton, HeaderRightActions, navigateToMainHome } from '@core/navigation/HeaderActions';
import type { RootStackParamList } from '@core/navigation/types';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { fonts, spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticTap } from '@core/utils/haptics';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { nallaNeramDay } from '../../nalla-neram/logic';
import { CATEGORY_BY_ID, RELIEF_CATEGORIES, SAINTS, TRADITION_BY_ID } from '../data/categories';
import type { Padhigam } from '../data/types';
import {
  activeDeities,
  dateKeyOf,
  filterPadhigams,
  PADHIGAMS,
  todayPadhigamRecommendation,
  type FilterCategory,
  type FilterDeity,
  type FilterSaint,
} from '../data';
import type { PadhigamStackParamList } from '../navigation/types';
import { toggleFavorite } from '../store/padhigamSlice';

export default function PadhigamLibraryScreen() {
  const { t } = useTranslation('padhigam');
  const { tr } = useLang();
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<PadhigamStackParamList>>();
  const root = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
  const header = useHideOnScrollHeader();
  const dispatch = useAppDispatch();
  const place = usePlace();
  const now = useNow();
  const bottomInset = useBottomInset();
  const homeLabel = t('home.back', { ns: 'translation' });
  const showHomeShortcut = Boolean(root && (root.getState?.().index ?? 0) > 1);

  const basis = useAppSelector((s) => s.profile.dayPartBasis) ?? 'sun';
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);
  const favorites = useAppSelector((s) => s.padhigam.favorites);
  const completedByDate = useAppSelector((s) => s.padhigam.completedByDate);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FilterCategory>('all');
  const [deity, setDeity] = useState<FilterDeity>('all');
  const [saint, setSaint] = useState<FilterSaint>('all');
  const [filterOpen, setFilterOpen] = useState(false);

  const localNow = useMemo(() => toLocal(now, place), [now, place]);
  const { y, m, d } = localNow.date;
  const localHour = Math.floor(localNow.minutes / 60);
  const todayKey = dateKeyOf(localNow.date);

  const day = useMemo(() => nallaNeramDay({ y, m, d }, place, basis), [y, m, d, place, basis]);
  const recommendation = useMemo(
    () => todayPadhigamRecommendation(day, birthRashi, localHour),
    [day, birthRashi, localHour],
  );

  const deities = useMemo(() => activeDeities(), []);
  const showSaintFilter = deity === 'shiva';

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const completedTodaySet = useMemo(() => new Set(completedByDate[todayKey] ?? []), [completedByDate, todayKey]);

  const filtered = useMemo(
    () => filterPadhigams(PADHIGAMS, { query, category, deity, saint, favorites }),
    [query, category, deity, saint, favorites],
  );

  const groupedSections = useMemo(() => {
    if (deity !== 'all' || category !== 'all' || query.trim() !== '') return null;
    return deities
      .map((dItem) => ({
        deity: dItem,
        bg: TRADITION_BY_ID[dItem.traditions[0]].bg,
        items: filtered.filter((p) => dItem.traditions.includes(p.tradition)),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [deity, category, query, deities, filtered]);

  const renderPadhigamCard = (p: Padhigam) => {
    const isFav = favoriteSet.has(p.id);
    const recitedToday = completedTodaySet.has(p.id);
    const hasSections = p.verses.some((v) => Boolean(v.label));
    const countText = hasSections
      ? t('list.stanzasCount', { count: p.verses.length })
      : t('list.versesCount', { count: p.verses.length });
    const trdMeta = TRADITION_BY_ID[p.tradition];

    return (
      <Pressable
        key={p.id}
        accessibilityRole="button"
        onPress={() => openReader(p.id)}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Card style={styles.itemCard}>
          <View style={styles.itemHeader}>
            <AppText bold size={15} color={colors.primaryDark} style={styles.flex}>
              {tr(p.reliefTitle)}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isFav ? t('reader.bookmarkRemove') : t('reader.bookmarkAdd')}
              onPress={(e) => {
                e.stopPropagation?.();
                hapticTap();
                dispatch(toggleFavorite(p.id));
              }}
              hitSlop={10}
              style={styles.heartBtn}
            >
              <MaterialCommunityIcons
                name={isFav ? 'heart' : 'heart-outline'}
                size={20}
                color={isFav ? colors.rose : colors.muted}
              />
            </Pressable>
          </View>

          <View style={styles.titleRow}>
            <AppText bold size={13} color={colors.primary}>
              {tr(p.title)}
            </AppText>
          </View>

          <View style={styles.chipWrap}>
            <Chip label={tr(trdMeta.shortLabel)} color={trdMeta.color} />
            {recitedToday ? <Chip label={t('list.recitedToday')} color={colors.good} /> : null}
          </View>

          <View style={[styles.itemFooter, { borderTopColor: colors.border }]}>
            <AppText size={11} color={colors.muted} style={styles.flex} numberOfLines={1}>
              {tr(p.author)} · {tr(p.source)}
            </AppText>
            <AppText size={11} bold color={colors.primaryDark}>
              {countText}
            </AppText>
            <MaterialCommunityIcons name="chevron-right" size={18} color={colors.primary} />
          </View>
        </Card>
      </Pressable>
    );
  };

  const openReader = (padhigamId: string) => {
    hapticTap();
    navigation.navigate('PadhigamReader', { padhigamId });
  };

  const selectDeity = (next: FilterDeity) => {
    hapticTap();
    setDeity(next);
    setSaint('all');
  };

  const resetFilters = () => {
    hapticTap();
    setQuery('');
    setCategory('all');
    setDeity('all');
    setSaint('all');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView
      onScroll={header.onScroll}
      scrollEventThrottle={header.scrollEventThrottle}
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.bg, paddingTop: header.headerHeight + spacing.md, paddingBottom: bottomInset },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      {/* Contextual Today's Padhigam Hero Card */}
      <Pressable
        accessibilityRole="button"
        onPress={() => openReader(recommendation.padhigam.id)}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Card variant="hero" style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={[styles.heroBadge, { backgroundColor: colors.heroSurface }]}>
              <MaterialCommunityIcons name="fire" size={14} color={colors.heroAccent} />
              <AppText size={11} bold color={colors.heroAccent}>
                {tr(recommendation.badge)}
              </AppText>
            </View>
            <View style={[styles.heroCta, { backgroundColor: colors.heroSurface }]}>
              <AppText size={11} bold color={colors.heroAccent}>
                {t('todayBanner.readNow')}
              </AppText>
            </View>
          </View>

          <AppText bold size={17} color={colors.heroText}>
            {tr(recommendation.padhigam.reliefTitle)}
          </AppText>

          <AppText size={13} bold color={colors.heroAccent}>
            {tr(recommendation.padhigam.title)} · {tr(recommendation.padhigam.author)}
          </AppText>
        </Card>
      </Pressable>

      <InfoNote topic="hymn" showTitle />
      {/* Bilingual Search Bar + Inline Filter Pill */}
      <View style={styles.searchRow}>
        <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('search.placeholder')}
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
            accessibilityLabel={t('search.placeholder')}
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('search.clear')}
              onPress={() => setQuery('')}
              hitSlop={10}
            >
              <MaterialCommunityIcons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        <PillButton
          compact
          icon="filter-variant"
          label={t('filter.button')}
          accessibilityLabel={
            category === 'all'
              ? t('filter.button')
              : `${t('filter.button')} · ${
                  category === 'favorites'
                    ? t('filter.favorites')
                    : tr(CATEGORY_BY_ID[category].label)
                }`
          }
          active={category !== 'all'}
          onPress={() => {
            hapticTap();
            setFilterOpen(true);
          }}
        />
      </View>
      {category !== 'all' ? (
        <View style={styles.filterActionRow}>
          <PillButton
            compact
            icon="close"
            active
            label={category === 'favorites' ? t('filter.favorites') : tr(CATEGORY_BY_ID[category].label)}
            onPress={() => {
              hapticTap();
              setCategory('all');
            }}
          />
        </View>
      ) : null}

      {/* Deity Filter */}
      <View style={styles.filterBlock}>
        <AppText size={12} bold color={colors.muted}>
          {t('filter.byTradition')}
        </AppText>
        <View style={styles.scrollWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            <PillButton
              label={t('filter.all')}
              accessibilityLabel={t('filter.allTraditions')}
              icon="view-grid-outline"
              active={deity === 'all'}
              onPress={() => selectDeity('all')}
            />
            {deities.map((dItem) => (
              <PillButton
                key={dItem.id}
                label={tr(dItem.shortLabel)}
                iconNode={<ObservanceIcon id={dItem.observanceId} size={15} onDark={deity === dItem.id} />}
                active={deity === dItem.id}
                onPress={() => selectDeity(dItem.id)}
              />
            ))}
          </ScrollView>
          <LinearGradient
            pointerEvents="none"
            colors={[colors.bg + '00', colors.bg]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.chipFade}
          />
        </View>
      </View>

      {/* Naalvar Saint Sub-Filter (shown when browsing Lord Shiva) */}
      {showSaintFilter ? (
        <View style={styles.filterBlock}>
          <AppText size={12} bold color={colors.muted}>
            {t('filter.bySaint')}
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            <PillButton
              label={t('filter.everyone')}
              accessibilityLabel={t('filter.allSaints')}
              active={saint === 'all'}
              compact
              onPress={() => {
                hapticTap();
                setSaint('all');
              }}
            />
            {SAINTS.map((s) => (
              <PillButton
                key={s.id}
                label={tr(s.shortLabel)}
                active={saint === s.id}
                compact
                onPress={() => {
                  hapticTap();
                  setSaint(s.id);
                }}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Filtered or Grouped Padhigam List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon="book-open-page-variant-outline"
          message={category === 'favorites' && query.trim() === '' ? t('list.emptyFavorites') : t('list.empty')}
          actionLabel={t('list.resetFilters')}
          onAction={resetFilters}
        />
      ) : groupedSections ? (
        <View style={styles.sectionsGap}>
          {groupedSections.map((sec) => (
            <View key={sec.deity.id} style={styles.listGap}>
              <SectionHeader
                iconNode={<ObservanceIcon id={sec.deity.observanceId} size={18} />}
                title={tr(sec.deity.label)}
                color={sec.deity.color}
                bg={isDark ? colors.surface : sec.bg}
                right={
                  <AppText size={11} bold color={colors.muted}>
                    {t('list.deityCount', { count: sec.items.length })}
                  </AppText>
                }
              />
              {sec.items.map(renderPadhigamCard)}
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.listGap}>{filtered.map(renderPadhigamCard)}</View>
      )}

      <BottomSheet
        scrollable
        visible={filterOpen}
        title={t('filter.byRelief')}
        onClose={() => setFilterOpen(false)}
        maxHeight="75%"
      >
        <View style={styles.sheetChips}>
          <PillButton
            label={t('filter.all')}
            icon="apps"
            active={category === 'all'}
            onPress={() => {
              hapticTap();
              setCategory('all');
            }}
          />
          <PillButton
            label={favorites.length > 0 ? `${t('filter.favorites')} (${favorites.length})` : t('filter.favorites')}
            icon="heart-outline"
            active={category === 'favorites'}
            onPress={() => {
              hapticTap();
              setCategory('favorites');
            }}
          />
          {RELIEF_CATEGORIES.map((c) => (
            <PillButton
              key={c.id}
              label={tr(c.label)}
              icon={c.icon}
              active={category === c.id}
              onPress={() => {
                hapticTap();
                setCategory(c.id);
              }}
            />
          ))}
        </View>
        <Button title={t('filter.done')} onPress={() => setFilterOpen(false)} />
      </BottomSheet>
    </ScrollView>
    <CollapsibleHeader
      title={t('title')}
      topInset={header.topInset}
      translateY={header.translateY}
      left={
        <HeaderBackButton
          label={homeLabel}
          onPress={() => (root?.canGoBack() ? root.goBack() : root?.navigate('Home'))}
        />
      }
      right={
        showHomeShortcut && root ? (
          <HeaderRightActions homeLabel={homeLabel} onHome={() => navigateToMainHome(root)} />
        ) : undefined
      }
    />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, flexGrow: 1 },
  flex: { flex: 1 },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
  heroCard: { gap: spacing.sm },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroCta: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingVertical: 2,
  },
  filterBlock: { gap: 6 },
  filterActionRow: { flexDirection: 'row', flexWrap: 'wrap' },
  scrollWrap: { position: 'relative' },
  chipFade: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 22 },
  sheetChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipRow: { gap: 8, paddingRight: spacing.lg },
  sectionsGap: { gap: spacing.lg },
  listGap: { gap: spacing.sm + 2 },
  itemCard: { gap: spacing.sm },
  itemHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  heartBtn: { paddingTop: 2 },
  titleRow: { gap: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 6,
    borderTopWidth: 1,
  },
});
