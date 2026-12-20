import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NAKSHATRAS, RASHIS } from '@core/astro/names';
import { AppText, Button, Card, Chip, SectionHeader, Segmented, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  removeFamilyMember,
  saveFamilyMember,
  selectFamilyMember,
  setBirthNakshatra,
  setBirthRashi,
  setDayPartBasis,
} from '@core/store/profileSlice';
import { colors, spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

const PRESET_KEYS = ['self', 'amma', 'appa', 'spouse', 'child'] as const;

/** Single place for the user's birth details, family profiles, and day-part calculation preference. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const { t: tn } = useTranslation('nallaNeram');
  const { tr } = useLang();
  const dispatch = useAppDispatch();
  const { birthNakshatra, birthRashi, dayPartBasis, members = [], activeMemberId = null } = useAppSelector((s) => s.profile);
  const basis = dayPartBasis ?? 'sun';
  const bottomInset = useBottomInset();
  const [draftName, setDraftName] = useState('');

  const handleSaveMember = () => {
    const clean = draftName.trim();
    if (!clean) return;
    hapticTap();
    dispatch(saveFamilyMember({ name: clean, birthNakshatra, birthRashi }));
    setDraftName('');
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <Card style={styles.gap}>
        <SectionHeader icon="account-group-outline" title={t('profile.familyTitle')} />
        <AppText size={12} color={colors.muted}>
          {t('profile.familyHint')}
        </AppText>

        {members.length > 0 ? (
          <View style={styles.memberList}>
            {members.map((m) => {
              const active = m.id === activeMemberId;
              const starText = m.birthNakshatra !== null ? tr(NAKSHATRAS[m.birthNakshatra]) : '';
              const rashiText = m.birthRashi !== null ? tr(RASHIS[m.birthRashi]) : '';
              const sub = [starText, rashiText].filter(Boolean).join(' · ');
              return (
                <View key={m.id} style={[styles.memberRow, active && styles.memberRowActive]}>
                  <Pressable
                    accessibilityRole="button"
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
                      {sub ? (
                        <AppText size={11} color={colors.muted}>
                          {sub}
                        </AppText>
                      ) : null}
                    </View>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('profile.removeMember', { name: m.name })}
                    hitSlop={8}
                    onPress={() => {
                      hapticTap();
                      dispatch(removeFamilyMember(m.id));
                    }}
                    style={styles.removeBtn}
                  >
                    <MaterialCommunityIcons name="close" size={16} color={colors.muted} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.wrap}>
          {PRESET_KEYS.map((key) => {
            const label = t(`profile.presets.${key}`);
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                onPress={() => {
                  hapticTap();
                  setDraftName(label);
                }}
              >
                <Chip label={label} color={draftName === label ? colors.primary : colors.neutral} variant={draftName === label ? 'solid' : 'soft'} />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.addRow}>
          <TextInput
            value={draftName}
            onChangeText={setDraftName}
            placeholder={t('profile.memberNamePlaceholder')}
            placeholderTextColor={colors.muted}
            style={styles.input}
            returnKeyType="done"
            onSubmitEditing={handleSaveMember}
          />
          <Button
            title={t('profile.saveMember')}
            onPress={handleSaveMember}
            disabled={!draftName.trim()}
          />
        </View>
      </Card>

      <Card style={styles.gap}>
        <SectionHeader icon="star-four-points-outline" title={t('profile.title')} />
        <AppText size={12} color={colors.muted}>
          {t('profile.hint')}
        </AppText>

        <AppText bold size={13} color={colors.primaryDark}>
          {t('profile.nakshatra')}
        </AppText>
        <View style={styles.wrap}>
          {NAKSHATRAS.map((n, i) => {
            const selected = birthNakshatra === i;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                hitSlop={4}
                onPress={() => {
                  hapticTap();
                  dispatch(setBirthNakshatra(selected ? null : i));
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
            const selected = birthRashi === i;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                hitSlop={4}
                onPress={() => {
                  hapticTap();
                  dispatch(setBirthRashi(selected ? null : i));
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

        {birthNakshatra !== null || birthRashi !== null ? (
          <Button
            title={t('profile.clear')}
            variant="outline"
            onPress={() => {
              hapticTap();
              dispatch(setBirthNakshatra(null));
              dispatch(setBirthRashi(null));
            }}
          />
        ) : null}
      </Card>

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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: colors.bg },
  gap: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hintRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  flex: { flex: 1 },
  memberList: { gap: 6 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  memberRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryBg,
  },
  memberMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  removeBtn: { padding: 4 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.card,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.text,
  },
});
