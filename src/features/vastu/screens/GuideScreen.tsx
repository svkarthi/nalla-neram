import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Button, Card, Chip, IconBadge, Segmented, useBottomInset } from '@core/components/ui';
import { ROOMS } from '../data/rooms';
import { DIRECTION_INFO, ZONE_BY_ID } from '../data/zones';
import { useLang } from '@core/hooks/useLang';
import type { VastuStackParamList } from '../navigation/types';
import { colors, spacing } from '@core/theme';
import { hapticTap } from '@core/utils/haptics';

type Section = 'rooms' | 'directions';

export default function GuideScreen() {
  const { t } = useTranslation('vastu');
  const { tr } = useLang();
  const navigation = useNavigation<NativeStackNavigationProp<VastuStackParamList>>();
  const [section, setSection] = useState<Section>('rooms');
  const bottomInset = useBottomInset();

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingBottom: bottomInset }]}>
      <Card style={styles.tools}>
        <Button title={t('traditional.manaiyadi')} icon="ruler" variant="outline" onPress={() => navigation.navigate('Manaiyadi')} />
        <Button title={t('traditional.vastuDays')} icon="calendar-outline" variant="outline" onPress={() => navigation.navigate('VastuDays')} />
      </Card>
      <Segmented
        value={section}
        onChange={setSection}
        options={[
          { value: 'rooms', label: t('guide.rooms') },
          { value: 'directions', label: t('guide.directions') },
        ]}
      />

      {section === 'rooms'
        ? ROOMS.map((room) => {
            const idealNames = room.ideal.map((z) => tr(ZONE_BY_ID[z].name));
            const preview = idealNames.slice(0, 3).join(' · ');
            const extra = idealNames.length > 3 ? ` · ${t('guide.moreDirections', { count: idealNames.length - 3 })}` : '';
            return (
              <Pressable
                key={room.id}
                accessibilityRole="button"
                accessibilityLabel={`${tr(room.name)}${room.weight === 2 ? ` · ${t('guide.critical')}` : ''} · ${t('guide.ideal')}: ${idealNames.join(', ')}`}
                accessibilityHint={t('guide.openRoomHint')}
                onPress={() => {
                  hapticTap();
                  navigation.navigate('RoomDetail', { roomId: room.id });
                }}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Card style={styles.roomCard}>
                  <IconBadge icon={room.icon} size={42} color={colors.primary} bg={colors.primaryBg} />
                  <View style={styles.flex}>
                    <AppText bold>{tr(room.name)}</AppText>
                    <AppText size={13} color={colors.muted}>
                      {preview}{extra}
                    </AppText>
                  </View>
                  {room.weight === 2 ? <Chip label={t('guide.critical')} color={colors.primary} style={styles.noMargin} /> : null}
                  <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
                </Card>
              </Pressable>
            );
          })
        : DIRECTION_INFO.map((d) => (
            <Card key={d.id} style={styles.dirCard}>
              <AppText bold size={18} color={colors.primaryDark}>
                {tr(ZONE_BY_ID[d.id].name)}
              </AppText>
              <Chip label={t('guide.element', { value: tr(d.element) })} color={colors.primary} />
              <AppText size={14}>{tr(d.about)}</AppText>
            </Card>
          ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md, backgroundColor: colors.bg },
  tools: { gap: spacing.sm },
  flex: { flex: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  roomCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 },
  dirCard: { gap: spacing.xs, alignItems: 'flex-start' },
  noMargin: { marginRight: 0, marginBottom: 0 },
});
