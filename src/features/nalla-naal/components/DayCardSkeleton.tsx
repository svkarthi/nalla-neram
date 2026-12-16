import { StyleSheet, View } from 'react-native';

import { Card } from '@core/components/ui';
import { colors, spacing } from '@core/theme';

/** Muted loading placeholder matching the shape of a Nalla Naal day card. */
export default function DayCardSkeleton() {
  return (
    <View style={styles.list} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.dateBox} />
            <View style={styles.flex}>
              <View style={[styles.line, { width: '62%' }]} />
              <View style={[styles.line, { width: '80%', marginTop: 8 }]} />
            </View>
            <View style={styles.badge} />
          </View>
          <View style={[styles.line, { width: '34%', marginTop: 4 }]} />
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
  dateBox: { width: 54, height: 54, borderRadius: 12, backgroundColor: colors.surface },
  line: { height: 12, borderRadius: 6, backgroundColor: colors.surface },
  badge: { width: 68, height: 28, borderRadius: 999, backgroundColor: colors.surface },
});
