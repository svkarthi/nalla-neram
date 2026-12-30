import type { RootStackParamList } from '@core/navigation/types';
import ExpandableSection from '@core/components/ExpandableSection';
import type { RouteProp } from '@react-navigation/native';
import WeddingPlanner, { useWeddingDraft } from './WeddingPlanner';
import { labels } from '../weddingLabels';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NAKSHATRAS, RASHIS } from '@core/astro/names';
import BottomSheet from '@core/components/BottomSheet';
import ConfirmDialog from '@core/components/ConfirmDialog';
import InfoNote from '@core/components/InfoNote';
import ScoreRing from '@core/components/ScoreRing';
import ShareTextSheet from '@core/components/ShareTextSheet';
import { AppText, Button, Card, Chip, EmptyState, IconBadge, Segmented, SectionHeader, useBottomInset, type IconName } from '@core/components/ui';
import { useContentDimensions } from '@core/hooks/useContentDimensions';
import { useLang } from '@core/hooks/useLang';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticSuccess, hapticTap } from '@core/utils/haptics';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { addComparison, deleteComparison, PORUTHAM_CALC_VERSION, renameComparison } from '../store/savedComparisonsSlice';

import {
  evaluatePorutham,
  findMatchingStars,
  PORUTHAM_NAMES,
  rashisForNakshatra,
  type MatchStatus,
} from '../logic';

function PersonPicker({
  title,
  icon,
  tint,
  tintBg,
  nakshatra,
  rashi,
  onSelectNakshatra,
  onSelectRashi,
  onUseProfile,
  profileLabel,
}: {
  title: string;
  icon: IconName;
  tint: string;
  tintBg: string;
  nakshatra: number;
  rashi: number;
  onSelectNakshatra: (n: number) => void;
  onSelectRashi: (r: number) => void;
  onUseProfile?: () => void;
  profileLabel?: string;
}) {
  const { t } = useTranslation('porutham');
  const { tr } = useLang();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const possibleRashis = nakshatra < 0 ? [] : rashisForNakshatra(nakshatra);
  const current = nakshatra < 0
    ? t('chooseStar')
    : `${tr(NAKSHATRAS[nakshatra])} · ${rashi < 0 ? tr(labels.chooseRasi) : tr(RASHIS[rashi])}`;

  return (
    <>
      <Card style={styles.gap}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}: ${current}`}
          accessibilityHint={t('changeStarHint')}
          onPress={() => {
            hapticTap();
            setOpen(true);
          }}
          style={({ pressed }) => [styles.row, styles.pickerTrigger, pressed && { opacity: 0.78 }]}
        >
          <IconBadge icon={icon} color={tint} bg={tintBg} size={42} />
          <View style={styles.flex}>
            <AppText bold color={colors.primaryDark}>
              {title}
            </AppText>
            <AppText size={13} color={colors.muted}>
              {current}
            </AppText>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={tint} />
        </Pressable>

        {possibleRashis.length > 1 ? (
          <View style={styles.rashiRow}>
            <AppText size={11} bold color={colors.muted}>
              {t('rashi')}:
            </AppText>
            <View style={styles.rashiList}>
              {possibleRashis.map((r) => (
                <Pressable
                  key={r}
                  accessibilityRole="button"
                  accessibilityLabel={tr(RASHIS[r])}
                  accessibilityState={{ selected: rashi === r }}
                  hitSlop={6}
                  style={styles.rashiOption}
                  onPress={() => {
                    hapticTap();
                    onSelectRashi(r);
                  }}
                >
                  <Chip
                    label={tr(RASHIS[r])}
                    color={rashi === r ? tint : colors.neutral}
                    style={[styles.rashiChip, rashi === r && { backgroundColor: tint, borderColor: tint }]}
                    textStyle={rashi === r ? styles.chipOnText : undefined}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {onUseProfile ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${title}: ${profileLabel ?? t('useProfile')}`}
            hitSlop={6}
            onPress={() => {
              hapticTap();
              onUseProfile();
            }}
            style={({ pressed }) => [styles.profileUse, pressed && { opacity: 0.72 }]}
          >
            <MaterialCommunityIcons name="account-check-outline" size={16} color={tint} />
            <AppText size={12} bold color={tint}>{profileLabel ?? t('useProfile')}</AppText>
          </Pressable>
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
                accessibilityLabel={tr(n)}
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
                  { backgroundColor: colors.card, borderColor: colors.border },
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
  const { tr, lang } = useLang();
  const { colors, isDark, fontScaleFactor } = useTheme();
  const { width, fontScale } = useContentDimensions();
  const STATUS_COLOR: Record<MatchStatus, string> = {
    good: colors.good,
    moderate: colors.ok,
    bad: colors.bad,
  };
  const STATUS_ICON: Record<MatchStatus, IconName> = {
    good: 'check',
    moderate: 'alert-circle-outline',
    bad: 'close',
  };
  const bottomInset = useBottomInset();
  const [brideNak, setBrideNak] = useState(-1);
  const [brideRashi, setBrideRashi] = useState(-1);
  const [groomNak, setGroomNak] = useState(-1);
  const [groomRashi, setGroomRashi] = useState(-1);

  const savedNak = useAppSelector(s => s.profile.birthNakshatra);
  const savedRashi = useAppSelector(s => s.profile.birthRashi);
  const savedProfile = savedNak !== null && savedRashi !== null ? { nakshatra: savedNak, rashi: savedRashi } : null;
  const [checked, setChecked] = useState(false);
  const [shareText, setShareText] = useState<string | null>(null);
  const [shareKind, setShareKind] = useState<'porutham' | 'muhurtham'>('porutham');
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
  const applyProfile = (setNak: (value: number) => void, setRashi: (value: number) => void) => () => {
    if (!savedProfile) return;
    setChecked(false);
    setNak(savedProfile.nakshatra);
    setRashi(savedProfile.rashi);
  };
  const swapPeople = () => {
    hapticTap();
    setBrideNak(groomNak);
    setBrideRashi(groomRashi);
    setGroomNak(brideNak);
    setGroomRashi(brideRashi);
  };
  const clearPeople = () => {
    hapticTap();
    setChecked(false);
    setShareText(null);
    setBrideNak(-1);
    setBrideRashi(-1);
    setGroomNak(-1);
    setGroomRashi(-1);
  };
  const missingInput = brideNak < 0 || brideRashi < 0 || groomNak < 0 || groomRashi < 0;
  const hasSelection = brideNak >= 0 || brideRashi >= 0 || groomNak >= 0 || groomRashi >= 0;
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

  const shareMessage = async (message: string, kind: 'porutham' | 'muhurtham' = 'porutham') => {
    try {
      await Share.share({ message });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setShareKind(kind);
      setShareText(message);
    }
  };
  const shareResult = async () => {
    if (!result) return;
    const lines = [
      `💍 ${t('title')}`,
      `${t('bride')}: ${tr(NAKSHATRAS[brideNak])} (${tr(RASHIS[brideRashi])})`,
      `${t('groom')}: ${tr(NAKSHATRAS[groomNak])} (${tr(RASHIS[groomRashi])})`,
      `✨ ${t('score', { score: result.score })} — ${t(`verdict.${result.verdict}`)}`,
      '',
      ...result.items.map(
        (i) => `${i.status === 'good' ? '✅' : i.status === 'moderate' ? '⚠️' : '❌'} ${tr(PORUTHAM_NAMES[i.id])}${i.critical ? ' ★' : ''}: ${t(`status.${i.status}`)}`,
      ),
    ];
    await shareMessage(lines.join('\n'));
  };

  const [person, setPerson] = useState<'bride' | 'groom'>('bride');
  const dispatch = useAppDispatch();
  const savedComparisons = useAppSelector((s) => s.savedComparisons?.items) ?? [];
  const [saveCmpName, setSaveCmpName] = useState('');
  const [saveCmpOpen, setSaveCmpOpen] = useState(false);
  const [deleteCmpId, setDeleteCmpId] = useState<string | null>(null);
  const [renameCmpId, setRenameCmpId] = useState<string | null>(null);
  const [reopenedVersionFlag, setReopenedVersionFlag] = useState(false);
  const { t: tc } = useTranslation();

  const members = useAppSelector((s) => s.profile.members) ?? [];
  const activeMemberId = useAppSelector((s) => s.profile.activeMemberId) ?? null;
  const activeMember = activeMemberId ? members.find((m) => m.id === activeMemberId) : undefined;
  const stackResults = width / (fontScaleFactor * Math.min(fontScale, 1.4)) < (lang === 'ta' ? 520 : 400);
  const profileBtnLabel = activeMember
    ? (lang === 'ta' ? `${activeMember.name} சுயவிவரத்தைப் பயன்படுத்து` : `Use ${activeMember.name}'s profile`)
    : t('useProfile');

  const bridePicker = (
      <PersonPicker
        title={t('bride')}
        icon="face-woman"
        tint={colors.rose}
        tintBg="#FCE4EC"
        nakshatra={brideNak}
        rashi={brideRashi}
        onSelectNakshatra={change(setBrideNak)}
        onSelectRashi={change(setBrideRashi)}
        onUseProfile={savedProfile ? applyProfile(setBrideNak, setBrideRashi) : undefined}
        profileLabel={profileBtnLabel}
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
        onUseProfile={savedProfile ? applyProfile(setGroomNak, setGroomRashi) : undefined}
        profileLabel={profileBtnLabel}
      />
  );
  const pickers = <>
    {bridePicker}
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('swap')}
      onPress={swapPeople}
      style={({ pressed }) => [styles.swapRow, { borderColor: colors.border, backgroundColor: colors.card }, pressed && { opacity: 0.7 }]}
    >
      <MaterialCommunityIcons name="swap-vertical" size={18} color={colors.primary} />
      <AppText size={12} bold color={colors.primary}>{t('swapShort')}</AppText>
    </Pressable>
    {groomPicker}
  </>;
  const clearAction = hasSelection ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('clear')}
      onPress={clearPeople}
      style={({ pressed }) => [styles.clearAction, pressed && { opacity: 0.7 }]}
    >
      <MaterialCommunityIcons name="close-circle-outline" size={16} color={colors.muted} />
      <AppText size={12} bold color={colors.muted}>{t('clear')}</AppText>
    </Pressable>
  ) : null;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <Segmented value={tab} onChange={next => {
        if (next === 'lookup' && (brideNak < 0) !== (groomNak < 0)) setPerson(brideNak < 0 ? 'groom' : 'bride');
        setTab(next);
      }} options={[
        { value: 'match', label: tr(labels.matchTab), accessibilityLabel: tr(labels.match) },
        { value: 'lookup', label: tr(labels.lookupTab), accessibilityLabel: tr(labels.lookup) },
        { value: 'wedding', label: tr(labels.weddingTab), accessibilityLabel: tr(labels.wedding) },
      ]} />
      {tab === 'wedding' ? (
        <WeddingPlanner key={weddingEntryKey} draft={draft} onShare={message => shareMessage(message, 'muhurtham')} manual={{
          bride: { nakshatra: brideNak, rashi: brideRashi },
          groom: { nakshatra: groomNak, rashi: groomRashi },
        }}>{pickers}</WeddingPlanner>
      ) : tab === 'lookup' ? <>
        <AppText size={13} color={colors.muted}>{tr(labels.lookupHint)}</AppText>
        <Segmented value={person} onChange={setPerson} options={[
          { value: 'bride', label: t('bride') }, { value: 'groom', label: t('groom') },
        ]} />
        {person === 'bride' ? bridePicker : groomPicker}
        {clearAction}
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
      {clearAction}
      {!result ? (
        <Button title={tc('common.check')} accessibilityLabel={t('check')} disabled={missingInput} onPress={() => setChecked(true)} />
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
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button
                title={tc('common.save')}
                accessibilityLabel={t('saveComparison')}
                icon="content-save-outline"
                variant="outline"
                onPress={() => {
                  setRenameCmpId(null);
                  setSaveCmpName('');
                  setSaveCmpOpen(true);
                }}
              />
              <Button
                title={t('common.share', { ns: 'translation' })}
                icon="share-variant-outline"
                variant="outline"
                onPress={shareResult}
              />
            </View>
            {reopenedVersionFlag ? (
              <AppText size={11} color={colors.ok} center>
                {t('versionChanged')}
              </AppText>
            ) : null}
          </Card>

          <Button title={tr(labels.search)} variant="outline" onPress={() => { draft.setMode('basic'); setTab('wedding'); }} />
          <SectionHeader
            icon="format-list-checks"
            title={t('breakdown')}
            color={colors.rose}
            bg={isDark ? colors.surface : '#FCE4EC'}
            right={<InfoNote topic="compatibility" />}
          />
          <AppText size={12} color={colors.muted}>{t('breakdownHint')}</AppText>
          <Card>
            {result.items.map((item, index) => (
              <View key={item.id} style={[
                styles.row, styles.resultRow,
                index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
              ]}>
                <View style={[styles.flex, stackResults ? styles.stackedResult : styles.row]}>
                  <AppText bold style={stackResults ? undefined : styles.flex}>
                    {item.critical ? '★\u00a0' : ''}{tr(PORUTHAM_NAMES[item.id])}
                  </AppText>
                  <Chip label={t(`status.${item.status}`)} icon={STATUS_ICON[item.status]} color={STATUS_COLOR[item.status]} style={styles.resultChip} />
                </View>
                <InfoNote topic={item.id} />
              </View>
            ))}
          </Card>

        </>
      )}
      <AppText size={12} color={colors.muted}>
        {t('note')}
      </AppText>
      {savedComparisons.length > 0 ? (
        <Card style={styles.gap}>
          <SectionHeader icon="bookmark-multiple-outline" title={t('savedTitle')} />
          {savedComparisons.map((cmp) => (
            <View key={cmp.id} style={[styles.row, { paddingVertical: 4 }]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  hapticTap();
                  setBrideNak(cmp.brideStar);
                  setBrideRashi(cmp.brideRashi);
                  setGroomNak(cmp.groomStar);
                  setGroomRashi(cmp.groomRashi);
                  setReopenedVersionFlag(cmp.calcVersion !== PORUTHAM_CALC_VERSION);
                  setChecked(true);
                }}
                style={styles.flex}
              >
                <AppText bold size={13} color={colors.primaryDark}>
                  {cmp.name}
                </AppText>
                <AppText size={11} color={colors.muted}>
                  {tr(NAKSHATRAS[cmp.brideStar])} ({tr(RASHIS[cmp.brideRashi])}) ↔ {tr(NAKSHATRAS[cmp.groomStar])} ({tr(RASHIS[cmp.groomRashi])})
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('renameComparison')}
                hitSlop={8}
                onPress={() => {
                  setRenameCmpId(cmp.id);
                  setSaveCmpName(cmp.name);
                  setSaveCmpOpen(true);
                }}
                style={{ padding: 6 }}
              >
                <MaterialCommunityIcons name="pencil-outline" size={17} color={colors.primary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tc('common.delete')}
                hitSlop={8}
                onPress={() => setDeleteCmpId(cmp.id)}
                style={{ padding: 6 }}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={17} color={colors.bad} />
              </Pressable>
            </View>
          ))}
        </Card>
      ) : null}
      <BottomSheet
        scrollable
        visible={saveCmpOpen}
        title={renameCmpId ? t('renameComparison') : t('saveComparison')}
        onClose={() => setSaveCmpOpen(false)}
        maxHeight="55%"
      >
        <TextInput
          value={saveCmpName}
          onChangeText={setSaveCmpName}
          placeholder={t('saveNamePlaceholder')}
          placeholderTextColor={colors.muted}
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            backgroundColor: colors.card,
            color: colors.text,
            fontSize: 14,
          }}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={styles.flex}>
            <Button title={tc('common.cancel')} variant="outline" onPress={() => setSaveCmpOpen(false)} />
          </View>
          <View style={styles.flex}>
            <Button
              title={tc('common.save')}
              disabled={!saveCmpName.trim()}
              onPress={() => {
                if (renameCmpId) {
                  dispatch(renameComparison({ id: renameCmpId, name: saveCmpName.trim() }));
                } else if (!missingInput) {
                  dispatch(
                    addComparison({
                      name: saveCmpName.trim(),
                      brideStar: brideNak,
                      brideRashi,
                      groomStar: groomNak,
                      groomRashi,
                    }),
                  );
                }
                hapticSuccess();
                setRenameCmpId(null);
                setSaveCmpOpen(false);
              }}
            />
          </View>
        </View>
      </BottomSheet>
      <ConfirmDialog
        visible={Boolean(deleteCmpId)}
        title={t('deleteComparisonConfirm', {
          name: savedComparisons.find((x) => x.id === deleteCmpId)?.name ?? '',
        })}
        confirmLabel={tc('common.delete')}
        cancelLabel={tc('common.cancel')}
        destructive
        onCancel={() => setDeleteCmpId(null)}
        onConfirm={() => {
          if (deleteCmpId) dispatch(deleteComparison(deleteCmpId));
          setDeleteCmpId(null);
        }}
      />
      </>}
      {shareText !== null && (
        <ShareTextSheet
          title={t(shareKind === 'muhurtham' ? 'shareCopyMuhurthamTitle' : 'shareCopyTitle')}
          text={shareText}
          onClose={() => setShareText(null)}
        />
      )}
    </ScrollView>
  );
}

function MatchingResults({ person, nakshatra, rashi, onSelect }: {
  person: 'bride' | 'groom'; nakshatra: number; rashi: number; onSelect: (star: number, sign: number) => void;
}) {
  const { t } = useTranslation('porutham');
  const { tr } = useLang();
  const { colors } = useTheme();
  const matches = useMemo(() => nakshatra < 0 || rashi < 0 ? [] : findMatchingStars(person, nakshatra, rashi),
    [person, nakshatra, rashi]);
  if (nakshatra < 0) return <EmptyState icon="star-outline" message={t('lookupEmptyStar')} />;
  if (rashi < 0) return <EmptyState icon="star-outline" message={t('lookupEmptyRasi')} />;
  const groups = (['excellent', 'good', 'caution', 'avoid'] as const)
    .map(verdict => ({ verdict, rows: matches.filter(match => match.result.verdict === verdict) }))
    .filter(group => group.rows.length > 0);
  return <>
    <AppText size={13} bold color={colors.primaryDark}>
      {t(person === 'bride' ? 'matchForBride' : 'matchForGroom', {
        star: tr(NAKSHATRAS[nakshatra]),
        rashi: tr(RASHIS[rashi]),
      })}
    </AppText>
    {groups.map(({ verdict, rows }, index) => (
      <ExpandableSection key={`${person}-${nakshatra}-${rashi}-${verdict}`}
        title={t(`verdict.${verdict}`) + ' (' + rows.length + ')'} defaultOpen={index === 0}>
        <Card style={styles.gap}>
          {rows.map(({ star, sign, result }) => {
            const flags = result.items.filter(item => (item.id === 'rajju' || item.id === 'vedhai') && item.status === 'bad');
            const flagText = flags.map(item => tr(PORUTHAM_NAMES[item.id])).join(' · ');
            return (
              <Pressable
                key={star + '-' + sign}
                accessibilityRole="button"
                accessibilityLabel={`${tr(NAKSHATRAS[star])} · ${tr(RASHIS[sign])} · ${result.score}/10${flagText ? ' · ' + flagText : ''}`}
                accessibilityHint={t('matchRowHint')}
                onPress={() => onSelect(star, sign)}
                style={({ pressed }) => [styles.matchRow, pressed && { opacity: 0.72 }]}
              >
                <View style={styles.matchInfo}>
                  <AppText bold>{tr(NAKSHATRAS[star])} · {tr(RASHIS[sign])}</AppText>
                  {flags.length > 0 && <AppText size={12} color={colors.bad}>{flagText}</AppText>}
                </View>
                <AppText bold size={14} color={colors.primaryDark}>{result.score}/10</AppText>
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
              </Pressable>
            );
          })}
        </Card>
      </ExpandableSection>
    ))}
  </>;
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  center: { alignItems: 'center', gap: spacing.sm },
  gap: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rashiRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: 2 },
  flex: { flex: 1 },
  pickerTrigger: { minHeight: 44 },
  rashiList: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  rashiOption: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 2 },
  rashiChip: { marginRight: 0, marginBottom: 0, paddingVertical: 6, paddingHorizontal: 12 },
  profileUse: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start', paddingRight: 8 },
  swapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 999,
    borderWidth: 1,
  },
  clearAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 44, alignSelf: 'center', paddingHorizontal: spacing.sm },
  chipOnText: { color: '#fff' },
  resultRow: { paddingVertical: spacing.sm },
  stackedResult: { alignItems: 'flex-start', gap: spacing.xs },
  resultChip: { marginRight: 0, marginBottom: 0, maxWidth: '100%' },
  matchRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
  matchInfo: { flex: 1, gap: 2 },
  sheetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: spacing.xs },
  starCell: {
    width: '31%',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  segmentBar: {
    flexDirection: 'row',
    gap: 4,
    width: '100%',
    paddingHorizontal: spacing.sm,
  },
  segmentTick: { flex: 1, height: 7, borderRadius: 4 },
});
