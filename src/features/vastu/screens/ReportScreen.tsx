import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import BottomSheet from '@core/components/BottomSheet';
import ScoreRing from '@core/components/ScoreRing';
import { AppText, Button, Card, Chip, EmptyState, IconBadge, useBottomInset } from '@core/components/ui';
import { ROOM_BY_ID } from '../data/rooms';
import { ZONE_BY_ID } from '../data/zones';
import { useLang } from '@core/hooks/useLang';
import { useAppSelector } from '@core/store/hooks';
import { colors, spacing } from '@core/theme';
import { hapticSuccess } from '@core/utils/haptics';
import type { VastuStackParamList, VastuTabParamList } from '../navigation/types';
import { buildReportHtml } from '../utils/reportHtml';
import { analyse, gradeFor, type Verdict } from '../utils/scoring';

type Navigation = NavigationProp<VastuStackParamList & VastuTabParamList>;

const VERDICT_COLOR: Record<Verdict, string> = {
  ideal: colors.good,
  acceptable: colors.ok,
  neutral: colors.neutral,
  avoid: colors.bad,
};

export default function ReportScreen() {
  const { t } = useTranslation('vastu');
  const { lang, tr } = useLang();
  const navigation = useNavigation<Navigation>();
  const placements = useAppSelector((s) => s.plan.placements);
  const analysis = useMemo(() => analyse(placements), [placements]);
  const [busy, setBusy] = useState(false);
  const [shareText, setShareText] = useState<string | null>(null);
  const bottomInset = useBottomInset();

  const buildSummaryText = () => {
    const scoreVal = analysis.score ?? 0;
    const gradeLabel = t(`report.grade.${gradeFor(scoreVal)}`);
    const lines = [
      `🏠 ${t('report.pdfHeading')} — ${scoreVal}/100 (${gradeLabel})`,
      '',
      ...analysis.findings.map((f) => {
        const room = ROOM_BY_ID[f.roomId];
        const zone = ZONE_BY_ID[f.zone];
        const base = `• ${tr(room.name)} (${tr(zone.name)}): ${t(`report.verdict.${f.verdict}`)}`;
        return f.verdict === 'avoid' || f.verdict === 'neutral'
          ? `${base}\n  ${tr(room.remedy)}`
          : base;
      }),
      ...(analysis.unplaced.length > 0
        ? ['', `${t('report.unplaced')}: ${analysis.unplaced.map((id) => tr(ROOM_BY_ID[id].name)).join(', ')}`]
        : []),
    ];
    return lines.join('\n');
  };

  const exportPdf = async () => {
    if (Platform.OS === 'web') {
      setShareText(buildSummaryText());
      return;
    }
    setBusy(true);
    try {
      const html = buildReportHtml(analysis, lang, new Date().toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN'));
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        hapticSuccess();
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
      } else {
        setShareText(buildSummaryText());
      }
    } catch {
      Alert.alert(t('report.exportFailed'));
    } finally {
      setBusy(false);
    }
  };

  if (analysis.score === null) {
    return (
      <View style={[styles.container, styles.empty]}>
        <EmptyState
          icon="floor-plan"
          message={t('report.noData')}
          actionLabel={t('report.goToPlan')}
          onAction={() => navigation.navigate('Plan')}
        />
      </View>
    );
  }

  const score = analysis.score;
  const grade = gradeFor(score);
  const openRoom = (roomId: keyof typeof ROOM_BY_ID) =>
    navigation.navigate('RoomDetail', { roomId });

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <Card style={styles.scoreCard}>
        <ScoreRing
          score={score}
          accessibilityLabel={t('report.scoreA11y', { score, grade: t(`report.grade.${grade}`) })}
        />
        <AppText bold size={20} color={colors.primaryDark}>
          {t(`report.grade.${grade}`)}
        </AppText>
        <AppText size={13} color={colors.muted} center>
          {t('report.scoreHint')}
        </AppText>
      </Card>

      <AppText bold size={17}>
        {t('report.findings')}
      </AppText>
      {analysis.findings.map((f) => {
        const room = ROOM_BY_ID[f.roomId];
        const color = VERDICT_COLOR[f.verdict];
        return (
          <Pressable
            key={f.roomId}
            accessibilityRole="button"
            accessibilityLabel={`${tr(room.name)} · ${t('report.placedIn', { zone: tr(ZONE_BY_ID[f.zone].name) })} · ${t(`report.verdict.${f.verdict}`)}`}
            accessibilityHint={t('report.openRoomHint')}
            onPress={() => openRoom(room.id)}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Card style={styles.finding}>
              <View style={styles.findingHead}>
                <IconBadge icon={room.icon} size={40} color={color} bg={color + '1A'} />
                <View style={styles.flex}>
                  <AppText bold>{tr(room.name)}</AppText>
                  <AppText size={13} color={colors.muted}>
                    {t('report.placedIn', { zone: tr(ZONE_BY_ID[f.zone].name) })}
                  </AppText>
                </View>
                <Chip label={t(`report.verdict.${f.verdict}`)} color={color} style={styles.noMargin} />
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
              </View>
              {f.verdict === 'avoid' || f.verdict === 'neutral' ? (
                <View style={styles.remedy}>
                  <AppText bold size={13} color={colors.primaryDark}>
                    {t('guide.remedy')}
                  </AppText>
                  <AppText size={14} color={colors.muted}>
                    {tr(room.remedy)}
                  </AppText>
                </View>
              ) : null}
            </Card>
          </Pressable>
        );
      })}

      {analysis.unplaced.length > 0 ? (
        <>
          <AppText bold size={17}>
            {t('report.unplaced')}
          </AppText>
          <View style={styles.wrap}>
            {analysis.unplaced.map((id) => {
              const room = ROOM_BY_ID[id];
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={tr(room.name)}
                  accessibilityHint={t('report.openRoomHint')}
                  onPress={() => openRoom(id)}
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  <Chip label={tr(room.name)} color={colors.neutral} />
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}

      <Button title={busy ? t('report.exporting') : t('report.exportPdf')} icon="file-pdf-box" onPress={exportPdf} disabled={busy} />
      <AppText size={12} color={colors.muted}>
        {t('report.disclaimer')}
      </AppText>
      {shareText !== null && (
        <BottomSheet visible title={t('report.copyTitle')} onClose={() => setShareText(null)}>
          <ScrollView contentContainerStyle={styles.finding}>
            <AppText size={13} color={colors.muted}>{t('report.copyHint')}</AppText>
            <AppText selectable>{shareText}</AppText>
          </ScrollView>
          <Button title={t('common.close', { ns: 'translation' })} variant="outline" onPress={() => setShareText(null)} />
        </BottomSheet>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: colors.bg, flexGrow: 1 },
  empty: { justifyContent: 'center', alignItems: 'stretch' },
  scoreCard: { alignItems: 'center', gap: spacing.sm },
  finding: { gap: spacing.sm },
  findingHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  remedy: { gap: 2 },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  noMargin: { marginRight: 0, marginBottom: 0 },
  pressed: { opacity: 0.75 },
});
