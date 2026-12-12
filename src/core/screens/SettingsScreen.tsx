import Constants from 'expo-constants';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SPECIAL_DAYS } from '../astro/names';
import type { SpecialId } from '../astro/specialDays';
import ObservanceIcon, { OBSERVANCE_COLOR } from '../components/ObservanceIcon';
import { AppText, Button, Card, SectionHeader, Segmented, useBottomInset } from '../components/ui';
import { useLang } from '../hooks/useLang';
import { usePlace } from '../hooks/usePlace';
import type { Lang } from '../i18n';
import { resetAll } from '../store/actions';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setLanguage, setReminderDays, setReminders, setVoice } from '../store/settingsSlice';
import { colors, spacing } from '../theme';
import { hapticTap } from '../utils/haptics';
import { REMINDABLE_SPECIALS, syncReminders } from '../utils/reminders';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { tr } = useLang();
  const dispatch = useAppDispatch();
  const place = usePlace();
  const { language, voice, reminders, reminderDays: storedReminderDays } = useAppSelector((s) => s.settings);
  const reminderDays = storedReminderDays ?? [];
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);
  const bottomInset = useBottomInset();

  const toggleReminders = async (v: boolean) => {
    try {
      const nextDays = v && reminderDays.length === 0 ? REMINDABLE_SPECIALS.slice(0, 8) : reminderDays;
      const res = await syncReminders(v, place, birthRashi, language, nextDays);
      if (res.ok) {
        if (v && reminderDays.length === 0) dispatch(setReminderDays(nextDays));
        dispatch(setReminders(v));
      } else {
        Alert.alert(t('settings.remindersDenied'));
      }
    } catch {
      Alert.alert(t('settings.remindersDenied'));
    }
  };

  const toggleDay = async (id: SpecialId) => {
    hapticTap();
    const nextDays = reminderDays.includes(id)
      ? reminderDays.filter((x) => x !== id)
      : [...reminderDays, id];
    dispatch(setReminderDays(nextDays));
    if (reminders) {
      const enabled = nextDays.length > 0;
      await syncReminders(enabled, place, birthRashi, language, nextDays).catch(() => {});
      if (!enabled) dispatch(setReminders(false));
    }
  };

  const confirmReset = () =>
    Alert.alert(t('settings.resetConfirm'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => dispatch(resetAll()) },
    ]);

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <Card style={styles.gap}>
        <SectionHeader icon="translate" title={t('settings.language')} />
        <Segmented<Lang>
          value={language}
          onChange={(l) => dispatch(setLanguage(l))}
          options={[
            { value: 'ta', label: t('settings.tamil') },
            { value: 'en', label: t('settings.english') },
          ]}
        />
      </Card>

      <Card style={styles.gap}>
        <View style={styles.row}>
          <AppText bold style={styles.flex}>
            {t('settings.voice')}
          </AppText>
          <Switch
            value={voice}
            onValueChange={(v) => {
              dispatch(setVoice(v));
            }}
            trackColor={{ true: colors.primary }}
          />
        </View>
        <AppText size={12} color={colors.muted}>
          {t('settings.voiceHint')}
        </AppText>
      </Card>

      <Card style={styles.gap}>
        <View style={styles.row}>
          <AppText bold style={styles.flex}>
            {t('settings.reminders')}
          </AppText>
          <Switch
            value={Boolean(reminders)}
            onValueChange={toggleReminders}
            trackColor={{ true: colors.primary }}
          />
        </View>
        <AppText size={12} color={colors.muted}>
          {t('settings.remindersHint')}
        </AppText>
        {reminders ? (
          <View style={styles.wrap}>
            {REMINDABLE_SPECIALS.map((id) => {
              const selected = reminderDays.includes(id);
              const c = OBSERVANCE_COLOR[id];
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => void toggleDay(id)}
                  style={[
                    styles.dayChip,
                    selected && { backgroundColor: c + '1A', borderColor: c },
                  ]}
                >
                  <ObservanceIcon id={id} size={14} />
                  <AppText size={12} bold={selected} color={selected ? c : colors.muted}>
                    {tr(SPECIAL_DAYS[id])}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </Card>

      <Card style={styles.gap}>
        <SectionHeader icon="information-outline" title={t('settings.about')} />
        <AppText size={14}>{t('settings.aboutText')}</AppText>
        <Button
          title={t('settings.privacyPolicy')}
          icon="shield-check-outline"
          variant="outline"
          onPress={() => void Linking.openURL('https://svkarthi.github.io/nalla-neram/privacy.html')}
        />
        <AppText size={12} color={colors.muted}>
          {t('settings.version', { value: Constants.expoConfig?.version ?? '1.0.0' })}
        </AppText>
      </Card>

      <Button title={t('settings.resetData')} icon="trash-can-outline" variant="danger" onPress={confirmReset} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: colors.bg },
  gap: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  dayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
