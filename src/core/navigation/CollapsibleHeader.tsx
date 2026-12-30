import { fonts } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { type ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

export const HEADER_BAR_HEIGHT = 56;
const HIDE_THRESHOLD = 12;
const SHOW_THRESHOLD = 8;
const TOP_ALWAYS_SHOW_Y = HEADER_BAR_HEIGHT;

/**
 * Tracks vertical scroll direction with hysteresis and drives a GPU-accelerated
 * hide-on-scroll-down / show-on-scroll-up header animation.
 */
export function useHideOnScrollHeader() {
  const insets = useContext(SafeAreaInsetsContext);
  const topInset = insets?.top ?? 0;
  const headerHeight = topInset + HEADER_BAR_HEIGHT;

  const [progress] = useState(() => new Animated.Value(0)); // 0 = visible, 1 = hidden
  const isHiddenRef = useRef(false);
  const lastYRef = useRef(0);
  const accumDeltaRef = useRef(0);

  const animateTo = useCallback(
    (hide: boolean) => {
      if (isHiddenRef.current === hide) return;
      isHiddenRef.current = hide;
      accumDeltaRef.current = 0;
      Animated.timing(progress, {
        toValue: hide ? 1 : 0,
        duration: hide ? 200 : 180,
        useNativeDriver: true,
      }).start();
    },
    [progress],
  );

  const showHeader = useCallback(() => animateTo(false), [animateTo]);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      if (y <= TOP_ALWAYS_SHOW_Y) {
        lastYRef.current = Math.max(0, y);
        accumDeltaRef.current = 0;
        animateTo(false);
        return;
      }
      const dy = y - lastYRef.current;
      lastYRef.current = y;
      if (dy === 0) return;

      // Reset accumulator on direction change so tiny tremors don't flicker.
      if ((dy > 0 && accumDeltaRef.current < 0) || (dy < 0 && accumDeltaRef.current > 0)) {
        accumDeltaRef.current = 0;
      }
      accumDeltaRef.current += dy;

      if (accumDeltaRef.current >= HIDE_THRESHOLD) {
        animateTo(true);
      } else if (accumDeltaRef.current <= -SHOW_THRESHOLD) {
        animateTo(false);
      }
    },
    [animateTo],
  );

  const translateY = useMemo(
    () =>
      progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -HEADER_BAR_HEIGHT],
      }),
    [progress],
  );

  return {
    topInset,
    headerHeight,
    translateY,
    onScroll,
    scrollEventThrottle: 16 as const,
    showHeader,
  };
}

type CollapsibleHeaderProps = {
  title: string;
  topInset: number;
  translateY: Animated.AnimatedInterpolation<number>;
  left?: ReactNode;
  right?: ReactNode;
};

/**
 * Kumkum–Gold stack header that slides away beneath the status bar on downward scroll
 * and slides straight back on upward scroll.
 */
export function CollapsibleHeader({ title, topInset, translateY, left, right }: CollapsibleHeaderProps) {
  const { colors } = useTheme();
  const headerHeight = topInset + HEADER_BAR_HEIGHT;

  return (
    <>
      <Animated.View
        style={[
          styles.header,
          {
            height: headerHeight,
            paddingTop: topInset,
            backgroundColor: colors.heroBg,
            borderBottomColor: colors.heroAccent,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.bar}>
          <View style={styles.side}>{left}</View>
          <Text
            accessibilityRole="header"
            numberOfLines={2}
            maxFontSizeMultiplier={1.2}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
            style={[
              styles.title,
              {
                color: colors.heroText,
                fontSize: title.length > 27 ? 13.5 : title.length > 20 ? 15 : 18,
              },
            ]}
          >
            {title}
          </Text>
          <View style={[styles.side, styles.rightSide]}>{right}</View>
        </View>
      </Animated.View>
      {topInset > 0 ? (
        <View
          pointerEvents="none"
          style={[styles.statusBarCap, { height: topInset, backgroundColor: colors.heroBg }]}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    borderBottomWidth: 2,
    justifyContent: 'flex-end',
  },
  bar: {
    height: HEADER_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 6,
  },
  side: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 40,
  },
  rightSide: {
    justifyContent: 'flex-end',
  },
  title: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  statusBarCap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 25,
  },
});
