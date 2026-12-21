import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RASHIS } from '@core/astro/names';
import { AppText, Chip } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { selectFamilyMember, type FamilyMember } from '@core/store/profileSlice';
import { useTheme } from '@core/themeContext';
import { hapticTap } from '@core/utils/haptics';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

type Props = {
  onSelectMember?: (member: FamilyMember) => void;
  onManage?: () => void;
};

/**
 * Compact 1-tap family profile switcher. Renders only when 2+ family members
 * are saved so single-profile users see zero extra clutter.
 */
export default function FamilySwitcher({ onSelectMember, onManage }: Props) {
  const { t } = useTranslation();
  const { tr } = useLang();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const members = useAppSelector((s) => s.profile.members) ?? [];
  const activeMemberId = useAppSelector((s) => s.profile.activeMemberId) ?? null;

  if (members.length < 2) return null;

  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {members.map((m) => {
          const active = m.id === activeMemberId;
          const label = m.birthRashi !== null ? `${m.name} · ${tr(RASHIS[m.birthRashi])}` : m.name;
          return (
            <Pressable
              key={m.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                hapticTap();
                dispatch(selectFamilyMember(m.id));
                onSelectMember?.(m);
              }}
            >
              <Chip
                label={label}
                color={active ? colors.primary : colors.neutral}
                variant={active ? 'solid' : 'soft'}
              />
            </Pressable>
          );
        })}
        {onManage ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('profile.manageFamily')}
            onPress={() => {
              hapticTap();
              onManage();
            }}
            style={[styles.manageBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
          >
            <MaterialCommunityIcons name="account-plus-outline" size={15} color={colors.primary} />
            <AppText size={12} bold color={colors.primary}>
              {t('profile.manageFamily')}
            </AppText>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: -2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
});
