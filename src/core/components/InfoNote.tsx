import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../themeContext';
import { hapticTap } from '../utils/haptics';
import BottomSheet from './BottomSheet';
import { AppText, Button } from './ui';

type Props = {
  title: string;
  text: string;
  /** Optional explicit accessible label; defaults to localized "Information about <title>". */
  accessibilityLabel?: string;
  /** Optional icon color override (e.g. light color on dark hero cards). */
  color?: string;
};

/** Small info button with topic-specific accessible label (N5) and 44x44 minimum hit area. */
export default function InfoNote({ title, text, accessibilityLabel, color }: Props) {
  const { t } = useTranslation();
  const { colors, touchMin } = useTheme();
  const [open, setOpen] = useState(false);

  const label = accessibilityLabel ?? t('common.infoAbout', { topic: title, defaultValue: `${t('common.info')}: ${title}` });

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={10}
        onPress={(e) => {
          e.stopPropagation?.();
          hapticTap();
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.btn,
          { minWidth: touchMin, minHeight: touchMin },
          pressed && { opacity: 0.65 },
        ]}
      >
        <MaterialCommunityIcons name="information-outline" size={18} color={color ?? colors.muted} />
      </Pressable>
      <BottomSheet visible={open} title={title} onClose={() => setOpen(false)} maxHeight="60%">
        <AppText size={14} color={colors.text}>
          {text}
        </AppText>
        <Button title={t('common.close')} variant="outline" onPress={() => setOpen(false)} />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
