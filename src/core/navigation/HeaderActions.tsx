import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import { useTheme } from '../themeContext';

/** Allow longer route titles to wrap inside the native navigation bar. */
export function WrappingHeaderTitle({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      numberOfLines={2}
      adjustsFontSizeToFit
      minimumFontScale={0.85}
      maxFontSizeMultiplier={1.2}
      style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.heroText }}
    >
      {children}
    </Text>
  );
}

type IoniconName = ComponentProps<typeof Ionicons>['name'];

type HeaderBackProps = {
  onPress: () => void;
  label: string;
};

/** Consistent back chevron matching our Kumkum-Gold header across root and nested stacks. */
export function HeaderBackButton({ onPress, label }: HeaderBackProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={12}
      style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
    >
      <Ionicons name="arrow-back" size={24} color={colors.heroText} />
    </Pressable>
  );
}

type SubHomeAction = {
  icon: IoniconName;
  label: string;
  onPress: () => void;
};

type HeaderRightActionsProps = {
  onHome?: () => void;
  homeLabel?: string;
  subHome?: SubHomeAction;
};

/** Compact header-right shortcuts for 1-tap return to sub-home (Vastu / Padhigam) and main Home. */
export function HeaderRightActions({ onHome, homeLabel = 'Home', subHome }: HeaderRightActionsProps) {
  if (!subHome && !onHome) return null;
  return (
    <View style={styles.row}>
      {subHome ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={subHome.label}
          onPress={subHome.onPress}
          hitSlop={10}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <Ionicons name={subHome.icon} size={21} color={colors.heroText} />
        </Pressable>
      ) : null}
      {onHome ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={homeLabel}
          onPress={onHome}
          hitSlop={10}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <Ionicons name="home-outline" size={21} color={colors.heroText} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Navigates straight back to the main Home screen without leaving stale history on the root stack. */
export function navigateToMainHome(root: { canGoBack: () => boolean; popToTop?: () => void; navigate: (name: 'Home') => void }) {
  if (root.canGoBack() && root.popToTop) {
    root.popToTop();
  } else {
    root.navigate('Home');
  }
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 4,
  },
  backBtn: {
    paddingHorizontal: 8,
  },
  iconBtn: {
    padding: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  pressed: {
    opacity: 0.65,
  },
});
