import Constants from 'expo-constants';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Alert, Platform, Linking, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatClock } from '../astro/time';
import { usePlace } from '../hooks/usePlace';
import type { SpecialId } from '../astro/specialDays';
import ConfirmDialog from '../components/ConfirmDialog';
import ReminderDayChip from '../components/ReminderDayChip';
import { AppText, Button, Card, SectionHeader, Segmented, Stepper, useBottomInset } from '../components/ui';
import { useLang } from '../hooks/useLang';
import type { Lang } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { resetAll } from '../store/actions';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { removeAllOwnedPlanImages } from '../../features/vastu/utils/planImages';
import {
  setLanguage,
  setMorningMinutes,
  setMorningSummary,
  setReminderDays,
  setReminders,
  setSeniorMode,
  setSummaryRahu,
  setThemeMode,
  setVoice,
} from '../store/settingsSlice';
import { spacing, type ThemeMode } from '../theme';
import { useTheme } from '../themeContext';
import { hapticTap } from '../utils/haptics';
import { openPlayStoreListing } from '../utils/storeReview';
import { formatProfileSummary } from '../utils/profile';
import { REMINDABLE_SPECIALS, allowReminders } from '../utils/reminders';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { tr } = useLang();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const planProperties = useAppSelector((s) => s.plan.properties) ?? [];
  const planImageUri = useAppSelector((s) => s.plan.imageUri);
  const place = usePlace();
  const {
    morningSummary = false,
    morningMinutes = 420,
    summaryRahu = true,
    language,
    voice,
    reminders,
    reminderDays: storedReminderDays,
    themeMode = 'light',
    seniorMode = false,
  } = useAppSelector((s) => s.settings);
  const reminderDays = storedReminderDays ?? [];
  const birthNakshatra = useAppSelector((s) => s.profile.birthNakshatra);
  const birthRashi = useAppSelector((s) => s.profile.birthRashi);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const profileSummary = formatProfileSummary(birthNakshatra, birthRashi, tr);
  const bottomInset = useBottomInset();
  const [resetOpen, setResetOpen] = useState(false);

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
    const next = reminderDays.includes(id) ? reminderDays.filter((day) => day !== id) : [...reminderDays, id];
    dispatch(setReminderDays(next));
    if (!next.length) dispatch(setReminders(false));
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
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

      {/* N5 & N8: Appearance (Light/Dark/System) + Large text mode with live preview */}
      <Card style={styles.gap}>
        <SectionHeader icon="palette-outline" title={t('appearance.title')} />
        <AppText size={12} bold color={colors.muted}>
          {t('appearance.themeLabel')}
        </AppText>
        <Segmented<ThemeMode>
          value={themeMode}
          onChange={(m) => dispatch(setThemeMode(m))}
          options={[
            { value: 'light', label: t('appearance.light') },
            { value: 'dark', label: t('appearance.dark') },
            { value: 'system', label: t('appearance.system') },
          ]}
        />
        <View style={styles.row}>
          <AppText bold size={14} color={colors.text} style={styles.flex}>
            {t('appearance.seniorTitle')}
          </AppText>
          <Switch
            accessibilityLabel={t('appearance.seniorTitle')}
            value={seniorMode}
            onValueChange={(v) => { dispatch(setSeniorMode(v)); }}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
        <View style={[styles.previewBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText bold size={14} color={colors.primaryDark}>
            {t('appearance.previewText')}
          </AppText>
        </View>
      </Card>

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
        <SectionHeader
          icon="volume-high"
          title={t('settings.voice')}
          right={
            <Switch
              accessibilityLabel={t('settings.voice')}
              value={voice}
              onValueChange={(v) => { dispatch(setVoice(v)); }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          }
        />
        <AppText size={12} color={colors.muted}>
          {t('settings.voiceHint')}
        </AppText>
      </Card>

      <Card style={styles.gap}>
        <SectionHeader
          icon="bell-outline"
          title={t('settings.reminders')}
          right={
            <Switch
              disabled={Platform.OS === 'web'}
              accessibilityLabel={t('settings.reminders')}
              value={Platform.OS !== 'web' && Boolean(reminders)}
              onValueChange={(v) => void toggleReminders(v)}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          }
        />
        <AppText size={12} color={colors.muted}>
          {t(Platform.OS === 'web' ? 'settings.webAlerts' : 'settings.remindersHint')}
        </AppText>
        {reminders && Platform.OS !== 'web' ? (
          <View style={styles.wrap}>
            {REMINDABLE_SPECIALS.map((id) => (
              <ReminderDayChip
                key={id}
                id={id}
                selected={reminderDays.includes(id)}
                onPress={() => toggleDay(id)}
              />
            ))}
          </View>
        ) : null}
      </Card>

      <Card style={styles.gap}>
        <SectionHeader
          icon="weather-sunset-up"
          title={t('settings.morning')}
          right={
            <Switch
              accessibilityLabel={t('settings.morning')}
              disabled={Platform.OS === 'web'}
              value={Platform.OS !== 'web' && morningSummary}
              onValueChange={(v) => void toggleReminders(v, true)}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          }
        />
        <AppText size={13} color={colors.muted}>
          {Platform.OS === 'web' ? t('settings.webAlerts') : t('settings.morningHint', { city: tr(place.name) })}
        </AppText>
        {morningSummary && Platform.OS !== 'web' && (
          <>
            <Stepper
              label={`${t('settings.alertTime')} · ${formatClock(new Date(morningMinutes * 60000), 0)}`}
              onPrev={() => dispatch(setMorningMinutes(morningMinutes <= 240 ? 690 : morningMinutes - 15))}
              onNext={() => dispatch(setMorningMinutes(morningMinutes >= 690 ? 240 : morningMinutes + 15))}
            />
            <View style={styles.row}>
              <AppText size={14} style={styles.flex}>
                {t('settings.includeRahu')}
              </AppText>
              <Switch
                accessibilityLabel={t('settings.includeRahu')}
                value={summaryRahu}
                onValueChange={(v) => { dispatch(setSummaryRahu(v)); }}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </>
        )}
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('rulebook.title')}
        onPress={() => {
          hapticTap();
          navigation.navigate('Rulebook');
        }}
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <Card style={styles.profileCard}>
          <MaterialCommunityIcons name="book-open-variant" size={22} color={colors.primary} />
          <View style={styles.flex}>
            <AppText bold size={14} color={colors.primaryDark}>
              {t('rulebook.title')}
            </AppText>
            <AppText size={12} color={colors.muted}>
              {t('rulebook.subtitle')}
            </AppText>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.primary} />
        </Card>
      </Pressable>

      <Card style={styles.gap}>
        <SectionHeader icon="information-outline" title={t('settings.about')} />
        <AppText size={14}>{t('settings.aboutText')}</AppText>
        <Button
          title={t('settings.rateApp')}
          icon="star-outline"
          variant="outline"
          onPress={() => void openPlayStoreListing()}
        />
        <Button
          title={t('settings.privacyPolicy')}
          icon="shield-check-outline"
          variant="outline"
          onPress={() => void Linking.openURL('https://svkarthi.github.io/nalla-neram/privacy.html')}
        />
        <AppText size={12} color={colors.muted}>
          {t('settings.version', { value: Constants.expoConfig?.version ?? '1.15.0' })}
        </AppText>
      </Card>

      <Button
        title={t('settings.resetData')}
        icon="trash-can-outline"
        variant="danger"
        onPress={() => setResetOpen(true)}
      />

      <ConfirmDialog
        visible={resetOpen}
        title={t('settings.resetData')}
        message={t('settings.resetConfirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          setResetOpen(false);
          removeAllOwnedPlanImages(planProperties, planImageUri);
          dispatch(resetAll());
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  gap: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 12 },
  previewBox: { borderWidth: 1, borderRadius: 10, padding: 10 },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
});
