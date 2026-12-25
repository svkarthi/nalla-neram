import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import InfoNote from '@core/components/InfoNote';
import { AppText, Card, Chip, Segmented, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticTap } from '@core/utils/haptics';
import {
  FACING_ORDER,
  FACING_WALLS,
  type EntrancePada,
  type EntranceVerdict,
  type FacingDirection,
} from '../data/entrances';
import { ZONE_BY_ID } from '../data/zones';
import type { VastuStackParamList } from '../navigation/types';

type Props = Partial<Pick<NativeStackScreenProps<VastuStackParamList, 'EntranceFinder'>, 'route'>>;

const VERDICT_ICON: Record<EntranceVerdict, 'check-circle-outline' | 'alert-outline' | 'close-circle-outline'> = {
  ucham: 'check-circle-outline',
  caution: 'alert-outline',
  neecham: 'close-circle-outline',
};

export default function EntranceFinderScreen({ route }: Props = {}) {
  const { t } = useTranslation('vastu');
  const { tr } = useLang();
  const { colors } = useTheme();
  const VERDICT_COLOR: Record<EntranceVerdict, string> = {
    ucham: colors.good,
    caution: colors.ok,
    neecham: colors.bad,
  };
  const VERDICT_BG: Record<EntranceVerdict, string> = {
    ucham: colors.goodBg,
    caution: colors.okBg,
    neecham: colors.badBg,
  };
  const bottomInset = useBottomInset();

  const initialFacing: FacingDirection = route?.params?.facing ?? 'E';
  const [facing, setFacing] = useState<FacingDirection>(initialFacing);
  const wall = FACING_WALLS[facing];
  const defaultCode = wall.padas.find((p) => p.verdict === 'ucham')?.code ?? wall.padas[0].code;
  const [selectedCode, setSelectedCode] = useState<string>(defaultCode);

  const selected: EntrancePada =
    wall.padas.find((p) => p.code === selectedCode) ??
    wall.padas.find((p) => p.verdict === 'ucham') ??
    wall.padas[0];

  const handleFacingChange = (next: FacingDirection) => {
    setFacing(next);
    const nextWall = FACING_WALLS[next];
    setSelectedCode(nextWall.padas.find((p) => p.verdict === 'ucham')?.code ?? nextWall.padas[0].code);
  };

  const fromName = tr(ZONE_BY_ID[wall.fromZone].name);
  const toName = tr(ZONE_BY_ID[wall.toZone].name);

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <AppText size={13} color={colors.muted} style={{ flex: 1 }}>
          {t('entrance.subtitle')}
        </AppText>
        <InfoNote title={t('entrance.infoTitle')} text={t('entrance.infoText')} />
      </View>

      <Segmented<FacingDirection>
        value={facing}
        onChange={handleFacingChange}
        options={FACING_ORDER.map((dir) => ({ value: dir, label: tr(FACING_WALLS[dir].label) }))}
      />

      <Card style={styles.wallCard}>
        <AppText bold size={16} color={colors.primaryDark} center>
          {t('entrance.wallLabel', { dir: tr(wall.label), from: fromName, to: toName })}
        </AppText>
        <AppText size={12} color={colors.muted} center>
          {tr(wall.summary)}
        </AppText>

        <View style={styles.cornerRow}>
          <AppText size={11} bold color={colors.muted}>
            {fromName}
          </AppText>
          <MaterialCommunityIcons name="arrow-right" size={14} color={colors.muted} />
          <AppText size={11} bold color={colors.muted}>
            {toName}
          </AppText>
        </View>

        <View style={styles.wallBar}>
          {wall.padas.map((pada) => {
            const active = selected.code === pada.code;
            const fg = VERDICT_COLOR[pada.verdict];
            const bg = VERDICT_BG[pada.verdict];
            return (
              <Pressable
                key={pada.code}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${pada.code} · ${tr(pada.name)} · ${t(`entrance.verdict.${pada.verdict}`)}`}
                onPress={() => {
                  hapticTap();
                  setSelectedCode(pada.code);
                }}
                style={({ pressed }) => [
                  styles.cell,
                  { backgroundColor: active ? fg : bg, borderColor: active ? colors.primaryDark : fg },
                  active && styles.cellActive,
                  pressed && !active && { opacity: 0.78 },
                ]}
              >
                {pada.verdict === 'ucham' ? (
                  <MaterialCommunityIcons
                    name="door-open"
                    size={16}
                    color={active ? '#fff' : fg}
                  />
                ) : (
                  <View style={[styles.dot, { backgroundColor: active ? '#fff' : fg }]} />
                )}
                <AppText size={11} bold color={active ? '#fff' : fg} center>
                  {pada.code}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.legend}>
          {(['ucham', 'caution', 'neecham'] as const).map((v) => (
            <View key={v} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: VERDICT_COLOR[v] }]} />
              <AppText size={11} color={colors.muted}>
                {t(`entrance.verdict.${v}`)}
              </AppText>
            </View>
          ))}
        </View>

        <AppText size={11} color={colors.muted} center>
          {t('entrance.wallHint')}
        </AppText>
      </Card>

      <Card
        style={[
          styles.detailCard,
          { borderColor: VERDICT_COLOR[selected.verdict], borderWidth: 1.5, backgroundColor: VERDICT_BG[selected.verdict] },
        ]}
      >
        <View style={styles.detailHead}>
          <MaterialCommunityIcons
            name={VERDICT_ICON[selected.verdict]}
            size={22}
            color={VERDICT_COLOR[selected.verdict]}
          />
          <View style={styles.flex}>
            <AppText bold size={17} color={colors.primaryDark}>
              {selected.code} · {tr(selected.name)}
            </AppText>
          </View>
          <Chip label={t(`entrance.verdict.${selected.verdict}`)} color={VERDICT_COLOR[selected.verdict]} style={styles.noMargin} />
        </View>
        <AppText size={14} color={colors.text}>
          {tr(selected.note)}
        </AppText>
      </Card>

      <AppText bold size={16} color={colors.primaryDark}>
        {t('entrance.allPositions')}
      </AppText>
      <Card style={styles.listCard}>
        {wall.padas.map((pada, idx) => {
          const active = selected.code === pada.code;
          const fg = VERDICT_COLOR[pada.verdict];
          return (
            <Pressable
              key={pada.code}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                hapticTap();
                setSelectedCode(pada.code);
              }}
              style={({ pressed }) => [
                styles.listRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                active && { backgroundColor: colors.surface },
                pressed && !active && { opacity: 0.72 },
              ]}
            >
              <View style={[styles.codeBadge, { backgroundColor: VERDICT_BG[pada.verdict], borderColor: fg }]}>
                <AppText bold size={12} color={fg}>
                  {pada.code}
                </AppText>
              </View>
              <View style={styles.flex}>
                <AppText bold={active || pada.verdict === 'ucham'} size={14} color={colors.primaryDark}>
                  {tr(pada.name)}
                </AppText>
                <AppText size={12} color={colors.muted}>
                  {tr(pada.note)}
                </AppText>
              </View>
              <Chip label={t(`entrance.verdict.${pada.verdict}`)} color={fg} style={styles.noMargin} />
            </Pressable>
          );
        })}
      </Card>

      <AppText size={12} color={colors.muted}>
        {t('entrance.disclaimer')}
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  wallCard: { gap: spacing.sm },
  cornerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginTop: 4,
  },
  wallBar: {
    flexDirection: 'row',
    gap: 4,
  },
  cell: {
    flex: 1,
    minHeight: 58,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 6,
    paddingHorizontal: 1,
  },
  cellActive: {
    transform: [{ scale: 1.03 }],
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  detailCard: { gap: spacing.xs + 2 },
  detailHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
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
    width: 40,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  noMargin: { marginRight: 0, marginBottom: 0 },
});
