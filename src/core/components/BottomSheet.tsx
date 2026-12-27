import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { useAndroidInsets } from '../hooks/useContentDimensions';
import { spacing } from '../theme';
import { useTheme } from '../themeContext';
import { hapticTap } from '../utils/haptics';
import { AppText, useBottomInset } from './ui';

type Props = {
  visible: boolean;
  title?: string;
  titleAccessibilityLabel?: string;
  onClose: () => void;
  maxHeight?: `${number}%`;
  /** For static content only. Lists and custom scroll views manage their own scrolling. */
  scrollable?: boolean;
  children: ReactNode;
};

/**
 * Animated bottom sheet with swipe-down gesture dismissal on the handle/header,
 * Escape-key dismissal on web, theme awareness, and automatic bottom safe-area padding.
 */
export default function BottomSheet({ visible, title, titleAccessibilityLabel, onClose, maxHeight = '75%', scrollable = false, children }: Props) {
  const { colors } = useTheme();
  const { top, left, right } = useAndroidInsets();
  const { height } = useWindowDimensions();
  const bottomInset = useBottomInset(spacing.sm);
  const translateY = useSharedValue(0);

  useEffect(() => {
    if (visible) translateY.value = 0;
  }, [visible, translateY]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, onClose]);

  const dismiss = () => {
    hapticTap();
    onClose();
  };

  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      translateY.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > 90 || e.velocityY > 650) {
        translateY.set(withTiming(400, { duration: 180 }, (finished) => {
          if (finished) runOnJS(dismiss)();
        }));
      } else {
        translateY.set(withSpring(0, { damping: 20, stiffness: 260 }));
      }
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <GestureHandlerRootView style={[styles.root, { paddingTop: top, paddingLeft: left, paddingRight: right }]}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose} />
        <Animated.View
          style={[
            styles.sheet,
            { backgroundColor: colors.bg, maxHeight: height < 500 ? '100%' : maxHeight, paddingBottom: bottomInset },
            sheetStyle,
          ]}
        >
          <GestureDetector gesture={pan}>
            <View style={styles.dragArea}>
              <View style={[styles.handle, { backgroundColor: colors.border }]} />
              {title ? (
                <AppText bold size={17} color={colors.primaryDark} accessibilityLabel={titleAccessibilityLabel}>
                  {title}
                </AppText>
              ) : null}
            </View>
          </GestureDetector>
          {scrollable ? (
            <ScrollView style={styles.scrollFlex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              {children}
            </ScrollView>
          ) : children}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  sheet: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  scrollFlex: { flexShrink: 1 },
  content: { gap: spacing.sm },
  dragArea: { paddingTop: 4, paddingBottom: 4, gap: spacing.sm },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
});
