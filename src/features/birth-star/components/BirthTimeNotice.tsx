import { AppText, PillButton } from '@core/components/ui';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Occurrence, resolveBirth } from '../logic';

type Props = {
  resolution: ReturnType<typeof resolveBirth>;
  occurrence?: Occurrence;
  onSelect: (occurrence: Occurrence) => void;
};

export default function BirthTimeNotice({ resolution, occurrence, onSelect }: Props) {
  const { t } = useTranslation('birthStar');
  const { colors } = useTheme();
  const { problem, repeated, nearBoundary } = resolution;
  if (!problem && !repeated && !nearBoundary) return null;
  return <>
    {problem && <AppText size={13} color={colors.bad}>{t(problem)}</AppText>}
    {repeated && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {(['first', 'second'] as const).map(value => (
        <PillButton key={value} active={value === occurrence} label={t(value)} onPress={() => onSelect(value)} />
      ))}
    </View>}
    {nearBoundary && <AppText size={13} color={colors.ok}>{t('boundary')}</AppText>}
  </>;
}
