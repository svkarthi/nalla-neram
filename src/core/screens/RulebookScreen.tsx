import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Card, IconBadge, PillButton, useBottomInset } from '../components/ui';
import { RULEBOOK_SECTIONS } from '../data/rulebook';
import { useLang } from '../hooks/useLang';
import { spacing } from '../theme';
import { useTheme } from '../themeContext';
import { hapticTap } from '../utils/haptics';

type Props = {
  route?: { params?: { section?: string } };
};

export default function RulebookScreen({ route }: Props = {}) {
  const { t } = useTranslation();
  const { tr } = useLang();
  const { colors } = useTheme();
  const bottomInset = useBottomInset();
  const initialSection = route?.params?.section;
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolledRef = useRef(false);
  const [openIds, setOpenIds] = useState<string[]>(() =>
    initialSection && RULEBOOK_SECTIONS.some((s) => s.id === initialSection)
      ? [initialSection]
      : [RULEBOOK_SECTIONS[0].id],
  );

  const allOpen = openIds.length === RULEBOOK_SECTIONS.length;

  const toggle = (id: string) => {
    hapticTap();
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    hapticTap();
    setOpenIds(allOpen ? [] : RULEBOOK_SECTIONS.map((s) => s.id));
  };

  return (
    <ScrollView ref={scrollRef} contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <Card variant="tinted" style={styles.introCard}>
        <View style={styles.introHeader}>
          <IconBadge icon="book-open-variant" color={colors.primary} bg={colors.primaryBg} size={40} />
          <View style={styles.flex}>
            <AppText bold size={15} color={colors.primaryDark}>
              {t('rulebook.title')}
            </AppText>
            <AppText size={12} color={colors.muted}>
              {t('rulebook.intro')}
            </AppText>
          </View>
        </View>
        <View style={styles.actionsRow}>
          <PillButton
            icon={allOpen ? 'unfold-less-horizontal' : 'unfold-more-horizontal'}
            label={allOpen ? t('rulebook.collapseAll') : t('rulebook.expandAll')}
            onPress={toggleAll}
          />
        </View>
      </Card>

      {RULEBOOK_SECTIONS.map((section) => {
        const isOpen = openIds.includes(section.id);
        return (
          <View
            key={section.id}
            onLayout={(e) => {
              if (initialSection === section.id && !scrolledRef.current) {
                scrolledRef.current = true;
                const y = e.nativeEvent.layout.y;
                setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true }), 80);
              }
            }}
          >
            <Card style={styles.sectionCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => toggle(section.id)}
              style={({ pressed }) => [styles.sectionHeader, pressed && { opacity: 0.78 }]}
            >
              <IconBadge icon={section.icon} color={colors.primary} bg={colors.primaryBg} size={36} />
              <View style={styles.flex}>
                <AppText bold size={14} color={colors.primaryDark}>
                  {tr(section.title)}
                </AppText>
                <AppText size={12} color={colors.muted}>
                  {tr(section.summary)}
                </AppText>
              </View>
              <MaterialCommunityIcons
                name={isOpen ? 'chevron-up' : 'chevron-down'}
                size={22}
                color={colors.primary}
              />
            </Pressable>

            {isOpen ? (
              <View style={[styles.body, { borderTopColor: colors.border }]}>
                {section.rules.map((rule, idx) => (
                  <View key={idx} style={styles.bulletRow}>
                    <AppText bold size={13} color={colors.primary}>
                      •
                    </AppText>
                    <AppText size={13} color={colors.text} style={styles.flex}>
                      {tr(rule)}
                    </AppText>
                  </View>
                ))}
                <View style={[styles.sourceBox, { backgroundColor: colors.surface }]}>
                  <AppText bold size={11} color={colors.primaryDark}>
                    {t('rulebook.sourceLabel')}
                  </AppText>
                  <AppText size={12} color={colors.muted}>
                    {tr(section.source)}
                  </AppText>
                </View>
              </View>
            ) : null}
            </Card>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm },
  introCard: { gap: spacing.sm },
  introHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  sectionCard: { padding: 0, overflow: 'hidden' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  body: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    paddingTop: 2,
    gap: 8,
    borderTopWidth: 1,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 6,
  },
  sourceBox: {
    marginTop: 6,
    padding: 10,
    borderRadius: 10,
    gap: 2,
  },
  flex: { flex: 1 },
});
