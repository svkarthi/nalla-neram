import Constants from 'expo-constants';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Alert, Platform, Linking, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatClock } from '../astro/time';
import { usePlace } from '../hooks/usePlace';
import { NAKSHATRAS, RASHIS, SPECIAL_DAYS } from '../astro/names';
import type { SpecialId } from '../astro/specialDays';
import ObservanceIcon, { OBSERVANCE_COLOR } from '../components/ObservanceIcon';
import { AppText, Button, Card, SectionHeader, Segmented, Stepper, useBottomInset } from '../components/ui';
import { useLang } from '../hooks/useLang';
import type { Lang } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { resetAll } from '../store/actions';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setMorningMinutes, setMorningSummary, setSummaryRahu, setLanguage, setReminderDays, setReminders, setVoice } from '../store/settingsSlice';
import { colors, spacing } from '../theme';
import { hapticTap } from '../utils/haptics';
import { REMINDABLE_SPECIALS, allowReminders } from '../utils/reminders';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { tr } = useLang();
  const dispatch = useAppDispatch();
  const place = usePlace();
  const {
    morningSummary = false, morningMinutes = 420, summaryRahu = true,
    language, voice, reminders, reminderDays: storedReminderDays,
  } = useAppSelector(s => s.settings);
  const reminderDays = storedReminderDays ?? [];
  const birthNakshatra = useAppSelector((s) => s.profile.birthNakshatra);
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const profileSummary = [
    birthNakshatra !== null ? tr(NAKSHATRAS[birthNakshatra]) : null,
    birthRashi !== null ? tr(RASHIS[birthRashi]) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const bottomInset = useBottomInset();

  const toggleReminders = async (enabled: boolean, daily = false) => {
    if (enabled && !(await allowReminders().catch(() => false))) {
      Alert.alert(t('settings.remindersDenied'));
      return;
    }
    if (daily) {
      dispatch(setMorningSummary(enabled));
      return;
    }
    if (enabled && reminderDays.length === 0) dispatch(setReminderDays(REMINDABLE_SPECIALS.slice(0, 8)));
    dispatch(setReminders(enabled));
  };

  const toggleDay = (id: SpecialId) => {
    hapticTap();
    const next = reminderDays.includes(id) ? reminderDays.filter(day => day !== id) : [...reminderDays, id];
    dispatch(setReminderDays(next));
    if (!next.length) dispatch(setReminders(false));
  };

  const confirmReset = () =>
    Alert.alert(t('settings.resetConfirm'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => dispatch(resetAll()) },
    ]);

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('profile.title')}
        onPress={() => {
          hapticTap();
          navigation.navigate('Profile');
        }}
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <Card style={styles.profileCard}>
          <MaterialCommunityIcons name="star-four-points-outline" size={22} color={colors.primary} />
          <View style={styles.flex}>
            <AppText bold size={14} color={colors.primaryDark}>
              {t('profile.title')}
            </AppText>
            <AppText size={12} color={colors.muted}>
              {profileSummary || t('profile.hint')}
            </AppText>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.primary} />
        </Card>
      </Pressable>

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
            disabled={Platform.OS === 'web'}
            accessibilityLabel={t('settings.reminders')}
            value={Platform.OS !== 'web' && Boolean(reminders)}
            onValueChange={v => void toggleReminders(v)}
            trackColor={{ true: colors.primary }}
          />
        </View>
        <AppText size={12} color={colors.muted}>
          {t(Platform.OS === 'web' ? 'settings.webAlerts' : 'settings.remindersHint')}
        </AppText>
        {reminders && Platform.OS !== 'web' ? (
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
        <View style={styles.row}>
          <AppText bold style={styles.flex}>{t('settings.morning')}</AppText>
          <Switch
            accessibilityLabel={t('settings.morning')}
            disabled={Platform.OS === 'web'}
            value={Platform.OS !== 'web' && morningSummary}
            onValueChange={v => void toggleReminders(v, true)}
            trackColor={{ true: colors.primary }}
          />
        </View>
        <AppText size={13} color={colors.muted}>
          {Platform.OS === 'web' ? t('settings.webAlerts') : t('settings.morningHint', { city: tr(place.name) })}
        </AppText>
        {morningSummary && Platform.OS !== 'web' && <>
          <Stepper
            label={`${t('settings.alertTime')} · ${formatClock(new Date(morningMinutes * 60000), 0)}`}
            onPrev={() => dispatch(setMorningMinutes(morningMinutes <= 240 ? 690 : morningMinutes - 15))}
            onNext={() => dispatch(setMorningMinutes(morningMinutes >= 690 ? 240 : morningMinutes + 15))}
          />
          <View style={styles.row}>
            <AppText size={14} style={styles.flex}>{t('settings.includeRahu')}</AppText>
            <Switch accessibilityLabel={t('settings.includeRahu')} value={summaryRahu}
              onValueChange={v => { dispatch(setSummaryRahu(v)); }} trackColor={{ true: colors.primary }} />
          </View>
        </>}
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
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 12 },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  dayChip: {
    minHeight: 44,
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
