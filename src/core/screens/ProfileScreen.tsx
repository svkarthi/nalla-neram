import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NAKSHATRAS, RASHIS } from '@core/astro/names';
import ConfirmDialog from '@core/components/ConfirmDialog';
import { AppText, Button, Card, Chip, SectionHeader, Segmented, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  addFamilyMember,
  removeFamilyMember,
  restoreFamilyMember,
  selectFamilyMember,
  selectPersonalProfile,
  setDayPartBasis,
  setPersonalProfile,
  updateFamilyMember,
  type FamilyMember,
} from '@core/store/profileSlice';
import { useTheme } from '@core/themeContext';
import { spacing } from '@core/theme';
import { hapticSuccess, hapticTap } from '@core/utils/haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { rashisForNakshatra } from '../../features/porutham/logic';

const PRESET_KEYS = ['self', 'amma', 'appa', 'spouse', 'child'] as const;

type DraftState = {
  mode: 'add' | 'edit' | 'personal';
  memberId?: string;
  name: string;
  star: number | null;
  rashi: number | null;
};

/**
 * F1: Explicit, draft-isolated profile & family editor.
 * - Switch, Add member, and Edit [name] are separate actions.
 * - Add always opens an empty form; Edit copies that member into a local draft.
 * - Name presets change only the draft name.
 * - Save commits name, star, and Rasi together by stable ID; Cancel discards cleanly.
 * - Confirm removal by name with immediate Undo.
 */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const { t: tn } = useTranslation('nallaNeram');
  const { tr } = useLang();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const {
    dayPartBasis,
    members = [],
    activeMemberId = null,
    personal,
    birthNakshatra,
    birthRashi,
  } = useAppSelector((s) => s.profile);
  const basis = dayPartBasis ?? 'sun';
  const bottomInset = useBottomInset();

  const personalStar = personal ? personal.birthNakshatra : activeMemberId ? null : birthNakshatra;
  const personalRashi = personal ? personal.birthRashi : activeMemberId ? null : birthRashi;

  const [draft, setDraft] = useState<DraftState | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ member: FamilyMember; index: number } | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{ member: FamilyMember; index: number; wasActive: boolean } | null>(null);

  const isDirty = (d: DraftState | null): boolean => {
    if (!d) return false;
    if (d.mode === 'add') return Boolean(d.name.trim() || d.star !== null || d.rashi !== null);
    if (d.mode === 'personal') return d.star !== personalStar || d.rashi !== personalRashi;
    const orig = members.find((m) => m.id === d.memberId);
    if (!orig) return false;
    return d.name !== orig.name || d.star !== orig.birthNakshatra || d.rashi !== orig.birthRashi;
  };

  const incompatible =
    draft !== null &&
    draft.star !== null &&
    draft.rashi !== null &&
    !rashisForNakshatra(draft.star).includes(draft.rashi);

  const canSaveDraft =
    draft !== null &&
    !incompatible &&
    (draft.mode === 'personal' || Boolean(draft.name.trim()));

  const openAddDraft = () => {
    hapticTap();
    setDraft({ mode: 'add', name: '', star: null, rashi: null });
  };

  const openEditDraft = (m: FamilyMember) => {
    hapticTap();
    setDraft({ mode: 'edit', memberId: m.id, name: m.name, star: m.birthNakshatra, rashi: m.birthRashi });
  };

  const openPersonalDraft = () => {
    hapticTap();
    setDraft({ mode: 'personal', name: '', star: personalStar, rashi: personalRashi });
  };

  const requestCancelDraft = () => {
    if (isDirty(draft)) {
      setDiscardOpen(true);
    } else {
      setDraft(null);
    }
  };

  const commitDraft = () => {
    if (!draft || !canSaveDraft) return;
    hapticSuccess();
    if (draft.mode === 'add') {
      dispatch(
        addFamilyMember({
          name: draft.name.trim(),
          birthNakshatra: draft.star,
          birthRashi: draft.rashi,
          activate: true,
        }),
      );
    } else if (draft.mode === 'edit' && draft.memberId) {
      dispatch(
        updateFamilyMember({
          id: draft.memberId,
          name: draft.name.trim(),
          birthNakshatra: draft.star,
          birthRashi: draft.rashi,
        }),
      );
    } else {
      dispatch(
        setPersonalProfile({
          birthNakshatra: draft.star,
          birthRashi: draft.rashi,
          activate: true,
        }),
      );
    }
    setDraft(null);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const wasActive = activeMemberId === pendingDelete.member.id;
    dispatch(removeFamilyMember(pendingDelete.member.id));
    setLastDeleted({ ...pendingDelete, wasActive });
    if (draft?.mode === 'edit' && draft.memberId === pendingDelete.member.id) {
      setDraft(null);
    }
    setPendingDelete(null);
  };

  const undoDelete = () => {
    if (!lastDeleted) return;
    hapticTap();
    dispatch(
      restoreFamilyMember({
        member: lastDeleted.member,
        index: lastDeleted.index,
        activate: lastDeleted.wasActive,
      }),
    );
    setLastDeleted(null);
  };

  const fmtPair = (star: number | null, rashi: number | null) =>
    [star !== null ? tr(NAKSHATRAS[star]) : '', rashi !== null ? tr(RASHIS[rashi]) : ''].filter(Boolean).join(' · ');

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      {lastDeleted ? (
        <Card style={[styles.undoBanner, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
          <AppText size={13} color={colors.text} style={styles.flex}>
            {t('profile.removedUndo', { name: lastDeleted.member.name })}
          </AppText>
          <Pressable accessibilityRole="button" onPress={undoDelete} hitSlop={8}>
            <AppText bold size={13} color={colors.primary}>
              {t('common.undo')}
            </AppText>
          </Pressable>
        </Card>
      ) : null}

      <Card style={styles.gap}>
        <SectionHeader icon="account-group-outline" title={t('profile.manageFamily')} accessibilityLabel={t('profile.familyTitle')} />
        <AppText size={12} color={colors.muted}>
          {t('profile.familyHint')}
        </AppText>

        {/* Unnamed personal profile row */}
        <View
          style={[
            styles.memberRow,
            { backgroundColor: activeMemberId === null ? colors.primaryBg : colors.surface, borderColor: activeMemberId === null ? colors.primary : colors.border },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: activeMemberId === null }}
            onPress={() => {
              hapticTap();
              dispatch(selectPersonalProfile());
            }}
            style={styles.memberMain}
          >
            <MaterialCommunityIcons
              name={activeMemberId === null ? 'account-check' : 'account-outline'}
              size={18}
              color={activeMemberId === null ? colors.primary : colors.muted}
            />
            <View style={styles.flex}>
              <AppText bold size={13} color={activeMemberId === null ? colors.primaryDark : colors.text}>
                {t('profile.personalProfile')}
              </AppText>
              <AppText size={11} color={colors.muted}>
                {fmtPair(personalStar, personalRashi) || t('profile.empty')}
              </AppText>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('profile.editMember', { name: t('profile.personalProfile') })}
            onPress={openPersonalDraft}
            hitSlop={8}
            style={styles.actionIconBtn}
          >
            <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.primary} />
          </Pressable>
        </View>

        {/* Named family member rows with separate Switch, Edit, and Delete actions */}
        {members.map((m, idx) => {
          const active = m.id === activeMemberId;
          const sub = fmtPair(m.birthNakshatra, m.birthRashi) || t('profile.empty');
          return (
            <View
              key={m.id}
              style={[
                styles.memberRow,
                {
                  backgroundColor: active ? colors.primaryBg : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('profile.switchActive')}: ${m.name}`}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  hapticTap();
                  dispatch(selectFamilyMember(m.id));
                }}
                style={styles.memberMain}
              >
                <MaterialCommunityIcons
                  name={active ? 'account-check' : 'account-outline'}
                  size={18}
                  color={active ? colors.primary : colors.muted}
                />
                <View style={styles.flex}>
                  <AppText bold size={13} color={active ? colors.primaryDark : colors.text}>
                    {m.name}
                  </AppText>
                  <AppText size={11} color={colors.muted}>
                    {sub}
                  </AppText>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('profile.editMember', { name: m.name })}
                hitSlop={8}
                onPress={() => openEditDraft(m)}
                style={styles.actionIconBtn}
              >
                <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.primary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('profile.removeMember', { name: m.name })}
                hitSlop={8}
                onPress={() => {
                  hapticTap();
                  setPendingDelete({ member: m, index: idx });
                }}
                style={styles.actionIconBtn}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.bad} />
              </Pressable>
            </View>
          );
        })}

        <Button
          title={t('common.add')}
          accessibilityLabel={t('profile.addMember')}
          icon="account-plus-outline"
          variant={draft?.mode === 'add' ? 'outline' : 'primary'}
          onPress={openAddDraft}
        />
      </Card>

      {/* Isolated Draft Editor Card */}
      {draft ? (
        <Card style={[styles.gap, { borderColor: colors.primary }]}>
          <SectionHeader
            icon={draft.mode === 'add' ? 'account-plus-outline' : 'account-edit-outline'}
            title={
              draft.mode === 'add'
                ? t('profile.addingMember')
                : draft.mode === 'personal'
                  ? t('profile.personalProfile')
                  : t('profile.editingMember', { name: draft.name || '...' })
            }
          />

          {draft.mode !== 'personal' ? (
            <>
              <View style={styles.wrap}>
                {PRESET_KEYS.map((key) => {
                  const label = t(`profile.presets.${key}`);
                  return (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      onPress={() => {
                        hapticTap();
                        setDraft((prev) => (prev ? { ...prev, name: label } : prev));
                      }}
                    >
                      <Chip
                        label={label}
                        color={draft.name === label ? colors.primary : colors.neutral}
                        variant={draft.name === label ? 'solid' : 'soft'}
                      />
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={draft.name}
                onChangeText={(name) => setDraft((prev) => (prev ? { ...prev, name } : prev))}
                placeholder={t('profile.memberNamePlaceholder')}
                placeholderTextColor={colors.muted}
                style={[styles.input, { borderColor: colors.border, backgroundColor: colors.card, color: colors.text }]}
              />
            </>
          ) : null}

          <AppText bold size={13} color={colors.primaryDark}>
            {t('profile.nakshatra')}
          </AppText>
          <View style={styles.wrap}>
            {NAKSHATRAS.map((n, i) => {
              const selected = draft.star === i;
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={{ minHeight: 44, justifyContent: 'center' }}
                  onPress={() => {
                    hapticTap();
                    const nextStar = selected ? null : i;
                    let nextRashi = draft.rashi;
                    if (nextStar !== null) {
                      const valid = rashisForNakshatra(nextStar);
                      if (valid.length === 1) nextRashi = valid[0];
                      else if (nextRashi !== null && !valid.includes(nextRashi)) nextRashi = null;
                    }
                    setDraft((prev) => (prev ? { ...prev, star: nextStar, rashi: nextRashi } : prev));
                  }}
                >
                  <Chip
                    label={tr(n)}
                    color={selected ? colors.primary : colors.neutral}
                    variant={selected ? 'solid' : 'soft'}
                  />
                </Pressable>
              );
            })}
          </View>

          <AppText bold size={13} color={colors.primaryDark}>
            {t('profile.rashi')}
          </AppText>
          <View style={styles.wrap}>
            {RASHIS.map((r, i) => {
              const selected = draft.rashi === i;
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={{ minHeight: 44, justifyContent: 'center' }}
                  onPress={() => {
                    hapticTap();
                    setDraft((prev) => (prev ? { ...prev, rashi: selected ? null : i } : prev));
                  }}
                >
                  <Chip
                    label={tr(r)}
                    color={selected ? colors.primary : colors.neutral}
                    variant={selected ? 'solid' : 'soft'}
                  />
                </Pressable>
              );
            })}
          </View>

          {incompatible ? (
            <AppText size={12} bold color={colors.bad}>
              {t('profile.incompatibleNote')}
            </AppText>
          ) : null}

          <View style={styles.actionsRow}>
            <View style={styles.flex}>
              <Button title={t('common.cancel')} variant="outline" onPress={requestCancelDraft} />
            </View>
            <View style={styles.flex}>
              <Button title={t('profile.saveMember')} disabled={!canSaveDraft} onPress={commitDraft} />
            </View>
          </View>
        </Card>
      ) : null}

      <Card style={styles.gap}>
        <SectionHeader icon="orbit" title={tn('basis.label')} />
        <Segmented
          value={basis}
          onChange={(v) => dispatch(setDayPartBasis(v))}
          options={[
            { value: 'sun', label: tn('basis.sun') },
            { value: 'fixed', label: tn('basis.fixed') },
          ]}
        />
        <View style={styles.hintRow}>
          <MaterialCommunityIcons name="information-outline" size={15} color={colors.muted} />
          <AppText size={12} color={colors.muted} style={styles.flex}>
            {tn('basis.hint')}
          </AppText>
        </View>
      </Card>

      <ConfirmDialog
        visible={discardOpen}
        title={t('profile.discardTitle')}
        message={t('profile.discardMessage')}
        confirmLabel={t('common.clear')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setDiscardOpen(false)}
        onConfirm={() => {
          setDiscardOpen(false);
          setDraft(null);
        }}
      />

      <ConfirmDialog
        visible={Boolean(pendingDelete)}
        title={t('profile.removeConfirmTitle', { name: pendingDelete?.member.name ?? '' })}
        message={t('profile.removeConfirmMessage')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  gap: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hintRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  flex: { flex: 1 },
  undoBanner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 10 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 50,
  },
  memberMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionIconBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
});
