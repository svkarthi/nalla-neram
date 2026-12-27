import BottomSheet from '@core/components/BottomSheet';
import { AppText, Button, Segmented } from '@core/components/ui';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticTap } from '@core/utils/haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);

type Props = {
  initialMinutes: number | null;
  onClose: () => void;
  onConfirm: (minutes: number) => void;
};

/** Mount when opened so cancelling leaves the previous time intact. */
export default function BirthTimeSheet({ initialMinutes, onClose, onConfirm }: Props) {
  const { t } = useTranslation('birthStar');
  const initial = initialMinutes ?? (9 * 60 + 30);
  const initialHour = Math.floor(initial / 60);
  const [hour, setHour] = useState(initialHour % 12 || 12);
  const [minute, setMinute] = useState(initial % 60);
  const [period, setPeriod] = useState<'AM' | 'PM'>(initialHour < 12 ? 'AM' : 'PM');

  return (
    <BottomSheet visible title={t('birthTime')} onClose={onClose} maxHeight="85%">
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <Segmented
          value={period}
          onChange={setPeriod}
          options={[{ value: 'AM', label: t('am') }, { value: 'PM', label: t('pm') }]}
        />
        <TimeOptions label={t('hour')} values={HOURS} value={hour} onChange={setHour} />
        <TimeOptions label={t('minute')} values={MINUTES} value={minute} onChange={setMinute} />
      </ScrollView>
      <View style={styles.actions}>
        <Button title={t('common.cancel', { ns: 'translation' })} variant="outline" onPress={onClose} style={styles.flex} />
        <Button
          title={t('common.ok', { ns: 'translation' })}
          onPress={() => {
            hapticTap();
            onConfirm((hour % 12 + (period === 'PM' ? 12 : 0)) * 60 + minute);
          }}
          style={styles.flex}
        />
      </View>
    </BottomSheet>
  );
}

function TimeOptions({ label, values, value, onChange }: {
  label: string; values: number[]; value: number; onChange: (value: number) => void;
}) {
  const { colors } = useTheme();
  const isHour = values === HOURS;
  return (
    <>
      <AppText size={12} bold color={colors.muted}>{label}</AppText>
      <View style={styles.grid}>
        {values.map(option => {
          const selected = value === option;
          const digits = String(option).padStart(2, '0');
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${digits}`}
              accessibilityState={{ selected }}
              style={[
                styles.option,
                isHour && styles.hour,
                {
                  backgroundColor: selected ? colors.primary : colors.card,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
              onPress={() => {
                hapticTap();
                onChange(option);
              }}
            >
              <AppText size={13} bold={selected} color={selected ? '#fff' : colors.text} center>{digits}</AppText>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flexShrink: 1 },
  body: { gap: spacing.sm, paddingBottom: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  option: {
    width: '13%', minHeight: 44, justifyContent: 'center', borderRadius: 8,
    borderWidth: 1,
  },
  hour: { width: '23%' },
});
