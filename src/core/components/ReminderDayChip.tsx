import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import { SPECIAL_DAYS } from '../astro/names';
import type { SpecialId } from '../astro/specialDays';
import { useLang } from '../hooks/useLang';
import { colors } from '../theme';
import { hapticTap } from '../utils/haptics';
import ObservanceIcon, { OBSERVANCE_COLOR } from './ObservanceIcon';
import { AppText } from './ui';

type Props = {
  id: SpecialId;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** `chip` is the compact Settings toggle; `gridItem` is the two-column reminder sheet list. */
  variant?: 'chip' | 'gridItem';
};

/** Reminder-day toggle shared by Settings and Nalla Naal. */
export default function ReminderDayChip({ id, selected, onPress, disabled, variant = 'chip' }: Props) {
  const { tr } = useLang();
  const color = OBSERVANCE_COLOR[id];
  const gridItem = variant === 'gridItem';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      disabled={disabled}
      onPress={() => {
        hapticTap();
        onPress();
      }}
      style={[
        gridItem ? styles.gridItem : styles.chip,
        selected && { backgroundColor: color + '1A', borderColor: color },
      ]}
    >
      <ObservanceIcon id={id} size={gridItem ? 22 : 14} />
      <AppText
        size={12}
        bold={selected}
        color={selected ? color : gridItem ? colors.text : colors.muted}
        style={gridItem ? styles.flex : undefined}
      >
        {tr(SPECIAL_DAYS[id])}
      </AppText>
      {gridItem ? (
        <MaterialCommunityIcons
          name={selected ? 'bell-ring' : 'bell-outline'}
          size={15}
          color={selected ? color : colors.muted}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  gridItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '48.5%',
    flexGrow: 1,
    minWidth: 155,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  flex: { flex: 1 },
});
