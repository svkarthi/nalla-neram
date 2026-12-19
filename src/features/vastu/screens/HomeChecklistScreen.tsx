import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import BottomSheet from '@core/components/BottomSheet';
import ScoreRing from '@core/components/ScoreRing';
import { AppText, Button, Card, IconBadge, PillButton, Segmented, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { colors, spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';
import { checklistForFacing, checklistGrade } from '../data/checklist';
import { FACING_ORDER, FACING_WALLS, type FacingDirection } from '../data/entrances';
import type { VastuStackParamList } from '../navigation/types';

type Props = Partial<Pick<NativeStackScreenProps<VastuStackParamList, 'HomeChecklist'>, 'route'>>;

const GRADE_COLOR = {
  great: colors.good,
  good: colors.ok,
  review: colors.primary,
};

export default function HomeChecklistScreen({ route }: Props = {}) {
  const { t } = useTranslation('vastu');
  const { tr } = useLang();
  const navigation = useNavigation<NativeStackNavigationProp<VastuStackParamList>>();
  const bottomInset = useBottomInset();

  const [facing, setFacing] = useState<FacingDirection>(route?.params?.facing ?? 'E');
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [shareText, setShareText] = useState<string | null>(null);

  const items = useMemo(() => checklistForFacing(facing), [facing]);
  const doneCount = items.filter((item) => checkedIds[item.id]).length;
  const totalCount = items.length;
  const grade = checklistGrade(doneCount, totalCount);
  const gradeColor = GRADE_COLOR[grade];

  const toggleItem = (id: string) => {
    hapticTap();
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetChecks = () => {
    hapticTap();
    setCheckedIds({});
  };

  const shareSummary = async () => {
    const wallLabel = tr(FACING_WALLS[facing].label);
    const lines = [
      `🏠 ${t('checklist.shareHeading')} (${wallLabel})`,
      `✨ ${t('checklist.progress', { done: doneCount, total: totalCount })} — ${t(`checklist.grade.${grade}`)}`,
      '',
      ...items.map((item) => `${checkedIds[item.id] ? '✅' : '⬜'} ${tr(item.title)}`),
    ];
    const message = lines.join('\n');
    try {
      hapticTap();
      await Share.share({ message });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      if (Platform.OS === 'web') setShareText(message);
      else Alert.alert(t('traditional.shareFailed'));
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <AppText size={13} color={colors.muted}>
        {t('checklist.subtitle')}
      </AppText>

      <Segmented<FacingDirection>
        value={facing}
        onChange={setFacing}
        options={FACING_ORDER.map((dir) => ({ value: dir, label: tr(FACING_WALLS[dir].label) }))}
      />

      <Card style={styles.summaryCard}>
        <ScoreRing
          score={doneCount}
          max={totalCount}
          size={92}
          color={gradeColor}
          label={`${doneCount}/${totalCount}`}
          accessibilityLabel={`${t('checklist.progress', { done: doneCount, total: totalCount })} — ${t(`checklist.grade.${grade}`)}`}
        />
        <View style={styles.flex}>
          <AppText bold size={17} color={colors.primaryDark}>
            {t('checklist.progress', { done: doneCount, total: totalCount })}
          </AppText>
          <AppText bold size={13} color={gradeColor}>
            {t(`checklist.grade.${grade}`)}
          </AppText>
          <View style={styles.summaryActions}>
            <PillButton icon="share-variant-outline" label={t('checklist.share')} onPress={() => void shareSummary()} />
            {doneCount > 0 ? (
              <PillButton icon="refresh" label={t('checklist.reset')} onPress={resetChecks} />
            ) : null}
          </View>
        </View>
      </Card>

      {items.map((item) => {
        const checked = Boolean(checkedIds[item.id]);
        return (
          <Card key={item.id} style={[styles.itemCard, checked && styles.itemChecked]}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={`${tr(item.title)}. ${tr(item.check)}`}
              onPress={() => toggleItem(item.id)}
              style={({ pressed }) => [styles.itemToggle, pressed && { opacity: 0.78 }]}
            >
              <IconBadge
                icon={item.icon}
                size={40}
                color={checked ? colors.good : colors.primary}
                bg={checked ? colors.goodBg : colors.primaryBg}
              />
              <View style={styles.flex}>
                <AppText bold size={15} color={colors.primaryDark}>
                  {tr(item.title)}
                </AppText>
                <AppText size={13} color={colors.text}>
                  {tr(item.check)}
                </AppText>
              </View>
              <MaterialCommunityIcons
                name={checked ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'}
                size={26}
                color={checked ? colors.good : colors.muted}
              />
            </Pressable>

            <AppText size={12} color={colors.muted}>
              {tr(item.tip)}
            </AppText>

            {item.isEntrance ? (
              <PillButton
                icon="door-open"
                label={t('checklist.openEntrance')}
                onPress={() => navigation.navigate('EntranceFinder', { facing })}
              />
            ) : item.roomId ? (
              <PillButton
                icon="book-open-outline"
                label={t('checklist.openRoom')}
                onPress={() => navigation.navigate('RoomDetail', { roomId: item.roomId! })}
              />
            ) : null}
          </Card>
        );
      })}

      <AppText size={12} color={colors.muted}>
        {t('checklist.disclaimer')}
      </AppText>

      {shareText !== null && (
        <BottomSheet visible title={t('checklist.copyTitle')} onClose={() => setShareText(null)}>
          <ScrollView contentContainerStyle={styles.sheetGap}>
            <AppText size={13} color={colors.muted}>{t('checklist.copyHint')}</AppText>
            <AppText selectable>{shareText}</AppText>
          </ScrollView>
          <Button title={t('common.close', { ns: 'translation' })} variant="outline" onPress={() => setShareText(null)} />
        </BottomSheet>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: colors.bg },
  summaryCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  summaryActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  itemCard: { gap: spacing.xs + 2 },
  itemChecked: { borderColor: colors.good, borderWidth: 1.5, backgroundColor: '#F7FCF7' },
  itemToggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sheetGap: { gap: spacing.sm },
  flex: { flex: 1 },
});
