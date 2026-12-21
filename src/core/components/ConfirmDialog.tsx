import { useEffect } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../themeContext';
import { spacing } from '../theme';
import { hapticTap } from '../utils/haptics';
import { AppText, Button } from './ui';

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Accessible, cross-platform confirmation modal that works reliably on Web, iOS, and Android
 * (replacing `Alert.alert`, which is a no-op on React Native Web).
 */
export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: Props) {
  const { colors } = useTheme();

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, onCancel]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={cancelLabel} style={styles.scrim} onPress={onCancel} />
        <View
          accessibilityViewIsModal
          role="dialog"
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <AppText bold size={17} color={colors.primaryDark}>
            {title}
          </AppText>
          {message ? (
            <AppText size={14} color={colors.muted}>
              {message}
            </AppText>
          ) : null}
          <View style={styles.actions}>
            <View style={styles.flex}>
              <Button
                title={cancelLabel}
                variant="outline"
                onPress={() => {
                  hapticTap();
                  onCancel();
                }}
              />
            </View>
            <View style={styles.flex}>
              <Button
                title={confirmLabel}
                variant={destructive ? 'danger' : 'primary'}
                onPress={() => {
                  hapticTap();
                  onConfirm();
                }}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 18,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  flex: { flex: 1 },
});
