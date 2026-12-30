import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { nearestPlace, PLACES } from '../astro/places';
import { formatClock } from '../astro/time';
import { useLang } from '../hooks/useLang';
import { useNow } from '../hooks/useNow';
import { usePlace } from '../hooks/usePlace';
import { setPlace } from '../store/profileSlice';
import { useAppDispatch } from '../store/hooks';
import { useTheme } from '../themeContext';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import BottomSheet from './BottomSheet';
import { AppText, Button } from './ui';

type Props = {
  /** Use `'hero'` on dark temple-maroon hero cards (e.g. HomeScreen). */
  selection?: { place: ReturnType<typeof usePlace>; onChange: (id: string) => void };
  variant?: 'default' | 'hero';
  /** Optional prefix text shown before the city name (e.g. Tamil year). */
  prefixText?: string;
  /** U2: Explicit sheet/context label distinguishing Current, Birthplace, or Wedding venue. */
  label?: string;
};

const CITY_ALIASES: Record<string, string[]> = {
  chennai: ['madras', 'சென்னை'],
  madurai: ['மதுரை'],
  coimbatore: ['kovai', 'cbe', 'கோவை'],
  trichy: ['tiruchirappalli', 'tiruchy', 'திருச்சி'],
  tiruchirappalli: ['trichy', 'tiruchy', 'திருச்சி'],
  salem: ['சேலம்'],
  tirunelveli: ['nellai', 'நெல்லை'],
  thanjavur: ['tanjore', 'தஞ்சாவூர்'],
  pondicherry: ['puducherry', 'pondy', 'பாண்டி'],
  puducherry: ['pondicherry', 'pondy', 'பாண்டி'],
  bengaluru: ['bangalore', 'blr', 'பெங்களூரு'],
  bangalore: ['bengaluru', 'blr', 'பெங்களூரு'],
  kochi: ['cochin', 'கொச்சி'],
  thiruvananthapuram: ['trivandrum', 'திருவனந்தபுரம்'],
  thoothukudi: ['tuticorin', 'தூத்துக்குடி'],
  kanyakumari: ['kanniyakumari', 'cape comorin', 'கன்னியாகுமரி'],
  mumbai: ['bombay', 'மும்பை'],
  kolkata: ['calcutta', 'கொல்கத்தா'],
};

export function placeMatchesQuery(place: { id: string; name: { ta: string; en: string }; timeZone?: string }, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const aliases = CITY_ALIASES[place.id] ?? [];
  return (
    place.name.ta.toLowerCase().includes(q) ||
    place.name.en.toLowerCase().includes(q) ||
    place.id.toLowerCase().includes(q) ||
    (place.timeZone ?? '').toLowerCase().includes(q) ||
    aliases.some((a) => a.toLowerCase().includes(q))
  );
}

/**
 * U2: Searchable city picker with Tamil & English aliases, selected local time,
 * timezone label, and non-blocking nearest-city fallback.
 */
export default function PlacePicker({ variant = 'default', prefixText, selection, label }: Props = {}) {
  const { t } = useTranslation();
  const { tr } = useLang();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const current = usePlace();
  const now = useNow(60_000);
  const place = selection?.place ?? current;
  const select = (id: string) => {
    if (selection) selection.onChange(id);
    else dispatch(setPlace(id));
  };
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const isHero = variant === 'hero';
  const sheetTitle = label ?? t('place.choose');

  const filtered = useMemo(() => PLACES.filter((p) => placeMatchesQuery(p, query)), [query]);

  const detectCity = async () => {
    setDetecting(true);
    setStatusMsg(null);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        setStatusMsg(t('place.detectFailed'));
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const closest = nearestPlace(pos.coords.latitude, pos.coords.longitude);
      select(closest.id);
      setStatusMsg(t('place.nearestNote', { city: tr(closest.name) }));
      hapticSuccess();
      setOpen(false);
    } catch {
      setStatusMsg(t('place.detectFailed'));
    } finally {
      setDetecting(false);
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={sheetTitle}
        accessibilityValue={{ text: tr(place.name) }}
        hitSlop={5}
        onPress={(e) => {
          e.stopPropagation?.();
          hapticTap();
          setQuery('');
          setStatusMsg(null);
          setOpen(true);
        }}
        style={({ pressed }) => [
          isHero
            ? styles.heroButton
            : [styles.button, { borderColor: colors.border, backgroundColor: colors.card }],
          pressed && { opacity: 0.75 },
        ]}
      >
        <Ionicons name="location-sharp" size={isHero ? 13 : 15} color={isHero ? colors.heroAccent : colors.primary} />
        <AppText
          size={isHero ? 12 : 13}
          color={isHero ? colors.heroMuted : colors.primaryDark}
          bold={!isHero}
          numberOfLines={isHero ? 1 : 2}
          style={styles.label}
        >
          {prefixText ? `${prefixText}${tr(place.name)}` : tr(place.name)}
        </AppText>
        <Ionicons name="chevron-down" size={isHero ? 12 : 14} color={isHero ? colors.heroAccent : colors.primary} />
      </Pressable>

      <BottomSheet visible={open} title={sheetTitle} onClose={() => setOpen(false)} maxHeight="80%">
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('place.searchPlaceholder')}
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { borderColor: colors.border, backgroundColor: colors.card, color: colors.text }]}
        />
        <Button
          title={detecting ? t('place.detecting') : t('place.detect')}
          icon="crosshairs-gps"
          variant="outline"
          disabled={detecting}
          onPress={detectCity}
        />
        {statusMsg ? (
          <AppText size={12} color={colors.ok}>
            {statusMsg}
          </AppText>
        ) : null}
        <FlatList
          data={filtered}
          keyExtractor={(p) => p.id}
          style={styles.list}
          ListEmptyComponent={
            <AppText size={13} color={colors.muted} center style={styles.empty}>
              {t('place.noMatch')}
            </AppText>
          }
          renderItem={({ item }) => {
            const selected = item.id === place.id;
            const localNow = formatClock(now.getTime(), item);
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  hapticTap();
                  select(item.id);
                  setOpen(false);
                }}
                style={({ pressed }) => [
                  styles.option,
                  selected && { backgroundColor: colors.surface },
                  pressed && { opacity: 0.75 },
                ]}
              >
                <View style={styles.flex}>
                  <AppText bold={selected} color={selected ? colors.primaryDark : colors.text}>
                    {tr(item.name)}
                  </AppText>
                  <AppText size={11} color={colors.muted}>
                    {t('place.localTime', { time: localNow })} · {item.timeZone ?? `UTC${item.utcOffsetMin >= 0 ? '+' : ''}${item.utcOffsetMin / 60}`}
                  </AppText>
                </View>
                {selected ? <Ionicons name="checkmark-circle" size={18} color={colors.primary} /> : null}
              </Pressable>
            );
          }}
        />
        <Button title={t('common.cancel')} variant="outline" onPress={() => setOpen(false)} />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexShrink: 1,
    minHeight: 40,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    minHeight: 36,
    maxWidth: '100%',
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginLeft: -8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 248, 236, 0.08)',
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  label: { flexShrink: 1 },
  list: { flexGrow: 0 },
  empty: { paddingVertical: 16 },
  flex: { flex: 1 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    minHeight: 50,
  },
});
