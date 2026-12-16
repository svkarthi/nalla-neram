import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '../theme';
import { hapticTap } from '../utils/haptics';
import BottomSheet from './BottomSheet';
import { AppText, Button } from './ui';

type Props = {
  title: string;
  text: string;
};

/** Small info button that opens explanatory copy in a bottom sheet. */
export default function InfoNote({ title, text }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.info')}
        hitSlop={10}
        onPress={(e) => {
          e.stopPropagation?.();
          hapticTap();
          setOpen(true);
        }}
        style={({ pressed }) => [styles.btn, pressed && { opacity: 0.65 }]}
      >
        <MaterialCommunityIcons name="information-outline" size={16} color={colors.muted} />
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
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
