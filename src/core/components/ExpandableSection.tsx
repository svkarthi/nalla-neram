import { MaterialCommunityIcons } from '@expo/vector-icons';
import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { useContentDimensions } from '../hooks/useContentDimensions';
import { spacing } from '../theme';
import { useTheme } from '../themeContext';
import { hapticTap } from '../utils/haptics';
import { AppText, Card, SectionHeader } from './ui';

type Props = {
  title: string;
  accessibilityLabel?: string;
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  iconNode?: ReactNode;
  color?: string;
  bg?: string;
  defaultOpen?: boolean;
  /** Controlled open state. When provided, `onToggle` is called instead of local state. */
  open?: boolean;
  onToggle?: () => void;
  /** One-line summary shown at the bottom when collapsed. */
  summary?: string;
  summaryColor?: string;
  showLabel?: string;
  hideLabel?: string;
  /** Independent action, kept outside the toggle for keyboard and screen-reader access. */
  extra?: ReactNode;
  children: ReactNode;
};

/**
 * Unified collapsible section with the app's section header styling.
 * Animates open content and shows a compact summary row when collapsed.
 */
export default function ExpandableSection({
  title,
  accessibilityLabel,
  icon,
  iconNode,
  color,
  bg,
  defaultOpen = true,
  open: controlledOpen,
  onToggle,
  summary,
  summaryColor,
  showLabel,
  hideLabel,
  extra,
  children,
}: Props) {
  const { t } = useTranslation();
  const { colors, fontScaleFactor } = useTheme();
  const { width, fontScale } = useContentDimensions();
  const compact = width / (fontScale * fontScaleFactor) < (extra ? 435 : 360);
  const hideBadge = !!extra && width / (fontScale * fontScaleFactor) < 345;
  const resolvedColor = color ?? colors.primaryDark;
  const resolvedBg = bg ?? colors.primaryBg;
  const resolvedSummaryColor = summaryColor ?? colors.text;
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? localOpen;

  const toggle = () => {
    hapticTap();
    if (onToggle) {
      onToggle();
    } else {
      setLocalOpen((v) => !v);
    }
  };

  const resolvedShow = showLabel ?? t('common.show');
  const resolvedHide = hideLabel ?? t('common.hide');

  return (
    <View style={styles.stack}>
      <View style={styles.headerRight}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={accessibilityLabel ?? title}
          onPress={toggle}
          style={({ pressed }) => [styles.toggle, pressed && { opacity: 0.8 }]}
        >
          <SectionHeader
            icon={hideBadge ? undefined : icon}
            iconNode={hideBadge ? undefined : iconNode}
            title={title}
            color={resolvedColor}
            bg={resolvedBg}
            right={
              <View style={[styles.togglePill, { backgroundColor: colors.primaryBg }]}>
                {!compact && <AppText size={12} bold color={colors.primary}>
                  {open ? resolvedHide : resolvedShow}
                </AppText>}
                <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.primary} />
              </View>
            }
          />
        </Pressable>
        {extra}
      </View>
      {open ? (
        <Animated.View entering={FadeInDown.duration(200)}>{children}</Animated.View>
      ) : summary ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: false }}
          onPress={toggle}
          style={({ pressed }) => pressed && { opacity: 0.85 }}
        >
          <Card style={styles.compactSummary}>
            <AppText size={13} bold color={resolvedSummaryColor} style={styles.flex}>
              {summary}
            </AppText>
            <MaterialCommunityIcons name="chevron-down" size={18} color={colors.muted} />
          </Card>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  flex: { flex: 1 },
  toggle: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0 },
  togglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  compactSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
  },
});
