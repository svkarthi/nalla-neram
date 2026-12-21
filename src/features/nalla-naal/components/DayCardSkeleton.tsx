import { StyleSheet, View } from 'react-native';

import { Card } from '@core/components/ui';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';

/** Muted loading placeholder matching the shape of a Nalla Naal day card. */
export default function DayCardSkeleton() {
  const { colors } = useTheme();
  return (
    <View style={styles.list} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.dateBox, { backgroundColor: colors.surface }]} />
            <View style={styles.flex}>
              <View style={[styles.line, { width: '62%', backgroundColor: colors.surface }]} />
              <View style={[styles.line, { width: '80%', marginTop: 8, backgroundColor: colors.surface }]} />
            </View>
            <View style={[styles.badge, { backgroundColor: colors.surface }]} />
          </View>
          <View style={[styles.line, { width: '34%', marginTop: 4, backgroundColor: colors.surface }]} />
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm + 4 },
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  dateBox: { width: 54, height: 54, borderRadius: 12 },
  line: { height: 12, borderRadius: 6 },
  badge: { width: 68, height: 28, borderRadius: 999 },
});
