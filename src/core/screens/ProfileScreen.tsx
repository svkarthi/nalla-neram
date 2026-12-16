import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NAKSHATRAS, RASHIS } from '@core/astro/names';
import { AppText, Button, Card, Chip, SectionHeader, Segmented, useBottomInset } from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { setBirthNakshatra, setBirthRashi, setDayPartBasis } from '@core/store/profileSlice';
import { colors, spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

/** Single place for the user's birth details and day-part calculation preference. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const { t: tn } = useTranslation('nallaNeram');
  const { tr } = useLang();
  const dispatch = useAppDispatch();
  const { birthNakshatra, birthRashi, dayPartBasis } = useAppSelector((s) => s.profile);
  const basis = dayPartBasis ?? 'sun';
  const bottomInset = useBottomInset();

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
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
});
