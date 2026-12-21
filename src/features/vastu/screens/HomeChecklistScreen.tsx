import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import ScoreRing from '@core/components/ScoreRing';
import ShareTextSheet from '@core/components/ShareTextSheet';
import { AppText, Card, IconBadge, PillButton, Segmented, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { useTheme } from '@core/themeContext';
import { spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';
import { checklistForFacing, checklistGrade } from '../data/checklist';
import { FACING_ORDER, FACING_WALLS, type FacingDirection } from '../data/entrances';
import type { VastuStackParamList } from '../navigation/types';
import { setPropertyChecklist, setPropertyFacing, type ChecklistAnswer } from '../store/planSlice';

type Props = Partial<Pick<NativeStackScreenProps<VastuStackParamList, 'HomeChecklist'>, 'route'>>;

/**
 * U6: Ready-home facing checklist.
 * - Starts unanswered with explicit Yes / No / Unsure per item (blank differs from 6 "No" answers).
 * - Delays overall verdict until all items are answered.
 * - Includes Unknowns honestly in shared summary.
 * - Persists answers per saved Vastu property (N7).
 */
export default function HomeChecklistScreen({ route }: Props = {}) {
  const { t } = useTranslation('vastu');
  const { lang, tr } = useLang();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NativeStackNavigationProp<VastuStackParamList>>();
  const bottomInset = useBottomInset();

  const activeProp = useAppSelector((s) =>
    s.plan.properties?.find((p) => p.id === s.plan.activePropertyId),
  );
  const [facing, setFacing] = useState<FacingDirection>(route?.params?.facing ?? activeProp?.facing ?? 'E');
  const [answers, setAnswers] = useState<Record<string, ChecklistAnswer>>(activeProp?.checklist ?? {});
  const [facingChangedNote, setFacingChangedNote] = useState(false);
  const [shareText, setShareText] = useState<string | null>(null);

  const items = useMemo(() => checklistForFacing(facing), [facing]);
  const yesCount = items.filter((item) => answers[item.id] === 'yes').length;
  const noCount = items.filter((item) => answers[item.id] === 'no').length;
  const unsureCount = items.filter((item) => answers[item.id] === 'unsure').length;
  const reviewedCount = yesCount + noCount + unsureCount;
  const totalCount = items.length;
  const allAnswered = reviewedCount === totalCount && totalCount > 0;

  const grade = checklistGrade(yesCount, totalCount);
  const GRADE_COLOR = {
    great: colors.good,
    good: colors.ok,
    review: colors.primary,
  };
  const gradeColor = allAnswered ? GRADE_COLOR[grade] : colors.muted;

  const setAnswer = (id: string, value: ChecklistAnswer) => {
    hapticTap();
    const next = { ...answers, [id]: value };
    setAnswers(next);
    dispatch(setPropertyChecklist(next));
  };

  const changeFacing = (dir: FacingDirection) => {
    if (dir !== facing) {
      setFacing(dir);
      dispatch(setPropertyFacing(dir));
      // U6: Clear stale entrance answer under the new facing so grade cannot remain stale.
      const prevItems = checklistForFacing(facing);
      const entranceItem = prevItems.find((item) => item.isEntrance);
      if (entranceItem && answers[entranceItem.id]) {
        const nextAnswers = { ...answers };
        delete nextAnswers[entranceItem.id];
        setAnswers(nextAnswers);
        dispatch(setPropertyChecklist(nextAnswers));
      }
      if (reviewedCount > 0) setFacingChangedNote(true);
    }
  };

  const resetChecks = () => {
    hapticTap();
    setAnswers({});
    setFacingChangedNote(false);
    dispatch(setPropertyChecklist({}));
  };

  const labelYes = lang === 'ta' ? 'ஆம்' : 'Yes';
  const labelNo = lang === 'ta' ? 'இல்லை' : 'No';
  const labelUnsure = lang === 'ta' ? 'தெரியாது' : 'Unsure';

  const statusText = allAnswered
    ? t(`checklist.grade.${grade}`)
    : lang === 'ta'
      ? `சரிபார்த்தவை: ${reviewedCount}/${totalCount} (ஆம் ${yesCount} · இல்லை ${noCount} · தெரியாது ${unsureCount})`
      : `Reviewed: ${reviewedCount}/${totalCount} (Yes ${yesCount} · No ${noCount} · Unsure ${unsureCount})`;

  const shareSummary = async () => {
    const wallLabel = tr(FACING_WALLS[facing].label);
    const lines = [
      `🏠 ${t('checklist.shareHeading')} (${wallLabel})`,
      allAnswered
        ? `✨ ${t('checklist.progress', { done: yesCount, total: totalCount })} — ${t(`checklist.grade.${grade}`)}`
        : `📋 ${statusText}`,
      '',
      ...items.map((item) => {
        const a = answers[item.id];
        const mark = a === 'yes' ? '✅' : a === 'no' ? '❌' : a === 'unsure' ? '❓' : '⬜';
        const tag = a === 'yes' ? labelYes : a === 'no' ? labelNo : a === 'unsure' ? labelUnsure : (lang === 'ta' ? 'பதில் இல்லை' : 'Unanswered');
        return `${mark} ${tr(item.title)} — ${tag}`;
      }),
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
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <AppText size={13} color={colors.muted}>
        {t('checklist.subtitle')}
      </AppText>

      <Segmented<FacingDirection>
        value={facing}
        onChange={changeFacing}
        options={FACING_ORDER.map((dir) => ({ value: dir, label: tr(FACING_WALLS[dir].label) }))}
      />

      {facingChangedNote ? (
        <Card style={[styles.noteCard, { backgroundColor: colors.okBg, borderColor: colors.ok }]}>
          <AppText size={12} color={colors.ok}>
            {lang === 'ta'
              ? 'திசை மாற்றப்பட்டது — தலைவாசல் மற்றும் அறை பதில்களை மீண்டும் சரிபார்க்கவும்.'
              : 'Facing changed — please recheck your entrance and room answers.'}
          </AppText>
        </Card>
      ) : null}

      <Card style={styles.summaryCard}>
        <ScoreRing
          score={allAnswered ? yesCount : reviewedCount}
          max={totalCount}
          size={92}
          color={gradeColor}
          label={allAnswered ? `${yesCount}/${totalCount}` : `${reviewedCount}/${totalCount}`}
          accessibilityLabel={statusText}
        />
        <View style={styles.flex}>
          <AppText bold size={16} color={colors.primaryDark}>
            {allAnswered
              ? t('checklist.progress', { done: yesCount, total: totalCount })
              : lang === 'ta'
                ? `${reviewedCount}/${totalCount} சரிபார்க்கப்பட்டது`
                : `${reviewedCount}/${totalCount} reviewed`}
          </AppText>
          <AppText bold={allAnswered} size={12} color={gradeColor}>
            {statusText}
          </AppText>
          <View style={styles.summaryActions}>
            <PillButton icon="share-variant-outline" label={t('checklist.share')} onPress={() => void shareSummary()} />
            {reviewedCount > 0 ? (
              <PillButton icon="refresh" label={t('checklist.reset')} onPress={resetChecks} />
            ) : null}
          </View>
        </View>
      </Card>

      {items.map((item) => {
        const current = answers[item.id];
        return (
          <Card
            key={item.id}
            style={[
              styles.itemCard,
              current === 'yes' && { borderColor: colors.good + '66' },
              current === 'no' && { borderColor: colors.bad + '66' },
            ]}
          >
            <View style={styles.itemHead}>
              <IconBadge
                icon={item.icon}
                size={40}
                color={current === 'yes' ? colors.good : current === 'no' ? colors.bad : colors.primary}
                bg={current === 'yes' ? colors.goodBg : current === 'no' ? colors.badBg : colors.primaryBg}
              />
              <View style={styles.flex}>
                <AppText bold size={15} color={colors.primaryDark}>
                  {tr(item.title)}
                </AppText>
                <AppText size={13} color={colors.text}>
                  {tr(item.check)}
                </AppText>
              </View>
            </View>

            <View style={styles.answerRow}>
              <PillButton
                label={labelYes}
                compact
                active={current === 'yes'}
                onPress={() => setAnswer(item.id, 'yes')}
              />
              <PillButton
                label={labelNo}
                compact
                active={current === 'no'}
                onPress={() => setAnswer(item.id, 'no')}
              />
              <PillButton
                label={labelUnsure}
                compact
                active={current === 'unsure'}
                onPress={() => setAnswer(item.id, 'unsure')}
              />
            </View>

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
        <ShareTextSheet
          title={t('checklist.copyTitle')}
          hint={t('checklist.copyHint')}
          text={shareText}
          onClose={() => setShareText(null)}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  noteCard: { paddingVertical: 8, paddingHorizontal: 12 },
  summaryCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  summaryActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  itemCard: { gap: spacing.sm },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  answerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  flex: { flex: 1 },
});
