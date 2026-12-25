import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { FlatList, Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GuideSheet } from '../components/InfoNote';
import { AppText, useBottomInset } from '../components/ui';
import { GUIDES, findTopics, type Topic } from '../data/guides';
import { useLang } from '../hooks/useLang';
import { spacing } from '../theme';
import { useTheme } from '../themeContext';

export function TermRow({ topic, onSelect }: { topic: Topic; onSelect: (topic: Topic) => void }) {
  const { tr } = useLang();
  const { colors, touchMin } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={() => { Keyboard.dismiss(); onSelect(topic); }}
      style={({ pressed }) => [styles.row, { minHeight: touchMin, borderBottomColor: colors.border, opacity: pressed ? 0.65 : 1 }]}>
      <AppText style={styles.flex} size={15} bold color={colors.primaryDark}>{tr(GUIDES[topic].title)}</AppText>
      <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
    </Pressable>
  );
}

export default function GlossaryScreen({ route }: { route?: { params?: { query?: string } } }) {
  const { t } = useTranslation();
  const { colors, fontScaleFactor, touchMin } = useTheme();
  const bottom = useBottomInset();
  const [query, setQuery] = useState(route?.params?.query ?? '');
  const [topic, setTopic] = useState<Topic>();
  const items = useMemo(() => findTopics(query), [query]);
  return (
    <View style={[styles.page, { backgroundColor: colors.bg }]}>
      <View style={[styles.search, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
        <TextInput value={query} onChangeText={setQuery} autoCorrect={false}
          placeholder={t('terms.search')} accessibilityLabel={t('terms.search')} placeholderTextColor={colors.muted}
          style={[styles.flex, { minHeight: touchMin, color: colors.text, fontSize: 15 * fontScaleFactor }]} />
        {query.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.clear')} onPress={() => setQuery('')}
            style={{ width: touchMin, height: touchMin, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialCommunityIcons name="close-circle" size={20} color={colors.muted} />
          </Pressable>
        )}
      </View>
      <FlatList data={items} keyExtractor={item => item} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: bottom }}
        ListEmptyComponent={<AppText center color={colors.muted}>{t('search.noResults')}</AppText>}
        renderItem={({ item }) => <TermRow topic={item} onSelect={setTopic} />} />
      {topic && <GuideSheet topic={topic} onClose={() => setTopic(undefined)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, paddingLeft: 12, borderRadius: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
