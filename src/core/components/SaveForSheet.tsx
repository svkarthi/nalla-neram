import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NAKSHATRAS, RASHIS } from '@core/astro/names';
import { useLang } from '@core/hooks/useLang';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { saveToDestination } from '@core/store/profileSlice';
import { useTheme } from '@core/themeContext';
import { spacing } from '@core/theme';
import { hapticSuccess, hapticTap } from '@core/utils/haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { rashisForNakshatra } from '../../features/porutham/logic';
import BottomSheet from './BottomSheet';
import { AppText, Button } from './ui';

type Props = {
  visible: boolean;
  /** New nakshatra to save, or `undefined` when only saving a Rashi (e.g. Rasi Palan). */
  newNakshatra?: number | null;
  newRashi: number | null;
  onClose: () => void;
  onSaved?: (targetName: string) => void;
};

type SelectedTarget =
  | { kind: 'personal' }
  | { kind: 'member'; id: string }
  | { kind: 'new' };

/**
 * F2: Explicit destination picker for Birth Star Finder and Rasi Palan.
 * Shows before/after values, guards against incompatible star+Rashi combinations,
 * and never silently switches the active profile when saving for someone else.
 */
export default function SaveForSheet({ visible, newNakshatra, newRashi, onClose, onSaved }: Props) {
  const { t } = useTranslation();
  const { tr } = useLang();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const members = useAppSelector((s) => s.profile.members) ?? [];
  const personal = useAppSelector((s) => s.profile.personal);
  const activeMemberId = useAppSelector((s) => s.profile.activeMemberId) ?? null;

  const defaultTarget = (): SelectedTarget =>
    activeMemberId ? { kind: 'member', id: activeMemberId } : { kind: 'personal' };
  const requestKey = `${visible ? 'open' : 'closed'}|${newNakshatra ?? 'u'}|${newRashi ?? 'null'}|${activeMemberId ?? ''}`;
  const [target, setTarget] = useState<SelectedTarget>(defaultTarget);
  const [newName, setNewName] = useState('');
  const [confirmConflict, setConfirmConflict] = useState(false);
  const [lastRequestKey, setLastRequestKey] = useState(requestKey);
  if (requestKey !== lastRequestKey) {
    setLastRequestKey(requestKey);
    setTarget(defaultTarget());
    setNewName('');
    setConfirmConflict(false);
  }

  const handleClose = () => {
    setTarget(defaultTarget());
    setNewName('');
    setConfirmConflict(false);
    onClose();
  };

  const fmtPair = (star: number | null, rashi: number | null) => {
    const parts = [
      star !== null ? tr(NAKSHATRAS[star]) : null,
      rashi !== null ? tr(RASHIS[rashi]) : null,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : t('profile.empty');
  };

  const getExisting = (sel: SelectedTarget): { star: number | null; rashi: number | null; label: string } => {
    if (sel.kind === 'personal') {
      return {
        star: personal?.birthNakshatra ?? null,
        rashi: personal?.birthRashi ?? null,
        label: t('profile.personalProfile'),
      };
    }
    if (sel.kind === 'member') {
      const m = members.find((x) => x.id === sel.id);
      return {
        star: m?.birthNakshatra ?? null,
        rashi: m?.birthRashi ?? null,
        label: m?.name ?? t('profile.personalProfile'),
      };
    }
    return { star: null, rashi: null, label: newName.trim() || t('profile.saveForNew') };
  };

  const existing = getExisting(target);
  const effectiveNewStar = newNakshatra !== undefined ? newNakshatra : existing.star;
  const effectiveNewRashi = newRashi;

  const hasConflict =
    newNakshatra === undefined &&
    existing.star !== null &&
    effectiveNewRashi !== null &&
    !rashisForNakshatra(existing.star).includes(effectiveNewRashi);

  const doSave = (clearConflictingStar: boolean) => {
    if (target.kind === 'new' && !newName.trim()) return;
    const finalStar = clearConflictingStar ? null : effectiveNewStar;
    const destLabel = target.kind === 'new' ? newName.trim() : existing.label;

    dispatch(
      saveToDestination({
        target:
          target.kind === 'new'
            ? { kind: 'new', name: newName.trim() }
            : target,
        birthNakshatra: finalStar,
        birthRashi: effectiveNewRashi,
        // Never silently switch the active person when saving for someone else!
        activate: false,
      }),
    );
    hapticSuccess();
    setConfirmConflict(false);
    setNewName('');
    onSaved?.(destLabel);
    onClose();
  };

  const handleSavePress = () => {
    if (hasConflict && !confirmConflict) {
      setConfirmConflict(true);
      return;
    }
    doSave(false);
  };

  const isActive = (sel: SelectedTarget) =>
    sel.kind === target.kind && (sel.kind !== 'member' || (target.kind === 'member' && target.id === sel.id));

  return (
    <BottomSheet visible={visible} title={t('profile.saveForTitle')} onClose={handleClose} maxHeight="82%">
      <ScrollView contentContainerStyle={styles.body}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: isActive({ kind: 'personal' }) }}
          onPress={() => {
            hapticTap();
            setTarget({ kind: 'personal' });
            setConfirmConflict(false);
          }}
          style={[
            styles.option,
            { backgroundColor: colors.surface, borderColor: isActive({ kind: 'personal' }) ? colors.primary : colors.border },
            isActive({ kind: 'personal' }) && { backgroundColor: colors.primaryBg },
          ]}
        >
          <MaterialCommunityIcons
            name={isActive({ kind: 'personal' }) ? 'radiobox-marked' : 'radiobox-blank'}
            size={20}
            color={isActive({ kind: 'personal' }) ? colors.primary : colors.muted}
          />
          <View style={styles.flex}>
            <AppText bold size={14} color={colors.primaryDark}>
              {t('profile.personalProfile')}
            </AppText>
            <AppText size={12} color={colors.muted}>
              {fmtPair(personal?.birthNakshatra ?? null, personal?.birthRashi ?? null)}
            </AppText>
          </View>
        </Pressable>

        {members.map((m) => {
          const sel: SelectedTarget = { kind: 'member', id: m.id };
          const active = isActive(sel);
          return (
            <Pressable
              key={m.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                hapticTap();
                setTarget(sel);
                setConfirmConflict(false);
              }}
              style={[
                styles.option,
                { backgroundColor: colors.surface, borderColor: active ? colors.primary : colors.border },
                active && { backgroundColor: colors.primaryBg },
              ]}
            >
              <MaterialCommunityIcons
                name={active ? 'radiobox-marked' : 'radiobox-blank'}
                size={20}
                color={active ? colors.primary : colors.muted}
              />
              <View style={styles.flex}>
                <AppText bold size={14} color={colors.primaryDark}>
                  {m.name}
                </AppText>
                <AppText size={12} color={colors.muted}>
                  {fmtPair(m.birthNakshatra, m.birthRashi)}
                </AppText>
              </View>
            </Pressable>
          );
        })}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: target.kind === 'new' }}
          onPress={() => {
            hapticTap();
            setTarget({ kind: 'new' });
            setConfirmConflict(false);
          }}
          style={[
            styles.option,
            { backgroundColor: colors.surface, borderColor: target.kind === 'new' ? colors.primary : colors.border },
            target.kind === 'new' && { backgroundColor: colors.primaryBg },
          ]}
        >
          <MaterialCommunityIcons
            name={target.kind === 'new' ? 'radiobox-marked' : 'radiobox-blank'}
            size={20}
            color={target.kind === 'new' ? colors.primary : colors.muted}
          />
          <AppText bold size={14} color={colors.primaryDark}>
            {t('profile.saveForNew')}
          </AppText>
        </Pressable>

        {target.kind === 'new' ? (
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder={t('profile.memberNamePlaceholder')}
            placeholderTextColor={colors.muted}
            style={[styles.input, { borderColor: colors.border, backgroundColor: colors.card, color: colors.text }]}
          />
        ) : null}

        <View style={[styles.previewBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText size={12} color={colors.muted}>
            {t('profile.oldVsNew', {
              old: fmtPair(existing.star, existing.rashi),
              next: fmtPair(confirmConflict ? null : effectiveNewStar, effectiveNewRashi),
            })}
          </AppText>
          <AppText size={11} color={colors.muted}>
            {t('profile.savedNoSwitch')}
          </AppText>
        </View>

        {confirmConflict && hasConflict && existing.star !== null && effectiveNewRashi !== null ? (
          <View style={[styles.conflictBox, { backgroundColor: colors.okBg, borderColor: colors.ok }]}>
            <AppText bold size={13} color={colors.ok}>
              {t('profile.starConflictTitle')}
            </AppText>
            <AppText size={12} color={colors.text}>
              {t('profile.starConflictMessage', {
                star: tr(NAKSHATRAS[existing.star]),
                rashi: tr(RASHIS[effectiveNewRashi]),
              })}
            </AppText>
            <Button
              title={t('profile.clearStarAndSave')}
              onPress={() => doSave(true)}
            />
          </View>
        ) : null}

        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button title={t('common.cancel')} variant="outline" onPress={handleClose} />
          </View>
          {!confirmConflict ? (
            <View style={styles.flex}>
              <Button
                title={t('common.save')}
                disabled={target.kind === 'new' && !newName.trim()}
                onPress={handleSavePress}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm, paddingBottom: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  previewBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  conflictBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  flex: { flex: 1 },
});
