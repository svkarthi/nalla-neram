import { MaterialCommunityIcons } from '@expo/vector-icons';
import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';

import { colors, spacing } from '../theme';
import { hapticTap } from '../utils/haptics';
import { AppText, Card, SectionHeader } from './ui';

type Props = {
  title: string;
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
  /** Extra header control rendered before the toggle pill (e.g. an InfoNote). */
  extra?: ReactNode;
  children: ReactNode;
};

/**
 * Unified collapsible section with the app's section header styling.
 * Animates open content and shows a compact summary row when collapsed.
 */
export default function ExpandableSection({
  title,
  icon,
  iconNode,
  color = colors.primaryDark,
  bg = colors.primaryBg,
  defaultOpen = true,
  open: controlledOpen,
  onToggle,
  summary,
  summaryColor = colors.text,
  showLabel,
  hideLabel,
  extra,
  children,
}: Props) {
  const { t } = useTranslation();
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
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={toggle}
        style={({ pressed }) => pressed && { opacity: 0.8 }}
      >
        <SectionHeader
          icon={icon}
          iconNode={iconNode}
          title={title}
          color={color}
          bg={bg}
          right={
            <View style={styles.headerRight}>
              {extra}
              <View style={styles.togglePill}>
                <AppText size={12} bold color={colors.primary}>
                  {open ? resolvedHide : resolvedShow}
                </AppText>
                <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.primary} />
              </View>
            </View>
          }
        />
      </Pressable>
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
            <AppText size={13} bold color={summaryColor} style={styles.flex} numberOfLines={1}>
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
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  togglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.primaryBg,
  },
  compactSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
  },
});
