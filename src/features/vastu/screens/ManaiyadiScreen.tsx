import { MaterialCommunityIcons } from '@expo/vector-icons';
import ExpandableSection from '@core/components/ExpandableSection';
import InfoNote from '@core/components/InfoNote';
import ShareTextSheet from '@core/components/ShareTextSheet';
import { AppText, Card, Chip, PillButton, SectionHeader, Segmented, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { spacing, type ThemePalette } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticSuccess, hapticTap } from '@core/utils/haptics';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  FAVOURABLE_FLOOR_FEET,
  MANAIYADI_FLOOR_TABLE,
  MANAIYADI_GUIDELINES,
  MANAIYADI_WALL_HEIGHT_TABLE,
  ROOM_SIZE_RECOMMENDATIONS,
  YOGA_DIMENSIONS,
  checkFloorSize,
  checkWallHeight,
  matchYogaDimension,
  nearestYogaDimension,
  type ManaiyadiCheckStatus,
  type ManaiyadiRating,
  type MeasureAssessment,
} from '../data/manaiyadi';
import { ROOM_BY_ID } from '../data/rooms';
import type { VastuStackParamList } from '../navigation/types';

const NON_DIGITS = /\D/g;
const COMMON_HEIGHTS = [10, 11, 12];

type SideInput = { feet: string; inches: string };
type ScreenTab = 'check' | 'yoga' | 'tables';
type TableScope = 'floor' | 'height';
type RatingFilter = 'all' | ManaiyadiRating;

function statusVisual(status: ManaiyadiCheckStatus, colors: ThemePalette) {
  if (status === 'favourable') return { color: colors.good, icon: 'check-circle-outline' as const };
  if (status === 'mixed') return { color: colors.ok, icon: 'minus-circle-outline' as const };
  if (status === 'unfavourable') return { color: colors.bad, icon: 'alert-circle-outline' as const };
  return { color: colors.muted, icon: 'help-circle-outline' as const };
}

function evaluateMeasure(
  feet: string,
  inches: string,
  checker: (f: string, i: string) => MeasureAssessment | null,
  t: (key: string) => string,
) {
  const errors: { feet?: string; inches?: string; total?: string } = {};
  if (feet !== '' && !/^\d{1,3}$/.test(feet)) {
    errors.feet = t('traditional.feetRange');
  } else if (feet === '' && inches !== '') {
    errors.feet = t('traditional.feetRequired');
  }
  if (inches !== '' && (!/^\d{1,2}$/.test(inches) || Number(inches) > 11)) {
    errors.inches = t('traditional.inchesRange');
  }
  if (!errors.feet && !errors.inches && feet !== '') {
    const total = Number(feet) + (inches === '' ? 0 : Number(inches)) / 12;
    if (!(total > 0)) errors.total = t('traditional.positiveMeasure');
  }
  const invalid = Boolean(errors.feet || errors.inches || errors.total);
  const assessment = !invalid && feet !== '' ? checker(feet, inches) : null;
  const value = assessment ? Number(feet) + (inches === '' ? 0 : Number(inches)) / 12 : null;
  return { errors, assessment, value };
}

function MeasureField({
  label,
  axisLabel,
  value,
  onChange,
  error,
}: {
  label: string;
  axisLabel: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.flex}>
      <AppText size={13}>{label}</AppText>
      <TextInput
        accessibilityLabel={axisLabel + ' · ' + label}
        accessibilityHint={error}
        value={value}
        keyboardType="number-pad"
        onChangeText={(text) => onChange(text.replace(NON_DIGITS, ''))}
        style={[
          styles.input,
          { borderColor: error ? colors.bad : colors.border, color: colors.text, backgroundColor: colors.card },
          error && styles.inputError,
        ]}
      />
      {error ? (
        <AppText size={12} color={colors.bad} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

function DimensionCard({
  axis,
  value,
  onChange,
  checker,
  presets,
  hint,
}: {
  axis: 'length' | 'width' | 'wallHeight';
  value: SideInput;
  onChange: (next: SideInput) => void;
  checker: (f: string, i: string) => MeasureAssessment | null;
  presets?: number[];
  hint?: string;
}) {
  const { t } = useTranslation('vastu');
  const { tr } = useLang();
  const { colors } = useTheme();
  const { feet, inches } = value;
  const touched = feet !== '' || inches !== '';
  const { errors, assessment } = evaluateMeasure(feet, inches, checker, t);
  const vis = assessment ? statusVisual(assessment.status, colors) : null;

  return (
    <Card style={styles.stack}>
      <View style={styles.sideHeader}>
        <View style={styles.flex}>
          <AppText bold>{t(`traditional.${axis}`)}</AppText>
          {hint ? (
            <AppText size={11} color={colors.muted}>
              {hint}
            </AppText>
          ) : null}
        </View>
        {touched ? (
          <PillButton
            label={t('traditional.clear')}
            accessibilityLabel={`${t(`traditional.${axis}`)} · ${t('traditional.clear')}`}
            onPress={() => onChange({ feet: '', inches: '' })}
          />
        ) : null}
      </View>

      {presets && presets.length > 0 ? (
        <View style={styles.nearbyRow}>
          {presets.map((p) => {
            const active = feet === String(p) && (inches === '' || inches === '0');
            return (
              <PillButton
                key={p}
                active={active}
                label={`${p}'`}
                accessibilityLabel={`${t(`traditional.${axis}`)} · ${p} ${t('traditional.feet')}`}
                onPress={() => {
                  hapticTap();
                  onChange({ feet: String(p), inches: '' });
                }}
              />
            );
          })}
        </View>
      ) : null}

      <View style={styles.row}>
        <MeasureField
          label={t('traditional.feet')}
          axisLabel={t(`traditional.${axis}`)}
          value={feet}
          onChange={(nextFeet) => onChange({ feet: nextFeet, inches })}
          error={errors.feet}
        />
        <MeasureField
          label={t('traditional.inches')}
          axisLabel={t(`traditional.${axis}`)}
          value={inches}
          onChange={(nextInches) => onChange({ feet, inches: nextInches })}
          error={errors.inches}
        />
      </View>

      {errors.total ? (
        <AppText size={12} color={colors.bad} accessibilityLiveRegion="polite">
          {errors.total}
        </AppText>
      ) : null}

      {assessment && vis ? (
        <>
          <View style={styles.statusRow}>
            <MaterialCommunityIcons name={vis.icon} size={18} color={vis.color} />
            <AppText bold size={14} color={vis.color} style={styles.flex}>
              {t(`traditional.${assessment.status}`)}
            </AppText>
          </View>
          {assessment.effect ? <AppText size={13}>{tr(assessment.effect)}</AppText> : null}
          {assessment.status !== 'favourable' && assessment.alternatives.length > 0 ? (
            <View style={styles.nearbyRow}>
              <AppText size={13} color={colors.muted}>
                {t('traditional.nearbyLabel')}
              </AppText>
              {assessment.alternatives.map((size) => (
                <PillButton
                  key={size}
                  label={`${size}'`}
                  accessibilityLabel={`${t(`traditional.${axis}`)} · ${size} ${t('traditional.feet')}`}
                  onPress={() => {
                    hapticTap();
                    onChange({ feet: String(size), inches: '' });
                  }}
                />
              ))}
            </View>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

export default function ManaiyadiScreen({
  route,
}: Pick<NativeStackScreenProps<VastuStackParamList, 'Manaiyadi'>, 'route'>) {
  const { t } = useTranslation('vastu');
  const { tr } = useLang();
  const { colors } = useTheme();
  const inset = useBottomInset();
  const room = route.params?.roomId;

  const [tab, setTab] = useState<ScreenTab>('check');
  const [length, setLength] = useState<SideInput>({ feet: '', inches: '' });
  const [width, setWidth] = useState<SideInput>({ feet: '', inches: '' });
  const [wallHeight, setWallHeight] = useState<SideInput>({ feet: '', inches: '' });
  const [selectedQuickFoot, setSelectedQuickFoot] = useState<number>(16);
  const [tableScope, setTableScope] = useState<TableScope>('floor');
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [tableQuery, setTableQuery] = useState('');
  const [expandedFeet, setExpandedFeet] = useState<number | null>(null);
  const [shareText, setShareText] = useState<string | null>(null);

  const lEval = evaluateMeasure(length.feet, length.inches, checkFloorSize, t);
  const wEval = evaluateMeasure(width.feet, width.inches, checkFloorSize, t);
  const hEval = evaluateMeasure(wallHeight.feet, wallHeight.inches, checkWallHeight, t);

  const bothValid =
    lEval.assessment !== null && wEval.assessment !== null && lEval.value !== null && wEval.value !== null;
  const bothGood =
    bothValid && lEval.assessment!.status === 'favourable' && wEval.assessment!.status === 'favourable';
  const area = bothValid ? Math.round(lEval.value! * wEval.value! * 10) / 10 : null;
  const yogaHit = bothValid ? matchYogaDimension(lEval.value!, wEval.value!) : null;
  const suggestedYoga = bothValid && !yogaHit ? nearestYogaDimension(lEval.value!, wEval.value!) : null;

  const quickEntry = useMemo(
    () => MANAIYADI_FLOOR_TABLE.find((e) => e.feet === selectedQuickFoot) ?? MANAIYADI_FLOOR_TABLE[0],
    [selectedQuickFoot],
  );

  const activeTable = tableScope === 'floor' ? MANAIYADI_FLOOR_TABLE : MANAIYADI_WALL_HEIGHT_TABLE;
  const counts = useMemo(() => {
    let fav = 0;
    let mix = 0;
    let avoid = 0;
    for (const row of activeTable) {
      if (row.status === 'favourable') fav++;
      else if (row.status === 'mixed') mix++;
      else avoid++;
    }
    return { all: activeTable.length, favourable: fav, mixed: mix, unfavourable: avoid };
  }, [activeTable]);

  const filteredRows = useMemo(() => {
    const q = tableQuery.trim();
    return activeTable.filter((row) => {
      if (ratingFilter !== 'all' && row.status !== ratingFilter) return false;
      if (q && !String(row.feet).includes(q)) return false;
      return true;
    });
  }, [activeTable, ratingFilter, tableQuery]);

  const applyYoga = (w: number, l: number) => {
    hapticSuccess();
    setWidth({ feet: String(w), inches: '' });
    setLength({ feet: String(l), inches: '' });
    setTab('check');
  };

  const shareCheck = async () => {
    if (!bothValid || area === null) return;
    const fmt = (s: SideInput) => (s.inches && s.inches !== '0' ? `${s.feet}' ${s.inches}"` : `${s.feet}'`);
    const lines = [
      `📐 ${t('traditional.manaiyadi')}${room ? ` · ${tr(ROOM_BY_ID[room].name)}` : ''}`,
      `${t('traditional.length')}: ${fmt(length)} — ${t(`traditional.${lEval.assessment!.status}`)}`,
      `${t('traditional.width')}: ${fmt(width)} — ${t(`traditional.${wEval.assessment!.status}`)}`,
      ...(hEval.assessment
        ? [`${t('traditional.wallHeight')}: ${fmt(wallHeight)} — ${t(`traditional.${hEval.assessment.status}`)}`]
        : []),
      t('traditional.area', { sqft: area }),
      ...(yogaHit ? [`✨ ${t('traditional.yogaMatch')} (${yogaHit.width}' × ${yogaHit.length}' · ${tr(yogaHit.use)})`] : []),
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
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: inset }]}
    >
      {room && <AppText bold>{tr(ROOM_BY_ID[room].name)}</AppText>}

      <Segmented<ScreenTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'check', label: t('traditional.tabs.check') },
          { value: 'yoga', label: t('traditional.tabs.yoga') },
          { value: 'tables', label: t('traditional.tabs.tables') },
        ]}
      />

      {tab === 'check' ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <AppText size={13} color={colors.muted} style={{ flex: 1 }}>
              {t('traditional.measureHint')}
            </AppText>
            <InfoNote topic="measure" />
          </View>

          <DimensionCard axis="length" value={length} onChange={setLength} checker={checkFloorSize} />
          <DimensionCard axis="width" value={width} onChange={setWidth} checker={checkFloorSize} />

          {bothValid && area !== null ? (
            <Card variant="tinted" style={styles.stack}>
              <View style={styles.sideHeader}>
                <View style={[styles.statusRow, styles.flex]}>
                  <MaterialCommunityIcons
                    name={yogaHit ? 'star-circle' : bothGood ? 'check-circle-outline' : 'alert-circle-outline'}
                    size={20}
                    color={yogaHit ? colors.primary : bothGood ? colors.good : colors.ok}
                  />
                  <AppText bold color={colors.primaryDark} style={styles.flex}>
                    {t('traditional.summaryTitle')}
                  </AppText>
                </View>
                <PillButton
                  icon="share-variant-outline"
                  label={t('traditional.share')}
                  onPress={() => void shareCheck()}
                />
              </View>

              <AppText bold size={16} color={colors.primaryDark}>
                {t('traditional.area', { sqft: area })}
              </AppText>

              {yogaHit ? (
                <View style={[styles.yogaBanner, { backgroundColor: colors.primaryBg, borderColor: colors.primary + '44' }]}>
                  <MaterialCommunityIcons name="creation" size={16} color={colors.primary} />
                  <View style={styles.flex}>
                    <AppText bold size={13} color={colors.primaryDark}>
                      {t('traditional.yogaMatch')}
                    </AppText>
                    <AppText size={12} color={colors.muted}>
                      {yogaHit.width}&apos; × {yogaHit.length}&apos; · {tr(yogaHit.use)}
                    </AppText>
                  </View>
                </View>
              ) : (
                <AppText size={13} color={bothGood ? colors.good : colors.ok}>
                  {t(bothGood ? 'traditional.bothFavourable' : 'traditional.oneOrMoreAdjust')}
                </AppText>
              )}

              {hEval.assessment ? (
                <AppText size={12} color={statusVisual(hEval.assessment.status, colors).color}>
                  {t('traditional.wallHeight')}: {t(`traditional.${hEval.assessment.status}`)}
                </AppText>
              ) : null}

              {suggestedYoga ? (
                <View style={styles.nearbyRow}>
                  <AppText size={12} color={colors.muted}>
                    {t('traditional.nearestYoga')}
                  </AppText>
                  <PillButton
                    label={`${suggestedYoga.width}' × ${suggestedYoga.length}'`}
                    onPress={() => applyYoga(suggestedYoga.width, suggestedYoga.length)}
                  />
                </View>
              ) : null}
            </Card>
          ) : null}

          <DimensionCard
            axis="wallHeight"
            value={wallHeight}
            onChange={setWallHeight}
            checker={checkWallHeight}
            presets={COMMON_HEIGHTS}
            hint={t('traditional.wallHeightHint')}
          />

          {(length.feet === '59' || width.feet === '59') ? (
            <AppText size={12} color={colors.muted}>
              {t('traditional.mixedYogaNote')}
            </AppText>
          ) : null}
          <ExpandableSection
            title={t('traditional.guidelines')}
            accessibilityLabel={t('traditional.guidelinesTitle')}
            icon="book-open-variant"
            defaultOpen={false}
            color={colors.primaryDark}
            bg={colors.surface}
          >
            <Card style={styles.stack}>
              {MANAIYADI_GUIDELINES.map((g) => (
                <View key={g.id} style={styles.guideRow}>
                  <MaterialCommunityIcons name={g.icon} size={18} color={colors.primary} style={{ marginTop: 2 }} />
                  <View style={styles.flex}>
                    <AppText bold size={13} color={colors.primaryDark}>
                      {tr(g.title)}
                    </AppText>
                    <AppText size={12} color={colors.muted}>
                      {tr(g.body)}
                    </AppText>
                  </View>
                </View>
              ))}
            </Card>
          </ExpandableSection>
        </>
      ) : tab === 'yoga' ? (
        <>
          <Card variant="tinted" style={styles.stack}>
            <SectionHeader icon="creation" title={t('traditional.yogaTitle')} />
            <AppText size={13} color={colors.muted}>
              {t('traditional.yogaSubtitle')}
            </AppText>
          </Card>

          <View style={styles.yogaGrid}>
            {YOGA_DIMENSIONS.map((y) => {
              const sqft = y.width * y.length;
              return (
                <Pressable
                  key={`${y.width}x${y.length}`}
                  accessibilityRole="button"
                  onPress={() => applyYoga(y.width, y.length)}
                  style={({ pressed }) => [styles.yogaCell, pressed && { opacity: 0.85 }]}
                >
                  <Card style={styles.yogaCard}>
                    <View style={styles.sideHeader}>
                      <AppText bold size={16} color={colors.primaryDark}>
                        {y.width}&apos; × {y.length}&apos;
                      </AppText>
                      <Chip label={`${sqft} ${t('traditional.sqftShort')}`} color={colors.good} />
                    </View>
                    <AppText size={12} color={colors.muted}>
                      {tr(y.use)}
                    </AppText>
                    <AppText size={11} bold color={colors.primary} accessibilityLabel={t('traditional.tapToCheck')}>
                      {t('traditional.checkSize')}
                    </AppText>
                  </Card>
                </Pressable>
              );
            })}
          </View>

          <Card style={styles.stack}>
            <SectionHeader icon="floor-plan" title={t('traditional.roomRecsTitle')} />
            <AppText size={12} color={colors.muted}>
              {t('traditional.roomRecsHint')}
            </AppText>
            {ROOM_SIZE_RECOMMENDATIONS.map((rec, idx) => (
              <View key={rec.id} style={[styles.roomRecRow, idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                <MaterialCommunityIcons name={rec.icon} size={18} color={colors.primary} style={{ marginTop: 2 }} />
                <View style={styles.flex}>
                  <AppText bold size={13} color={colors.primaryDark}>
                    {tr(rec.room)}
                  </AppText>
                  <AppText size={12} color={colors.muted}>
                    {tr(rec.benefit)}
                  </AppText>
                  <View style={[styles.nearbyRow, { marginTop: 4 }]}>
                    {rec.sizes.map((sz) => (
                      <PillButton
                        key={`${sz.width}x${sz.length}`}
                        label={`${sz.width}' × ${sz.length}'`}
                        accessibilityLabel={`${tr(rec.room)} · ${sz.width}' × ${sz.length}'`}
                        onPress={() => applyYoga(sz.width, sz.length)}
                      />
                    ))}
                  </View>
                </View>
              </View>
            ))}
          </Card>

          <Card style={styles.stack}>
            <SectionHeader icon="check-all" title={t('traditional.quickRefTitle')} />

            <View style={[styles.quickPreview, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.sideHeader}>
                <AppText bold size={15} color={colors.good}>
                  {quickEntry.feet} {t('traditional.feet')}
                </AppText>
                <View style={styles.nearbyRow}>
                  <PillButton
                    label={t('traditional.useAsLength')}
                    onPress={() => {
                      hapticTap();
                      setLength({ feet: String(quickEntry.feet), inches: '' });
                      setTab('check');
                    }}
                  />
                  <PillButton
                    label={t('traditional.useAsWidth')}
                    onPress={() => {
                      hapticTap();
                      setWidth({ feet: String(quickEntry.feet), inches: '' });
                      setTab('check');
                    }}
                  />
                </View>
              </View>
              <AppText size={13}>{tr(quickEntry.effect)}</AppText>
            </View>

            <View style={styles.quickGrid}>
              {FAVOURABLE_FLOOR_FEET.map((n) => {
                const active = n === selectedQuickFoot;
                return (
                  <Pressable
                    key={n}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticTap();
                      setSelectedQuickFoot(n);
                    }}
                    style={[
                      styles.numPill,
                      active
                        ? { backgroundColor: colors.good, borderColor: colors.good }
                        : { backgroundColor: colors.goodBg, borderColor: colors.good + '55' },
                    ]}
                  >
                    <AppText size={12} bold color={active ? '#fff' : colors.good} center>
                      {n}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </Card>
          <AppText size={12} color={colors.muted}>
            {t('traditional.mixedYogaNote')}
          </AppText>
        </>
      ) : (
        <>
          <Segmented<TableScope>
            value={tableScope}
            onChange={(next) => {
              setTableScope(next);
              setRatingFilter('all');
              setTableQuery('');
              setExpandedFeet(null);
            }}
            options={[
              { value: 'floor', label: t('traditional.tableFloor') },
              { value: 'height', label: t('traditional.tableHeight') },
            ]}
          />

          <View style={styles.nearbyRow}>
            {(
              [
                { id: 'all', label: `${t('traditional.filterAll')} (${counts.all})`, color: colors.primary },
                { id: 'favourable', label: `${t('traditional.filterFavourable')} (${counts.favourable})`, color: colors.good },
                { id: 'mixed', label: `${t('traditional.filterMixed')} (${counts.mixed})`, color: colors.ok },
                { id: 'unfavourable', label: `${t('traditional.filterAvoid')} (${counts.unfavourable})`, color: colors.bad },
              ] as const
            ).map((pill) => {
              const active = ratingFilter === pill.id;
              return (
                <Pressable
                  key={pill.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    setRatingFilter(pill.id);
                  }}
                >
                  <Chip label={pill.label} color={pill.color} variant={active ? 'solid' : 'soft'} />
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.searchRow, { borderColor: colors.border, backgroundColor: colors.card }]}>
            <MaterialCommunityIcons name="magnify" size={18} color={colors.muted} />
            <TextInput
              value={tableQuery}
              onChangeText={(txt) => setTableQuery(txt.replace(NON_DIGITS, ''))}
              keyboardType="number-pad"
              placeholder={t('traditional.searchFeet')}
              placeholderTextColor={colors.muted}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {tableQuery ? (
              <Pressable onPress={() => setTableQuery('')} hitSlop={8}>
                <MaterialCommunityIcons name="close-circle" size={18} color={colors.muted} />
              </Pressable>
            ) : null}
          </View>

          <Card style={styles.tableCard}>
            {filteredRows.map((row, idx) => {
              const vis = statusVisual(row.status, colors);
              const expanded = expandedFeet === row.feet;
              const rating = t(`traditional.shortStatus.${row.status}`);
              return (
                <View key={row.feet} style={idx > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${row.feet} ${t('traditional.feet')}, ${rating}`}
                    aria-expanded={expanded}
                    onPress={() => setExpandedFeet((current) => current === row.feet ? null : row.feet)}
                    style={({ pressed }) => [styles.tableRow, pressed && { backgroundColor: colors.surface }]}
                  >
                    <View style={[styles.footBadge, { backgroundColor: vis.color + '16', borderColor: vis.color + '55' }]}>
                      <AppText bold size={14} color={vis.color} center>
                        {row.feet}&apos;
                      </AppText>
                    </View>
                    <AppText bold size={13} color={vis.color} style={styles.flex}>
                      {rating}
                    </AppText>
                    <MaterialCommunityIcons name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={colors.muted} />
                  </Pressable>
                  {expanded && (
                    <View style={styles.tableDetail}>
                      <AppText size={13} color={colors.text}>
                        {tr(row.effect)}
                      </AppText>
                      {tableScope === 'floor' && row.feet === 59 ? (
                        <AppText size={12} color={colors.muted} style={{ marginTop: 6 }}>
                          {t('traditional.mixedYogaNote')}
                        </AppText>
                      ) : null}
                    </View>
                  )}
                </View>
              );
            })}
          </Card>
        </>
      )}

      <AppText size={12} color={colors.muted}>
        {t('traditional.measureSource')}
      </AppText>

      {shareText !== null && (
        <ShareTextSheet
          title={t('traditional.copyTitle')}
          text={shareText}
          onClose={() => setShareText(null)}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  stack: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1, gap: 2 },
  sideHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  nearbyRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 46,
    paddingHorizontal: 10,
  },
  inputError: { borderWidth: 1.5 },
  yogaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
  },
  guideRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  roomRecRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingTop: spacing.xs },
  yogaGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  yogaCell: { width: '50%', padding: spacing.xs },
  yogaCard: { gap: 6, flexGrow: 1, justifyContent: 'space-between' },
  quickPreview: {
    borderRadius: 12,
    padding: spacing.sm,
    gap: 6,
    borderWidth: 1,
  },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  numPill: {
    minWidth: 40,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    minHeight: 44,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 8 },
  tableCard: { padding: 0, overflow: 'hidden' },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm + 2, minHeight: 48 },
  tableDetail: { paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  footBadge: {
    width: 46,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
