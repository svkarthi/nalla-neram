import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import BottomSheet from '@core/components/BottomSheet';
import ConfirmDialog from '@core/components/ConfirmDialog';
import ScoreRing from '@core/components/ScoreRing';
import ShareTextSheet from '@core/components/ShareTextSheet';
import { AppText, Button, Card, Chip, EmptyState, IconBadge, PillButton, useBottomInset } from '@core/components/ui';
import { ROOM_BY_ID } from '../data/rooms';
import { ZONE_BY_ID } from '../data/zones';
import { useLang } from '@core/hooks/useLang';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { useTheme } from '@core/themeContext';
import { spacing } from '@core/theme';
import { hapticSuccess, hapticTap } from '@core/utils/haptics';
import type { VastuStackParamList, VastuTabParamList } from '../navigation/types';
import { createProperty, deleteProperty, duplicateProperty, renameProperty, switchProperty } from '../store/planSlice';
import { buildReportHtml } from '../utils/reportHtml';
import { removeOwnedImageIfUnused } from '../utils/planImages';
import { analyse, gradeFor, type Verdict } from '../utils/scoring';

type Navigation = NavigationProp<VastuStackParamList & VastuTabParamList>;

export default function ReportScreen() {
  const { t } = useTranslation('vastu');
  const { t: tc } = useTranslation();
  const { lang, tr } = useLang();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<Navigation>();
  const placements = useAppSelector((s) => s.plan.placements);
  const properties = useAppSelector((s) => s.plan.properties) ?? [];
  const activePropertyId = useAppSelector((s) => s.plan.activePropertyId);
  const activeProperty = properties.find((p) => p.id === activePropertyId) ?? properties[0];

  const analysis = useMemo(() => analyse(placements), [placements]);
  const [busy, setBusy] = useState(false);
  const [shareText, setShareText] = useState<string | null>(null);
  const [propsOpen, setPropsOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [renameId, setRenameId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const bottomInset = useBottomInset();

  const VERDICT_COLOR: Record<Verdict, string> = {
    ideal: colors.good,
    acceptable: colors.ok,
    neutral: colors.neutral,
    avoid: colors.bad,
  };

  const coverageText =
    analysis.coverage === 'single'
      ? t('report.coverageSingle')
      : analysis.coverage === 'partial'
        ? t('report.coveragePartial', {
            count: analysis.assessedCount,
            keyDone: analysis.keyRoomsAssessed,
            keyTotal: analysis.keyRoomsTotal,
          })
        : analysis.coverage === 'complete'
          ? t('report.coverageComplete', {
              count: analysis.assessedCount,
              total: analysis.totalRooms,
              keyTotal: analysis.keyRoomsTotal,
            })
          : '';

  const missingKeysText = analysis.keyRoomsMissing.map((id) => tr(ROOM_BY_ID[id].name)).join(', ');

  const buildSummaryText = () => {
    const propHeader = activeProperty ? ` — ${activeProperty.name}` : '';
    const lines = [
      `🏠 ${t('report.pdfHeading')}${propHeader}`,
      coverageText,
      ...(analysis.coverage === 'single'
        ? [t('report.coverageSingleNote')]
        : analysis.score !== null
          ? [`${t('report.score')}: ${analysis.score}/100 (${t(`report.grade.${gradeFor(analysis.score)}`)})`]
          : []),
      ...(analysis.coverage === 'partial' && missingKeysText
        ? [t('report.coverageMissingKeys', { rooms: missingKeysText })]
        : []),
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

  const displayPropertyName = (p?: { id: string; name: string }) =>
    !p
      ? t('report.propertiesTitle')
      : p.id === 'prop_default' && p.name === 'Home'
        ? t('report.defaultPropertyName')
        : p.name;

  const exportPdf = async () => {
    if (Platform.OS === 'web') {
      setShareText(buildSummaryText());
      return;
    }
    setBusy(true);
    try {
      const html = buildReportHtml(
        analysis,
        lang,
        new Date().toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN'),
        activeProperty ? displayPropertyName(activeProperty) : undefined,
      );
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        hapticSuccess();
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
      } else {
        setShareText(buildSummaryText());
      }
    } catch {
      setShareText(buildSummaryText());
    } finally {
      setBusy(false);
    }
  };

  const propertyBar = (
    <View style={styles.propRow}>
      <PillButton
        icon="home-switch-outline"
        label={displayPropertyName(activeProperty)}
        onPress={() => {
          hapticTap();
          setPropsOpen(true);
        }}
      />
      {properties.length >= 2 ? (
        <PillButton
          icon="compare-horizontal"
          label={t('report.compareProperties')}
          onPress={() => {
            hapticTap();
            setCompareOpen(true);
          }}
        />
      ) : null}
    </View>
  );

  const propertyModals = (
    <>
      <BottomSheet visible={propsOpen} title={t('report.propertiesTitle')} onClose={() => setPropsOpen(false)} maxHeight="80%">
        <ScrollView contentContainerStyle={styles.sheetBody}>
          {properties.map((p) => {
            const pAnalysis = analyse(p.placements);
            const active = p.id === activePropertyId;
            return (
              <Card key={p.id} style={[styles.propCard, active && { borderColor: colors.primary, backgroundColor: colors.primaryBg }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    dispatch(switchProperty(p.id));
                    setPropsOpen(false);
                  }}
                  style={styles.flex}
                >
                  <AppText bold size={14} color={colors.primaryDark}>
                    {displayPropertyName(p)}
                  </AppText>
                  <AppText size={11} color={colors.muted}>
                    {pAnalysis.assessedCount === 0
                      ? t('report.noData')
                      : `${pAnalysis.assessedCount} · ${pAnalysis.keyRoomsAssessed}/${pAnalysis.keyRoomsTotal}${pAnalysis.score !== null && pAnalysis.coverage !== 'single' ? ` · ${pAnalysis.score}/100` : ''}`}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('report.renameProperty')}
                  onPress={() => {
                    setRenameId(p.id);
                    setNewName(p.name);
                  }}
                  hitSlop={8}
                  style={styles.iconBtn}
                >
                  <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.primary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('report.duplicateProperty')}
                  onPress={() => dispatch(duplicateProperty({ id: p.id, name: `${p.name} (2)` }))}
                  hitSlop={8}
                  style={styles.iconBtn}
                >
                  <MaterialCommunityIcons name="content-copy" size={17} color={colors.primary} />
                </Pressable>
                {properties.length > 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={tc('common.delete')}
                    onPress={() => setDeleteId(p.id)}
                    hitSlop={8}
                    style={styles.iconBtn}
                  >
                    <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.bad} />
                  </Pressable>
                ) : null}
              </Card>
            );
          })}

          <View style={styles.addPropRow}>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder={t('report.propertyNamePlaceholder')}
              placeholderTextColor={colors.muted}
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.card, color: colors.text }]}
            />
            <Button
              title={renameId ? tc('common.save') : t('report.newProperty')}
              disabled={!newName.trim()}
              onPress={() => {
                if (renameId) {
                  dispatch(renameProperty({ id: renameId, name: newName.trim() }));
                  setRenameId(null);
                } else {
                  dispatch(createProperty({ name: newName.trim() }));
                }
                setNewName('');
              }}
            />
          </View>
        </ScrollView>
      </BottomSheet>

      <BottomSheet visible={compareOpen} title={t('report.compareProperties')} onClose={() => setCompareOpen(false)} maxHeight="80%">
        <ScrollView contentContainerStyle={styles.sheetBody}>
          {properties.map((p) => {
            const pa = analyse(p.placements);
            return (
              <Card key={p.id} style={styles.gap}>
                <AppText bold size={15} color={colors.primaryDark}>
                  {p.name}
                </AppText>
                <AppText size={12} color={colors.muted}>
                  {pa.coverage === 'empty'
                    ? t('report.noData')
                    : pa.coverage === 'single'
                      ? `${t('report.coverageSingle')} · ${t(`report.verdict.${pa.findings[0].verdict}`)}`
                      : `${pa.score}/100 (${t(`report.grade.${gradeFor(pa.score!)}`)}) · ${
                          pa.coverage === 'partial'
                            ? t('report.coveragePartial', {
                                count: pa.findings.length,
                                keyDone: pa.keyRoomsAssessed,
                                keyTotal: pa.keyRoomsTotal,
                              })
                            : t('report.coverageComplete', {
                                count: pa.findings.length,
                                total: pa.totalRooms,
                                keyTotal: pa.keyRoomsTotal,
                              })
                        }`}
                </AppText>
                {pa.coverage === 'partial' ? (
                  <AppText size={11} color={colors.ok}>
                    {t('report.coverageMissingKeys', {
                      rooms: pa.keyRoomsMissing.map((id) => tr(ROOM_BY_ID[id].name)).join(', '),
                    })}
                  </AppText>
                ) : null}
              </Card>
            );
          })}
        </ScrollView>
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleteId)}
        title={t('report.deletePropertyConfirm', {
          name: properties.find((p) => p.id === deleteId)?.name ?? '',
        })}
        confirmLabel={tc('common.delete')}
        cancelLabel={tc('common.cancel')}
        destructive
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            const target = properties.find((p) => p.id === deleteId);
            removeOwnedImageIfUnused(target?.imageUri, properties, deleteId);
            dispatch(deleteProperty(deleteId));
          }
          setDeleteId(null);
        }}
      />
    </>
  );

  if (analysis.score === null) {
    return (
      <View style={[styles.container, styles.empty, { backgroundColor: colors.bg }]}>
        {propertyBar}
        <EmptyState
          icon="floor-plan"
          message={t('report.noData')}
          actionLabel={t('tabs.plan')}
          actionAccessibilityLabel={t('report.goToPlan')}
          onAction={() => navigation.navigate('Plan')}
        />
        {propertyModals}
      </View>
    );
  }

  const score = analysis.score;
  const grade = gradeFor(score);
  const singleFinding = analysis.coverage === 'single' ? analysis.findings[0] : null;
  const openRoom = (roomId: keyof typeof ROOM_BY_ID) =>
    navigation.navigate('RoomDetail', { roomId });

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      {propertyBar}

      {/* F6: Coverage-aware hero card — never presents 1 room as an excellent whole property */}
      <Card style={styles.scoreCard}>
        {singleFinding ? (
          <>
            <IconBadge
              icon={ROOM_BY_ID[singleFinding.roomId].icon}
              size={52}
              color={VERDICT_COLOR[singleFinding.verdict]}
              bg={VERDICT_COLOR[singleFinding.verdict] + '1A'}
            />
            <AppText bold size={18} color={colors.primaryDark} center>
              {tr(ROOM_BY_ID[singleFinding.roomId].name)} · {t(`report.verdict.${singleFinding.verdict}`)}
            </AppText>
            <Chip label={t('report.coverageSingle')} color={colors.ok} />
            <AppText size={13} color={colors.muted} center>
              {t('report.coverageSingleNote')}
            </AppText>
          </>
        ) : (
          <>
            <ScoreRing
              score={score}
              accessibilityLabel={t('report.scoreA11y', { score, grade: t(`report.grade.${grade}`) })}
            />
            <AppText bold size={20} color={colors.primaryDark}>
              {t(`report.grade.${grade}`)}
            </AppText>
            <Chip
              label={coverageText}
              color={analysis.isProvisional ? colors.ok : colors.good}
            />
            {analysis.coverage === 'partial' && missingKeysText ? (
              <AppText size={12} color={colors.ok} center>
                {t('report.coverageMissingKeys', { rooms: missingKeysText })}
              </AppText>
            ) : null}
            <AppText size={13} color={colors.muted} center>
              {t('report.scoreHint')}
            </AppText>
          </>
        )}
      </Card>

      <AppText bold size={17} color={colors.primaryDark}>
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
          <AppText bold size={17} color={colors.primaryDark}>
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
        <ShareTextSheet
          title={t('report.copyTitle')}
          hint={t('report.copyHint')}
          text={shareText}
          onClose={() => setShareText(null)}
        />
      )}
      {propertyModals}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, flexGrow: 1 },
  empty: { justifyContent: 'center', alignItems: 'stretch' },
  propRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sheetBody: { gap: spacing.sm, paddingBottom: spacing.sm },
  propCard: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10 },
  iconBtn: { minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  addPropRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
  },
  scoreCard: { alignItems: 'center', gap: spacing.sm },
  finding: { gap: spacing.sm },
  findingHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  remedy: { gap: 2 },
  gap: { gap: 4 },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  noMargin: { marginRight: 0, marginBottom: 0 },
  pressed: { opacity: 0.75 },
});
