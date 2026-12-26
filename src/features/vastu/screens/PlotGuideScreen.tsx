import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import InfoNote from '@core/components/InfoNote';
import { AppText, Card, Chip, Segmented, useBottomInset } from '@core/components/ui';
import { useContentDimensions } from '@core/hooks/useContentDimensions';
import { useLang } from '@core/hooks/useLang';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticTap } from '@core/utils/haptics';
import {
  PLOT_SHAPES,
  VEEDHI_SHOOLA,
  type PlotShape,
  type PlotShapeId,
  type PlotVerdict,
  type VeedhiId,
  type VeedhiShoola,
} from '../data/plot';

type TabMode = 'shapes' | 'veedhi';

function ShapeGraphic({ shape, size }: { shape: PlotShape; size: number }) {
  const { colors } = useTheme();
  const fg = shape.verdict === 'ideal' ? colors.good : shape.verdict === 'caution' ? colors.ok : colors.bad;
  const bg = shape.verdict === 'ideal' ? colors.goodBg : shape.verdict === 'caution' ? colors.okBg : colors.badBg;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Polygon
        points={shape.points}
        fill={bg}
        stroke={fg}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {shape.buildRect ? (
        <Rect
          x={shape.buildRect.x}
          y={shape.buildRect.y}
          width={shape.buildRect.width}
          height={shape.buildRect.height}
          fill="none"
          stroke={colors.primaryDark}
          strokeWidth={1.6}
          strokeDasharray="4,3"
          opacity={0.7}
        />
      ) : null}
    </Svg>
  );
}

export default function PlotGuideScreen() {
  const { t } = useTranslation('vastu');
  const { tr } = useLang();
  const { colors, isDark } = useTheme();
  const PLOT_COLOR: Record<PlotVerdict, string> = {
    ideal: colors.good,
    caution: colors.ok,
    avoid: colors.bad,
  };
  const PLOT_BG: Record<PlotVerdict, string> = {
    ideal: colors.goodBg,
    caution: colors.okBg,
    avoid: colors.badBg,
  };
  const bottomInset = useBottomInset();
  const { width } = useContentDimensions();

  const [tab, setTab] = useState<TabMode>('shapes');
  const [shapeId, setShapeId] = useState<PlotShapeId>('square');
  const [veedhiId, setVeedhiId] = useState<VeedhiId>('NNE');

  const selectedShape = PLOT_SHAPES.find((s) => s.id === shapeId) ?? PLOT_SHAPES[0];
  const selectedVeedhi = VEEDHI_SHOOLA.find((v) => v.id === veedhiId) ?? VEEDHI_SHOOLA[0];

  const colWidth = width >= 640 ? '33.333%' : '50%';
  const diagramSize = Math.min(width - spacing.md * 4, 280);

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <Segmented<TabMode>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'shapes', label: t('plot.shape'), accessibilityLabel: t('plot.shapesTab') },
          { value: 'veedhi', label: t('plot.veedhiTab') },
        ]}
      />

      {tab === 'shapes' ? (
        <>
          <AppText size={13} color={colors.muted}>
            {t('plot.shapesHint')}
          </AppText>

          <Card
            style={[
              styles.detailCard,
              {
                borderColor: PLOT_COLOR[selectedShape.verdict],
                borderWidth: 1.5,
                backgroundColor: PLOT_BG[selectedShape.verdict],
              },
            ]}
          >
            <View style={styles.detailRow}>
              <View style={[styles.previewBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <ShapeGraphic shape={selectedShape} size={84} />
              </View>
              <View style={styles.flex}>
                <AppText bold size={17} color={colors.primaryDark}>
                  {tr(selectedShape.name)}
                </AppText>
                <Chip
                  label={t(`plot.verdict.${selectedShape.verdict}`)}
                  color={PLOT_COLOR[selectedShape.verdict]}
                  style={styles.selfStart}
                />
              </View>
            </View>
            <AppText size={14} color={colors.text}>
              {tr(selectedShape.about)}
            </AppText>
            <View style={[styles.tipBox, { backgroundColor: isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.72)' }]}>
              <AppText bold size={12} color={colors.primaryDark}>
                {t('plot.tipLabel')}
              </AppText>
              <AppText size={13} color={colors.muted}>
                {tr(selectedShape.tip)}
              </AppText>
            </View>
            {selectedShape.buildRect ? (
              <AppText size={11} color={colors.muted}>
                {t('plot.buildNote')}
              </AppText>
            ) : null}
          </Card>

          <View style={styles.grid}>
            {PLOT_SHAPES.map((shape) => {
              const active = shape.id === selectedShape.id;
              const fg = PLOT_COLOR[shape.verdict];
              return (
                <Pressable
                  key={shape.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${tr(shape.name)} · ${t(`plot.verdict.${shape.verdict}`)}`}
                  onPress={() => {
                    hapticTap();
                    setShapeId(shape.id);
                  }}
                  style={({ pressed }) => [
                    styles.cellWrap,
                    { width: colWidth },
                    pressed && !active && { opacity: 0.8 },
                  ]}
                >
                  <Card style={[styles.shapeCell, active && { borderColor: fg, borderWidth: 2 }]}>
                    <ShapeGraphic shape={shape} size={56} />
                    <AppText bold size={12} color={colors.primaryDark} center numberOfLines={2}>
                      {tr(shape.name)}
                    </AppText>
                    <Chip label={t(`plot.verdict.${shape.verdict}`)} color={fg} style={styles.noMargin} />
                  </Card>
                </Pressable>
              );
            })}
          </View>
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <AppText size={13} color={colors.muted} style={{ flex: 1 }}>
              {t('plot.veedhiHint')}
            </AppText>
            <InfoNote topic="road" />
          </View>

          <Card style={styles.diagramCard}>
            <View style={styles.compassRow}>
              <AppText bold size={12} color={colors.primaryDark}>
                {t('plot.north')} (N)
              </AppText>
            </View>
            <View style={styles.diagramMid}>
              <AppText bold size={12} color={colors.primaryDark}>
                {t('plot.west')}
              </AppText>
              <Svg width={diagramSize} height={diagramSize} viewBox="0 0 240 240">
                {/* Central Plot Box */}
                <Rect
                  x={72}
                  y={72}
                  width={96}
                  height={96}
                  rx={6}
                  fill={colors.surface}
                  stroke={colors.primaryDark}
                  strokeWidth={2.5}
                />
                <SvgText
                  x={120}
                  y={125}
                  fontSize={13}
                  fontWeight="bold"
                  fill={colors.primaryDark}
                  textAnchor="middle"
                >
                  {t('plot.plotBoxLabel')}
                </SvgText>

                {/* All 8 Veedhi Shoola road stubs */}
                {VEEDHI_SHOOLA.map((v: VeedhiShoola) => {
                  const active = v.id === selectedVeedhi.id;
                  const stroke = v.verdict === 'good' ? colors.good : colors.bad;
                  return (
                    <G
                      key={v.id}
                      accessible
                      accessibilityLabel={`${v.id} · ${tr(v.name)} · ${t(`plot.verdict.${v.verdict}`)}`}
                      onPress={() => {
                        hapticTap();
                        setVeedhiId(v.id);
                      }}
                    >
                      {/* Wider invisible hit area for easy touch */}
                      <Line
                        x1={v.road.x1}
                        y1={v.road.y1}
                        x2={v.road.x2}
                        y2={v.road.y2}
                        stroke="transparent"
                        strokeWidth={22}
                      />
                      <Line
                        x1={v.road.x1}
                        y1={v.road.y1}
                        x2={v.road.x2}
                        y2={v.road.y2}
                        stroke={stroke}
                        strokeWidth={active ? 12 : 7}
                        strokeLinecap="round"
                        opacity={active ? 1 : 0.6}
                      />
                      <SvgText
                        x={v.labelPos.x}
                        y={v.labelPos.y}
                        fontSize={active ? 11 : 10}
                        fontWeight="bold"
                        fill={active ? colors.primaryDark : stroke}
                        textAnchor="middle"
                      >
                        {v.id}
                      </SvgText>
                    </G>
                  );
                })}
              </Svg>
              <AppText bold size={12} color={colors.primaryDark}>
                {t('plot.east')}
              </AppText>
            </View>
            <View style={styles.compassRow}>
              <AppText bold size={12} color={colors.primaryDark}>
                {t('plot.south')} (S)
              </AppText>
            </View>

            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors.good }]} />
                <AppText size={11} color={colors.muted}>
                  {t('plot.verdict.good')} (NNE, ENE, SSE, WNW)
                </AppText>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors.bad }]} />
                <AppText size={11} color={colors.muted}>
                  {t('plot.verdict.avoid')} (ESE, SSW, WSW, NNW)
                </AppText>
              </View>
            </View>
          </Card>

          <Card
            style={[
              styles.detailCard,
              {
                borderColor: selectedVeedhi.verdict === 'good' ? colors.good : colors.bad,
                borderWidth: 1.5,
                backgroundColor: selectedVeedhi.verdict === 'good' ? colors.goodBg : colors.badBg,
              },
            ]}
          >
            <View style={styles.detailHead}>
              <MaterialCommunityIcons
                name={selectedVeedhi.verdict === 'good' ? 'check-circle-outline' : 'alert-circle-outline'}
                size={22}
                color={selectedVeedhi.verdict === 'good' ? colors.good : colors.bad}
              />
              <AppText bold size={16} color={colors.primaryDark} style={styles.flex}>
                {selectedVeedhi.id} · {tr(selectedVeedhi.name)}
              </AppText>
              <Chip
                label={t(`plot.verdict.${selectedVeedhi.verdict}`)}
                color={selectedVeedhi.verdict === 'good' ? colors.good : colors.bad}
                style={styles.noMargin}
              />
            </View>
            <AppText size={14} color={colors.text}>
              {tr(selectedVeedhi.about)}
            </AppText>
            <View style={[styles.tipBox, { backgroundColor: isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.72)' }]}>
              <AppText bold size={12} color={colors.primaryDark}>
                {t('plot.tipLabel')}
              </AppText>
              <AppText size={13} color={colors.muted}>
                {tr(selectedVeedhi.tip)}
              </AppText>
            </View>
          </Card>

          <AppText bold size={16} color={colors.primaryDark}>
            {t('plot.allRoads')}
          </AppText>
          <Card style={styles.listCard}>
            {VEEDHI_SHOOLA.map((v, idx) => {
              const active = v.id === selectedVeedhi.id;
              const fg = v.verdict === 'good' ? colors.good : colors.bad;
              const bg = v.verdict === 'good' ? colors.goodBg : colors.badBg;
              return (
                <Pressable
                  key={v.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    setVeedhiId(v.id);
                  }}
                  style={({ pressed }) => [
                    styles.listRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                    active && { backgroundColor: colors.surface },
                    pressed && !active && { opacity: 0.72 },
                  ]}
                >
                  <View style={[styles.codeBadge, { backgroundColor: bg, borderColor: fg }]}>
                    <AppText bold size={11} color={fg}>
                      {v.id}
                    </AppText>
                  </View>
                  <AppText bold={active} size={13} color={colors.primaryDark} style={styles.flex}>
                    {tr(v.name)}
                  </AppText>
                  <Chip label={t(`plot.verdict.${v.verdict}`)} color={fg} style={styles.noMargin} />
                </Pressable>
              );
            })}
          </Card>
        </>
      )}

      <AppText size={12} color={colors.muted}>
        {t('plot.disclaimer')}
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  detailCard: { gap: spacing.sm },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  detailHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  previewBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
  },
  tipBox: {
    borderRadius: 10,
    padding: spacing.sm,
    gap: 2,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  cellWrap: { padding: spacing.xs },
  shapeCell: { alignItems: 'center', gap: 6, minHeight: 146, justifyContent: 'space-between', padding: spacing.sm },
  diagramCard: { alignItems: 'center', gap: spacing.xs },
  compassRow: { alignItems: 'center' },
  diagramMid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  listCard: { paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: 10,
  },
  codeBadge: {
    width: 44,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  selfStart: { alignSelf: 'flex-start', marginRight: 0, marginBottom: 0, marginTop: 4 },
  noMargin: { marginRight: 0, marginBottom: 0 },
});
