import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Card, Chip, IconBadge, Segmented, useBottomInset } from '@core/components/ui';
import { ROOMS } from '../data/rooms';
import { DIRECTION_INFO, ZONE_BY_ID } from '../data/zones';
import { useLang } from '@core/hooks/useLang';
import type { VastuStackParamList } from '../navigation/types';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticTap } from '@core/utils/haptics';

type Section = 'rooms' | 'directions';

export default function GuideScreen() {
  const { t } = useTranslation('vastu');
  const { tr } = useLang();
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<VastuStackParamList>>();
  const [section, setSection] = useState<Section>('rooms');
  const bottomInset = useBottomInset();

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.bg, paddingBottom: bottomInset }]}>
      <View style={styles.toolRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('traditional.manaiyadi')}
          onPress={() => {
            hapticTap();
            navigation.navigate('Manaiyadi');
          }}
          style={({ pressed }) => [styles.toolCell, pressed && styles.pressed]}
        >
          <Card style={styles.toolCard}>
            <IconBadge icon="ruler" size={38} color={colors.primary} bg={colors.primaryBg} />
            <AppText bold size={14} color={colors.primaryDark} center>
              {t('guide.manaiyadiShort')}
            </AppText>
            <AppText size={12} color={colors.muted} center>
              {t('guide.manaiyadiSub')}
            </AppText>
          </Card>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('traditional.vastuDays')}
          onPress={() => {
            hapticTap();
            navigation.navigate('VastuDays');
          }}
          style={({ pressed }) => [styles.toolCell, pressed && styles.pressed]}
        >
          <Card style={styles.toolCard}>
            <IconBadge icon="calendar-outline" size={38} color={colors.good} bg={colors.goodBg} />
            <AppText bold size={14} color={colors.primaryDark} center>
              {t('guide.vastuDaysShort')}
            </AppText>
            <AppText size={12} color={colors.muted} center>
              {t('guide.vastuDaysSub')}
            </AppText>
          </Card>
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('entrance.title')}
        onPress={() => {
          hapticTap();
          navigation.navigate('EntranceFinder');
        }}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Card style={styles.roomCard}>
          <IconBadge icon="door-open" size={42} color={colors.primaryDark} bg={colors.surface} />
          <View style={styles.flex}>
            <AppText bold color={colors.primaryDark}>
              {t('guide.entranceShort')}
            </AppText>
            <AppText size={12} color={colors.muted}>
              {t('guide.entranceSub')}
            </AppText>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
        </Card>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('plot.title')}
        onPress={() => {
          hapticTap();
          navigation.navigate('PlotGuide');
        }}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Card style={styles.roomCard}>
          <IconBadge icon="vector-polygon" size={42} color={colors.ok} bg={colors.okBg} />
          <View style={styles.flex}>
            <AppText bold color={colors.primaryDark}>
              {t('guide.plotShort')}
            </AppText>
            <AppText size={12} color={colors.muted}>
              {t('guide.plotSub')}
            </AppText>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
        </Card>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('checklist.title')}
        onPress={() => {
          hapticTap();
          navigation.navigate('HomeChecklist');
        }}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Card style={styles.roomCard}>
          <IconBadge icon="clipboard-check-outline" size={42} color={colors.good} bg={colors.goodBg} />
          <View style={styles.flex}>
            <AppText bold color={colors.primaryDark}>
              {t('guide.checklistShort')}
            </AppText>
            <AppText size={12} color={colors.muted}>
              {t('guide.checklistSub')}
            </AppText>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
        </Card>
      </Pressable>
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
                    {room.weight === 2 ? <Chip label={t('guide.critical')} color={colors.primary} style={styles.noMargin} /> : null}
                  </View>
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
  container: { padding: spacing.md, gap: spacing.md },
  toolRow: { flexDirection: 'row', gap: spacing.sm },
  toolCell: { flex: 1 },
  toolCard: { flexGrow: 1, alignItems: 'center', gap: 4, paddingVertical: spacing.sm + 4, paddingHorizontal: spacing.sm },
  flex: { flex: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  roomCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 },
  dirCard: { gap: spacing.xs, alignItems: 'flex-start' },
  noMargin: { alignSelf: 'flex-start', marginTop: 4, marginRight: 0, marginBottom: 0 },
});
