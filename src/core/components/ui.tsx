import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useContext, type ComponentProps, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { useContentDimensions } from '../hooks/useContentDimensions';
import { fonts, spacing } from '../theme';
import { useTheme } from '../themeContext';
import { hapticTap } from '../utils/haptics';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Safe bottom inset for ScrollViews and bottom sheets (safe outside SafeAreaProvider in tests). */
export function useBottomInset(extra = spacing.md): number {
  const insets = useContext(SafeAreaInsetsContext);
  return Math.max(insets?.bottom ?? 0, spacing.sm) + extra;
}

type AppTextProps = TextProps & {
  bold?: boolean;
  size?: number;
  color?: string;
  center?: boolean;
};

/** Text with the Tamil-capable font, dynamic Dark/Senior theme scaling, and clipping-safe line height. */
export function AppText({ bold, size = 16, color, center, style, ...rest }: AppTextProps) {
  const { colors, fontScaleFactor } = useTheme();
  const resolvedSize = Math.round(size * fontScaleFactor);
  const resolvedColor = color ?? colors.text;
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[
        {
          fontFamily: bold ? fonts.bold : fonts.regular,
          fontSize: resolvedSize,
          lineHeight: Math.round(resolvedSize * 1.55),
          color: resolvedColor,
          textAlign: center ? 'center' : undefined,
        },
        style,
      ]}
    />
  );
}

type IconBadgeProps = {
  icon: IconName;
  color?: string;
  bg?: string;
  size?: number;
  iconSize?: number;
};

/** Tinted circular/squircle vector icon container. */
export function IconBadge({
  icon,
  color,
  bg,
  size = 44,
  iconSize = Math.round(size * 0.52),
}: IconBadgeProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.34),
        backgroundColor: bg ?? colors.primaryBg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialCommunityIcons name={icon} size={iconSize} color={color ?? colors.primary} />
    </View>
  );
}

type SectionHeaderProps = {
  accessibilityLabel?: string;
  icon?: IconName;
  iconNode?: ReactNode;
  title: string;
  color?: string;
  bg?: string;
  right?: ReactNode;
};

/** Crisp section heading with a tinted vector icon badge and optional right action. */
export function SectionHeader({
  accessibilityLabel,
  icon,
  iconNode,
  title,
  color,
  bg,
  right,
}: SectionHeaderProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      {(iconNode || icon) ? (
        <View style={[styles.sectionIcon, { backgroundColor: bg ?? colors.primaryBg }]}>
          {iconNode ?? <MaterialCommunityIcons name={icon} size={17} color={color ?? colors.primaryDark} />}
        </View>
      ) : null}
      <AppText bold size={16} color={colors.primaryDark} style={styles.flex} accessibilityLabel={accessibilityLabel}>
        {title}
      </AppText>
      {right}
    </View>
  );
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export function Button({ title, onPress, variant = 'primary', icon, disabled, style, accessibilityLabel, accessibilityHint }: ButtonProps) {
  const { colors, touchMin, padScale } = useTheme();
  const filled = variant !== 'outline';
  const tint = variant === 'danger' ? colors.bad : colors.primary;
  const fg = disabled
    ? colors.muted
    : filled
      ? (variant === 'danger' ? '#fff' : colors.onPrimary)
      : tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { minHeight: touchMin, paddingVertical: Math.round(11 * padScale) },
        disabled
          ? filled
            ? { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }
            : { borderColor: colors.border, borderWidth: 1.5, backgroundColor: colors.card, opacity: 0.78 }
          : filled
            ? { backgroundColor: tint }
            : { borderColor: tint, borderWidth: 1.5, backgroundColor: colors.card },
        pressed && !disabled && { opacity: 0.82, transform: [{ scale: 0.985 }] },
        style,
      ]}
    >
      <View style={styles.buttonInner}>
        {icon ? <MaterialCommunityIcons name={icon} size={18} color={fg} /> : null}
        <AppText bold size={14} color={fg} center style={styles.buttonLabel}>
          {title}
        </AppText>
      </View>
    </Pressable>
  );
}

type CardProps = {
  children: ReactNode;
  variant?: 'default' | 'hero' | 'tinted';
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, variant = 'default', style }: CardProps) {
  const { colors, shadows, padScale } = useTheme();
  if (variant === 'hero') {
    return (
      <LinearGradient
        colors={colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.card,
          styles.cardHero,
          { backgroundColor: colors.heroBg, padding: Math.round(spacing.md * padScale) },
          shadows.hero,
          style,
        ]}
      >
        <View pointerEvents="none" style={styles.heroWatermark}>
          <Svg width={156} height={156} viewBox="0 0 120 120">
            <G stroke={colors.heroAccent} strokeWidth="1.2" fill="none" opacity={0.16}>
              <Circle cx="60" cy="60" r="46" />
              <Circle cx="60" cy="60" r="32" />
              <Circle cx="60" cy="60" r="14" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <Path
                  key={deg}
                  d="M60 14 C68 30 68 46 60 60 C52 46 52 30 60 14 Z"
                  transform={`rotate(${deg} 60 60)`}
                />
              ))}
            </G>
          </Svg>
        </View>
        {children}
      </LinearGradient>
    );
  }
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: variant === 'tinted' ? colors.surface : colors.card,
          borderColor: colors.border,
          padding: Math.round(spacing.md * padScale),
        },
        shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

type ChipProps = {
  label: string;
  color: string;
  icon?: IconName;
  variant?: 'soft' | 'solid';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export function Chip({ label, color, icon, variant = 'soft', style, textStyle }: ChipProps) {
  const { colors } = useTheme();
  const solid = variant === 'solid';
  const fg = solid ? (color === colors.primary ? colors.onPrimary : '#fff') : color;
  return (
    <View
      style={[
        styles.chip,
        icon && styles.chipWithIcon,
        solid ? { backgroundColor: color, borderColor: color } : { backgroundColor: color + '1A', borderColor: color + '66' },
        style,
      ]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={14} color={fg} /> : null}
      <AppText size={12} bold color={fg} style={textStyle}>
        {label}
      </AppText>
    </View>
  );
}

type PillButtonProps = {
  label: string;
  icon?: IconName;
  iconNode?: ReactNode;
  active?: boolean;
  compact?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** Shared pill-shaped filter / action button with consistent touch target. */
export function PillButton({
  label,
  icon,
  iconNode,
  active = false,
  compact = false,
  onPress,
  accessibilityLabel,
  style,
}: PillButtonProps) {
  const { colors, touchMin } = useTheme();
  const fg = active ? colors.onPrimary : colors.primaryDark;
  const iconColor = active ? colors.onPrimary : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pillBtn,
        {
          minHeight: touchMin,
          borderColor: active ? colors.primary : colors.border,
          backgroundColor: active ? colors.primary : colors.card,
        },
        compact && styles.pillBtnCompact,
        pressed && !active && { opacity: 0.72 },
        style,
      ]}
    >
      {iconNode ??
        (icon ? <MaterialCommunityIcons name={icon} size={15} color={iconColor} /> : null)}
      <AppText size={12} style={{ flexShrink: 1 }} bold={active} color={fg}>
        {label}
      </AppText>
    </Pressable>
  );
}

type EmptyStateProps = {
  icon: IconName;
  message: string;
  actionLabel?: string;
  actionAccessibilityLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Shared empty-state card with optional reset action. */
export function EmptyState({ icon, message, actionLabel, actionAccessibilityLabel, onAction, style }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <Card style={[styles.emptyState, style]}>
      <IconBadge icon={icon} color={colors.muted} bg={colors.surface} size={48} />
      <AppText size={14} color={colors.muted} center>
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <Button title={actionLabel} accessibilityLabel={actionAccessibilityLabel} variant="outline" onPress={onAction} style={styles.emptyAction} />
      ) : null}
    </Card>
  );
}

type SegmentedProps<T extends string> = {
  options: { value: T; label: string; accessibilityLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
};

export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
  const { colors, touchMin, fontScaleFactor } = useTheme();
  const { width, fontScale } = useContentDimensions();
  const effectiveScale = fontScale * fontScaleFactor;
  const gridTwoByTwo = options.length >= 4 && width / effectiveScale < 435;
  // Long choices need room for whole words at larger text sizes.
  const stackVertical = (options.length === 3 && width / effectiveScale < 310)
    || (options.length === 2 && width / effectiveScale < 345 && options.some(o => o.label.length > 10));
  const tightRow = options.length === 3 && !stackVertical && width / effectiveScale < 365;
  return (
    <View
      style={[
        styles.segmented,
        { backgroundColor: colors.surface, borderColor: colors.border },
        (gridTwoByTwo || stackVertical) && { flexWrap: 'wrap' },
      ]}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityLabel={o.accessibilityLabel ?? o.label}
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) hapticTap();
              onChange(o.value);
            }}
            style={({ pressed }) => [
              styles.segment,
              { minHeight: touchMin },
              tightRow && { paddingHorizontal: 4 },
              gridTwoByTwo && { flexBasis: '46%', flexGrow: 1, flexShrink: 0 },
              stackVertical && { flexBasis: '100%', flexGrow: 1, flexShrink: 0 },
              active && { backgroundColor: colors.primary },
              pressed && !active && { opacity: 0.7 },
            ]}
          >
            <AppText
              bold={active}
              size={tightRow ? 12 : 13}
              color={active ? colors.onPrimary : colors.primaryDark}
              center
            >
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

type StepperProps = {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  onReset?: () => void;
  resetLabel?: string;
  resetAccessibilityLabel?: string;
};

/** ‹ label › control for stepping through days or months. */
export function Stepper({ label, onPrev, onNext, prevDisabled = false, nextDisabled = false, onReset, resetLabel, resetAccessibilityLabel }: StepperProps) {
  const { t } = useTranslation();
  const { colors, shadows, touchMin } = useTheme();
  return (
    <View
      style={[
        styles.stepper,
        { backgroundColor: colors.card, borderColor: colors.border, minHeight: touchMin },
        shadows.card,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.previous')}
        accessibilityState={{ disabled: prevDisabled }}
        disabled={prevDisabled}
        onPress={() => {
          hapticTap();
          onPrev();
        }}
        hitSlop={10}
        style={({ pressed }) => [
          styles.stepButton,
          { minWidth: touchMin, minHeight: touchMin, justifyContent: 'center', alignItems: 'center' },
          prevDisabled && styles.stepButtonDisabled,
          pressed && !prevDisabled && { opacity: 0.6 },
        ]}
      >
        <MaterialCommunityIcons name="chevron-left" size={26} color={prevDisabled ? colors.muted : colors.primary} />
      </Pressable>
      <Pressable
        accessibilityRole={onReset ? 'button' : undefined}
        accessibilityLabel={onReset && resetAccessibilityLabel ? `${label} · ${resetAccessibilityLabel}` : undefined}
        disabled={!onReset}
        onPress={() => {
          if (onReset) {
            hapticTap();
            onReset();
          }
        }}
        style={styles.stepLabel}
      >
        <AppText bold size={15} color={colors.primaryDark} center>
          {label}
        </AppText>
        {onReset && resetLabel ? (
          <AppText size={11} bold color={colors.primary} center>
            {resetLabel}
          </AppText>
        ) : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.next')}
        accessibilityState={{ disabled: nextDisabled }}
        disabled={nextDisabled}
        onPress={() => {
          hapticTap();
          onNext();
        }}
        hitSlop={10}
        style={({ pressed }) => [
          styles.stepButton,
          { minWidth: touchMin, minHeight: touchMin, justifyContent: 'center', alignItems: 'center' },
          nextDisabled && styles.stepButtonDisabled,
          pressed && !nextDisabled && { opacity: 0.6 },
        ]}
      >
        <MaterialCommunityIcons name="chevron-right" size={26} color={nextDisabled ? colors.muted : colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 2 },
  sectionIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
  },
  stepButton: { paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.sm },
  stepButtonDisabled: { opacity: 0.55 },
  stepLabel: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  button: {
    minHeight: 44,
    paddingVertical: 11,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonInner: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  buttonLabel: { flexShrink: 1, minWidth: 0 },
  card: {
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1,
  },
  cardHero: {
    borderColor: 'rgba(245, 196, 105, 0.35)',
    overflow: 'hidden',
  },
  heroWatermark: {
    position: 'absolute',
    top: -26,
    right: -24,
  },
  chip: {
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginRight: 6,
    marginBottom: 6,
  },
  chipWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 3,
    gap: 3,
  },
  segment: { flex: 1, minHeight: 44, justifyContent: 'center', paddingVertical: 9, paddingHorizontal: 6, borderRadius: 9 },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 44,
    maxWidth: '100%',
    flexShrink: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillBtnCompact: { paddingHorizontal: 10, paddingVertical: 5 },
  emptyState: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  emptyAction: { alignSelf: 'stretch', marginTop: spacing.xs },
});
