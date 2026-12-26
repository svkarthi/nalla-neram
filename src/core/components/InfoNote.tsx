import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationContext } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { type ComponentRef, useContext, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { RITUAL_FESTIVAL_IDS } from '../../features/nalla-neram/festivalTimings';
import type { CivilDate } from '../astro/time';
import { GUIDES, relatedTopics, type Topic } from '../data/guides';
import { useLang } from '../hooks/useLang';
import type { RootStackParamList } from '../navigation/types';
import { spacing } from '../theme';
import { useTheme } from '../themeContext';
import { hapticTap } from '../utils/haptics';
import BottomSheet from './BottomSheet';
import { AppText, Button } from './ui';

type Props = { topic: Topic; title?: string; color?: string; showTitle?: boolean; date?: CivilDate };

/** Mount only the open note, even on calendars with many observances. */
export default function InfoNote({ topic, title, color, showTitle, date }: Props) {
  const { t } = useTranslation();
  const { tr } = useLang();
  const { colors, touchMin } = useTheme();
  const [open, setOpen] = useState(false);
  const label = title ?? tr(GUIDES[topic].title);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.infoAbout', { topic: label })}
        onPress={(e) => {
          e?.stopPropagation?.();
          Keyboard.dismiss();
          hapticTap();
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.trigger, { minWidth: touchMin, minHeight: touchMin },
          pressed && { opacity: 0.65 },
        ]}
      >
        <MaterialCommunityIcons name="information-outline" size={19} color={color ?? colors.muted} />
        {showTitle && <AppText bold size={14} color={colors.primaryDark} style={styles.shrink}>{label}</AppText>}
      </Pressable>
      {open && <GuideSheet topic={topic} date={date} onClose={() => setOpen(false)} />}
    </>
  );
}

export function GuideSheet({ topic, onClose, date }: { topic: Topic; onClose: () => void; date?: CivilDate }) {
  const { t } = useTranslation();
  const { tr } = useLang();
  const { colors, touchMin } = useTheme();
  const navigation = useContext(NavigationContext) as NativeStackNavigationProp<RootStackParamList> | undefined;
  const [child, setChild] = useState<Topic>();
  const current = child ?? topic;
  const guide = GUIDES[current];
  const festival = RITUAL_FESTIVAL_IDS.find(id => id === current);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);
  const web = Platform.OS === 'web';

  // Only the localized public explanation is captured, never the screen behind it.
  const share = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const { captureRef, releaseCapture } = await import('react-native-view-shot');
      if (web) {
        await document.fonts.ready;
        const link = document.createElement('a');
        link.href = await captureRef(card, { format: 'png', result: 'data-uri' });
        link.download = 'nalla-neram-' + current + '.png';
        link.click();
      } else {
        const sharing = await import('expo-sharing');
        if (!(await sharing.isAvailableAsync())) throw new Error('Sharing unavailable');
        const uri = await captureRef(card, { format: 'png', result: 'tmpfile' });
        try {
          await sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: tr(guide.title) });
        } finally {
          releaseCapture(uri);
        }
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const changeTopic = (next?: Topic) => {
    setFailed(false);
    setChild(next);
  };
  return (
    <BottomSheet visible onClose={onClose} maxHeight="90%">
      <ScrollView testID="guide-scroll" key={current} style={styles.shrink} contentContainerStyle={styles.content}>
        <View ref={card} collapsable={false} style={[styles.card, { backgroundColor: colors.card }]}>
          <AppText size={12} bold color={colors.muted}>{t('home.title')} · {t('terms.title')}</AppText>
          <AppText size={19} bold accessibilityRole="header" color={colors.primaryDark}>{tr(guide.title)}</AppText>
          <AppText selectable size={15}>{tr(guide.meaning)}</AppText>
          <AppText size={14} bold color={colors.primaryDark}>{t('terms.use')}</AppText>
          <AppText selectable size={15}>{tr(guide.use)}</AppText>
          <View style={[styles.example, { backgroundColor: colors.primaryBg }]}>
            <AppText size={14} bold color={colors.primaryDark}>{t('terms.example')}</AppText>
            <AppText selectable size={14}>{tr(guide.example)}</AppText>
          </View>
        </View>
        {navigation && festival && (
          <Button variant="outline" title={t('nallaNeram:festival.button')} icon="oil-lamp" onPress={() => {
            onClose();
            navigation.navigate('NallaNeram', { date: festival === topic ? date : undefined, festival, requestId: Date.now() });
          }} />
        )}
        {!child && relatedTopics[topic]?.map(id => (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={tr(GUIDES[id].title)}
            disabled={busy} onPress={() => changeTopic(id)}
            style={[styles.link, { minHeight: touchMin, borderBottomColor: colors.border }]}>
            <AppText size={14} bold color={colors.primaryDark} style={styles.shrink}>{tr(GUIDES[id].title)}</AppText>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
          </Pressable>
        ))}
        {navigation && (
          <Button variant="outline" title={t('terms.rules')} icon="book-open-variant" onPress={() => {
            onClose();
            navigation.navigate('Rulebook', { section: guide.section });
          }} />
        )}
        <Button variant="outline" title={t(web ? 'common.download' : 'common.share')}
          accessibilityLabel={t(web ? 'terms.download' : 'terms.share')} icon={web ? 'download' : 'share-variant-outline'}
          disabled={busy} onPress={() => void share()} />
        {failed && <AppText accessibilityRole="alert" color={colors.bad} size={13}>{t('terms.failed')}</AppText>}
      </ScrollView>
      <View style={styles.footer}>
        {child && <Button style={styles.flex} variant="outline" title={t('terms.back')} disabled={busy} onPress={() => changeTopic()} />}
        <Button style={styles.flex} title={t('common.close')} onPress={onClose} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', maxWidth: '100%' },
  content: { gap: spacing.sm },
  card: { borderRadius: 16, padding: spacing.md, gap: spacing.sm },
  example: { padding: spacing.sm, borderRadius: 10, gap: 4 },
  footer: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  shrink: { flexShrink: 1, minHeight: 0 },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, paddingHorizontal: 6 },
});
