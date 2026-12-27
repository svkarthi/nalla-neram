import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Card, IconBadge, SectionHeader, useBottomInset } from '../components/ui';
import { useLang } from '../hooks/useLang';
import { DESTINATIONS } from '../navigation/destinations';
import type { RootStackParamList } from '../navigation/types';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { moveFavorite, toggleFavorite } from '../store/settingsSlice';
import { useTheme } from '../themeContext';
import { spacing } from '../theme';
import { hapticTap } from '../utils/haptics';

/**
 * N2: All Tools directory with Pin, Unpin, and Reorder controls for up to 4 Home shortcuts.
 * Default is 0 pins; every tool remains accessible here regardless of pins.
 */
export default function AllToolsScreen() {
  const { t } = useTranslation();
  const { tr } = useLang();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const favorites = useAppSelector((s) => s.settings.favorites) ?? [];
  const bottomInset = useBottomInset();

  const pinned = favorites
    .map((id) => DESTINATIONS.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      {pinned.length > 0 ? (
        <Card style={styles.gap}>
          <SectionHeader icon="pin-outline" title={t('allTools.pinnedCount', { count: pinned.length })} />
          {pinned.map((dest, idx) => (
            <View key={dest.id} style={styles.row}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  hapticTap();
                  dest.open(navigation as never);
                }}
                style={styles.rowMain}
              >
                <IconBadge icon={dest.icon} size={36} />
                <View style={styles.flex}>
                  <AppText bold size={14} color={colors.primaryDark}>
                    {tr(dest.title)}
                  </AppText>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('allTools.moveUp')} · ${tr(dest.title)}`}
                disabled={idx === 0}
                onPress={() => {
                  hapticTap();
                  dispatch(moveFavorite({ id: dest.id, direction: 'up' }));
                }}
                style={[styles.iconBtn, idx === 0 && styles.disabled]}
              >
                <MaterialCommunityIcons name="arrow-up" size={18} color={colors.primary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('allTools.moveDown')} · ${tr(dest.title)}`}
                disabled={idx === pinned.length - 1}
                onPress={() => {
                  hapticTap();
                  dispatch(moveFavorite({ id: dest.id, direction: 'down' }));
                }}
                style={[styles.iconBtn, idx === pinned.length - 1 && styles.disabled]}
              >
                <MaterialCommunityIcons name="arrow-down" size={18} color={colors.primary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('allTools.unpin')} · ${tr(dest.title)}`}
                onPress={() => {
                  hapticTap();
                  dispatch(toggleFavorite(dest.id));
                }}
                style={styles.iconBtn}
              >
                <MaterialCommunityIcons name="pin-off-outline" size={18} color={colors.bad} />
              </Pressable>
            </View>
          ))}
        </Card>
      ) : null}

      <Card style={styles.gap}>
        <SectionHeader icon="view-grid-outline" title={t('allTools.title')} />
        {DESTINATIONS.map((dest) => {
          const alwaysOnHome = ['nalla-neram', 'nalla-naal', 'viratha-naatkal', 'rasi-palan', 'padhigam'].includes(dest.id);
          const isPinned = favorites.includes(dest.id);
          const atLimit = !isPinned && favorites.length >= 4;
          return (
            <View key={dest.id} style={[styles.row, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 }]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  hapticTap();
                  dest.open(navigation as never);
                }}
                style={styles.rowMain}
              >
                <IconBadge icon={dest.icon} size={38} />
                <View style={styles.flex}>
                  <AppText bold size={14} color={colors.primaryDark}>
                    {tr(dest.title)}
                  </AppText>
                  <AppText size={11} color={colors.muted}>
                    {tr(dest.subtitle)}
                  </AppText>
                </View>
              </Pressable>
              {!alwaysOnHome ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${isPinned ? t('allTools.unpin') : t('allTools.pin')} · ${tr(dest.title)}`}
                  disabled={atLimit}
                  onPress={() => {
                    hapticTap();
                    dispatch(toggleFavorite(dest.id));
                  }}
                  style={[styles.iconBtn, atLimit && styles.disabled]}
                >
                  <MaterialCommunityIcons
                    name={isPinned ? 'pin' : 'pin-outline'}
                    size={20}
                    color={isPinned ? colors.primary : colors.muted}
                  />
                </Pressable>
              ) : (
                <View pointerEvents="none" style={styles.iconBtn}>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
                </View>
              )}
            </View>
          );
        })}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  gap: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  iconBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
  flex: { flex: 1 },
});
