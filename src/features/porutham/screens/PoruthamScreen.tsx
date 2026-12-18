import type { RootStackParamList } from '@core/navigation/types';
import ExpandableSection from '@core/components/ExpandableSection';
import type { RouteProp } from '@react-navigation/native';
import WeddingPlanner, { useWeddingDraft } from './WeddingPlanner';
import { labels } from '../weddingLabels';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NAKSHATRAS, RASHIS } from '@core/astro/names';
import BottomSheet from '@core/components/BottomSheet';
import ScoreRing from '@core/components/ScoreRing';
import { AppText, Button, Card, Chip, IconBadge, Segmented, SectionHeader, useBottomInset, type IconName } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { colors, spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  evaluatePorutham,
  findMatchingStars,
  PORUTHAM_NAMES,
  rashisForNakshatra,
  type MatchStatus,
} from '../logic';

const STATUS_COLOR: Record<MatchStatus, string> = {
  good: colors.good,
  moderate: colors.ok,
  bad: colors.bad,
};

function PersonPicker({
  title,
  icon,
  tint,
  tintBg,
  nakshatra,
  rashi,
  onSelectNakshatra,
  onSelectRashi,
}: {
  title: string;
  icon: IconName;
  tint: string;
  tintBg: string;
  nakshatra: number;
  rashi: number;
  onSelectNakshatra: (n: number) => void;
  onSelectRashi: (r: number) => void;
}) {
  const { t } = useTranslation('porutham');
  const { tr } = useLang();
  const [open, setOpen] = useState(false);
  const possibleRashis = nakshatra < 0 ? [] : rashisForNakshatra(nakshatra);

  return (
    <>
      <Card style={styles.gap}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            hapticTap();
            setOpen(true);
          }}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.78 }]}
        >
          <IconBadge icon={icon} color={tint} bg={tintBg} size={42} />
          <View style={styles.flex}>
            <AppText bold color={colors.primaryDark}>
              {title}
            </AppText>
            <AppText size={13} color={colors.muted}>
              {nakshatra < 0 ? t('chooseStar') : `${tr(NAKSHATRAS[nakshatra])} · ${rashi < 0 ? tr(labels.chooseRasi) : tr(RASHIS[rashi])}`}
            </AppText>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={tint} />
        </Pressable>

        {possibleRashis.length > 1 ? (
          <View style={styles.rashiRow}>
            <AppText size={11} bold color={colors.muted}>
              {t('rashi')}:
            </AppText>
            <View style={styles.wrap}>
              {possibleRashis.map((r) => (
                <Pressable
                  key={r}
                  accessibilityRole="button"
                  accessibilityState={{ selected: rashi === r }}
                  onPress={() => {
                    hapticTap();
                    onSelectRashi(r);
                  }}
                >
                  <Chip
                    label={tr(RASHIS[r])}
                    color={rashi === r ? tint : colors.neutral}
                    style={rashi === r ? { backgroundColor: tint, borderColor: tint } : undefined}
                    textStyle={rashi === r ? styles.chipOnText : undefined}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </Card>

      <BottomSheet
        visible={open}
        title={`${title} — ${t('chooseStar')}`}
        onClose={() => setOpen(false)}
        maxHeight="78%"
      >
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetGrid}>
          {NAKSHATRAS.map((n, i) => {
            const active = nakshatra === i;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  hapticTap();
                  onSelectNakshatra(i);
                  const signs = rashisForNakshatra(i);
                  onSelectRashi(signs.length === 1 ? signs[0] : i === nakshatra ? rashi : -1);
                  setOpen(false);
                }}
                style={({ pressed }) => [
                  styles.starCell,
                  active && { backgroundColor: tint, borderColor: tint },
                  pressed && !active && { opacity: 0.72 },
                ]}
              >
                <AppText size={13} bold={active} color={active ? '#fff' : colors.text} center numberOfLines={1}>
                  {tr(n)}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
        <Button title={t('common.cancel', { ns: 'translation' })} variant="outline" onPress={() => setOpen(false)} />
      </BottomSheet>
    </>
  );
}

export default function PoruthamScreen({ route }: { route?: RouteProp<RootStackParamList, 'Porutham'> } = {}) {
  const { t } = useTranslation('porutham');
  const { tr } = useLang();
  const bottomInset = useBottomInset();
  const [brideNak, setBrideNak] = useState(-1);
  const [brideRashi, setBrideRashi] = useState(-1);
  const [groomNak, setGroomNak] = useState(-1);
  const [groomRashi, setGroomRashi] = useState(-1);

  const [checked, setChecked] = useState(false);
  const [shareText, setShareText] = useState<string | null>(null);
  const entry = route?.params;
  const weddingEntryKey = entry
    ? `${route?.key}/${entry.venueId}/${entry.weddingDate.y}-${entry.weddingDate.m}-${entry.weddingDate.d}`
    : undefined;
  const [tab, setTab] = useState<'match' | 'lookup' | 'wedding'>(entry ? 'wedding' : 'match');

  const draft = useWeddingDraft(entry);
  const [previousEntryKey, setPreviousEntryKey] = useState(weddingEntryKey);
  if (previousEntryKey !== weddingEntryKey) {
    setPreviousEntryKey(weddingEntryKey);
    draft.reset();
    setChecked(false);
    setShareText(null);
    setBrideNak(-1);
    setBrideRashi(-1);
    setGroomNak(-1);
    setGroomRashi(-1);
    setTab(weddingEntryKey ? 'wedding' : 'match');
  }

  const change = (set: (value: number) => void) => (value: number) => {
    setChecked(false);
    set(value);
  };
  const result = useMemo(
    () => checked ? evaluatePorutham(brideNak, brideRashi, groomNak, groomRashi) : null,
    [checked, brideNak, brideRashi, groomNak, groomRashi],
  );

  const verdictColor =
    result?.verdict === 'excellent' || result?.verdict === 'good'
      ? colors.good
      : result?.verdict === 'caution'
        ? colors.ok
        : colors.bad;

  const shareResult = async () => {
    if (!result) return;
    const lines = [
      `💍 ${t('title')}`,
      `${t('bride')}: ${tr(NAKSHATRAS[brideNak])} (${tr(RASHIS[brideRashi])})`,
      `${t('groom')}: ${tr(NAKSHATRAS[groomNak])} (${tr(RASHIS[groomRashi])})`,
      `✨ ${t('score', { score: result.score })} — ${t(`verdict.${result.verdict}`)}`,
      '',
      ...result.items.map(
        (i) => `${i.status === 'good' ? '✅' : i.status === 'moderate' ? '⚠️' : '❌'} ${tr(PORUTHAM_NAMES[i.id])}: ${t(`status.${i.status}`)}`,
      ),
    ];
    const message = lines.join('\n');
    try {
      await Share.share({ message });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setShareText(message);
    }
  };

  const [person, setPerson] = useState<'bride' | 'groom'>('bride');
  const bridePicker = (
      <PersonPicker
        title={t('bride')}
        icon="face-woman"
        tint="#AD1457"
        tintBg="#FCE4EC"
        nakshatra={brideNak}
        rashi={brideRashi}
        onSelectNakshatra={change(setBrideNak)}
        onSelectRashi={change(setBrideRashi)}
      />
  );
  const groomPicker = (
      <PersonPicker
        title={t('groom')}
        icon="face-man"
        tint="#1565C0"
        tintBg="#E3F2FD"
        nakshatra={groomNak}
        rashi={groomRashi}
        onSelectNakshatra={change(setGroomNak)}
        onSelectRashi={change(setGroomRashi)}
      />
  );
  const pickers = <>{bridePicker}{groomPicker}</>;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <Segmented value={tab} onChange={next => {
        if (next === 'lookup' && (brideNak < 0) !== (groomNak < 0)) setPerson(brideNak < 0 ? 'groom' : 'bride');
        setTab(next);
      }} options={[
        { value: 'match', label: tr(labels.match) }, { value: 'lookup', label: tr(labels.lookup) }, { value: 'wedding', label: tr(labels.wedding) },
      ]} />
      {tab === 'wedding' ? (
        <WeddingPlanner key={weddingEntryKey} draft={draft} manual={{
          bride: { nakshatra: brideNak, rashi: brideRashi },
          groom: { nakshatra: groomNak, rashi: groomRashi },
        }}>{pickers}</WeddingPlanner>
      ) : tab === 'lookup' ? <>
        <AppText size={13} color={colors.muted}>{tr(labels.lookupHint)}</AppText>
        <Segmented value={person} onChange={setPerson} options={[
          { value: 'bride', label: t('bride') }, { value: 'groom', label: t('groom') },
        ]} />
        {person === 'bride' ? bridePicker : groomPicker}
        <MatchingResults person={person} nakshatra={person === 'bride' ? brideNak : groomNak}
          rashi={person === 'bride' ? brideRashi : groomRashi} onSelect={(star, sign) => {
            if (person === 'bride') { setGroomNak(star); setGroomRashi(sign); }
            else { setBrideNak(star); setBrideRashi(sign); }
            setChecked(true);
            setTab('match');
          }} />
      </> : <>
      <AppText size={13} color={colors.muted}>
        {t('subtitle')}
      </AppText>

      {pickers}
      {!result ? (
        <Button title={t('check')} disabled={brideNak < 0 || groomNak < 0 || brideRashi < 0 || groomRashi < 0} onPress={() => setChecked(true)} />
      ) : (
        <>
          <Card style={[styles.center, { borderColor: verdictColor, borderWidth: 1.5, backgroundColor: verdictColor + '0D' }]}>
            <ScoreRing score={result.score} max={10} size={126} color={verdictColor} label={`${result.score}/10`} />
            <View style={styles.segmentBar}>
              {result.items.map((item) => (
                <View
                  key={item.id}
                  style={[styles.segmentTick, { backgroundColor: STATUS_COLOR[item.status] }]}
                />
              ))}
            </View>
            <AppText bold size={13} color={verdictColor} center>
              {t(`verdict.${result.verdict}`)}
            </AppText>
            <Button
              title={t('common.share', { ns: 'translation' })}
              icon="share-variant-outline"
              variant="outline"
              onPress={shareResult}
            />
          </Card>

          <Button title={tr(labels.search)} variant="outline" onPress={() => { draft.setMode('basic'); setTab('wedding'); }} />
          <SectionHeader icon="format-list-checks" title={t('breakdown')} color="#AD1457" bg="#FCE4EC" />
          <Card style={styles.gap}>
            {result.items.map((item) => {
              const color = STATUS_COLOR[item.status];
              return (
                <View key={item.id} style={styles.row}>
                  <AppText bold style={styles.flex}>
                    {tr(PORUTHAM_NAMES[item.id])}
                    {item.critical ? ` ★` : ''}
                  </AppText>
                  <Chip label={t(`status.${item.status}`)} color={color} style={styles.noMargin} />
                </View>
              );
            })}
          </Card>

        </>
      )}
      <AppText size={12} color={colors.muted}>
        {t('note')}
      </AppText>
      </>}
      {shareText !== null && (
        <BottomSheet visible title={t('shareCopyTitle')} onClose={() => setShareText(null)}>
          <ScrollView contentContainerStyle={styles.gap}>
            <AppText size={13} color={colors.muted}>{t('shareCopyHint')}</AppText>
            <AppText selectable>{shareText}</AppText>
          </ScrollView>
          <Button title={t('common.close', { ns: 'translation' })} variant="outline" onPress={() => setShareText(null)} />
        </BottomSheet>
      )}
    </ScrollView>
  );
}

function MatchingResults({ person, nakshatra, rashi, onSelect }: {
  person: 'bride' | 'groom'; nakshatra: number; rashi: number; onSelect: (star: number, sign: number) => void;
}) {
  const { t } = useTranslation('porutham');
  const { tr } = useLang();
  const matches = useMemo(() => nakshatra < 0 || rashi < 0 ? [] : findMatchingStars(person, nakshatra, rashi),
    [person, nakshatra, rashi]);
  const groups = (['excellent', 'good', 'caution', 'avoid'] as const)
    .map(verdict => ({ verdict, rows: matches.filter(match => match.result.verdict === verdict) }))
    .filter(group => group.rows.length > 0);
  return groups.map(({ verdict, rows }, index) => {
    return <ExpandableSection key={`${person}-${nakshatra}-${rashi}-${verdict}`}
      title={t(`verdict.${verdict}`) + ' (' + rows.length + ')'} defaultOpen={index === 0}>
      <Card style={styles.gap}>
        {rows.map(({ star, sign, result }) => {
          const flags = result.items.filter(item => (item.id === 'rajju' || item.id === 'vedhai') && item.status === 'bad');
          return <Pressable key={star + '-' + sign} accessibilityRole="button" onPress={() => onSelect(star, sign)} style={styles.matchRow}>
            <AppText bold>{tr(NAKSHATRAS[star])} · {tr(RASHIS[sign])} · {result.score}/10</AppText>
            {flags.length > 0 && <AppText size={12} color={colors.bad}>{flags.map(item => tr(PORUTHAM_NAMES[item.id])).join(' · ')}</AppText>}
          </Pressable>;
        })}
      </Card>
    </ExpandableSection>;
  });
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: colors.bg },
  center: { alignItems: 'center', gap: spacing.sm },
  gap: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rashiRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: 2 },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', flex: 1 },
  chipOnText: { color: '#fff' },
  noMargin: { marginRight: 0, marginBottom: 0 },
  matchRow: { minHeight: 44, justifyContent: 'center', paddingVertical: 4 },
  sheetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: spacing.xs },
  starCell: {
    width: '31%',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentBar: {
    flexDirection: 'row',
    gap: 4,
    width: '100%',
    paddingHorizontal: spacing.sm,
  },
  segmentTick: { flex: 1, height: 7, borderRadius: 4 },
});
