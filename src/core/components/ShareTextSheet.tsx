import { ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { spacing } from '../theme';
import { useTheme } from '../themeContext';
import BottomSheet from './BottomSheet';
import { AppText, Button } from './ui';

type Props = {
  title: string;
  hint?: string;
  text: string;
  onClose: () => void;
};

/** Selectable share text sheet used when native sharing is unavailable or falls back. */
export default function ShareTextSheet({ title, hint, text, onClose }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <BottomSheet visible title={title} onClose={onClose}>
      <ScrollView contentContainerStyle={styles.content}>
        {hint ? <AppText size={13} color={colors.muted}>{hint}</AppText> : null}
        <AppText selectable>{text}</AppText>
      </ScrollView>
      <Button title={t('common.close')} variant="outline" onPress={onClose} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm },
});
