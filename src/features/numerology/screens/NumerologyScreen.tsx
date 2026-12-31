import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GREGORIAN_MONTHS } from '@core/astro/names';
import { daysInMonth } from '@core/astro/time';
import BottomSheet from '@core/components/BottomSheet';
import ExpandableSection from '@core/components/ExpandableSection';
import {
  AppText,
  Button,
  Card,
  Chip,
  PillButton,
  SectionHeader,
  Segmented,
  useBottomInset,
} from '@core/components/ui';
import { useLang } from '@core/hooks/useLang';
import { spacing } from '@core/theme';
import { useTheme } from '@core/themeContext';
import { hapticTap } from '@core/utils/haptics';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  MIN_BIRTH_YEAR,
  NUMBER_PROFILES,
  computeBirthNumbers,
  computeNameNumerology,
  computeNumberNumerology,
  computeVehicleNumerology,
  evaluateMatch,
  getLocalToday,
  type BirthDateParts,
  type BreakdownItem,
  type MatchLevel,
  type NumerologySystem,
} from '../logic';

type TabMode = 'name' | 'vehicle' | 'other';

function clampDraftDate(
  day: number,
  month: number,
  year: number,
  today: BirthDateParts,
): { day: number; month: number; year: number; adjusted: boolean } {
  let y = Math.min(today.year, Math.max(MIN_BIRTH_YEAR, year));
  let m = Math.min(12, Math.max(1, month));
  if (y === today.year && m > today.month) m = today.month;
  let maxD = daysInMonth(y, m);
  if (y === today.year && m === today.month) maxD = Math.min(maxD, today.day);
  const d = Math.min(maxD, Math.max(1, day));
  return { day: d, month: m, year: y, adjusted: d !== day };
}

export default function NumerologyScreen() {
  const { t } = useTranslation('numerology');
  const { tr } = useLang();
  const { colors, isDark, fontScaleFactor } = useTheme();
  const bottomInset = useBottomInset();
  const { width: winWidth, height: winHeight } = useWindowDimensions();

  const today = useMemo(() => getLocalToday(), []);
  const decades = useMemo(() => {
    const maxDecade = Math.floor(today.year / 10) * 10;
    const list: number[] = [];
    for (let dec = MIN_BIRTH_YEAR; dec <= maxDecade; dec += 10) {
      list.push(dec);
    }
    return list;
  }, [today.year]);

  const [tab, setTab] = useState<TabMode>('name');
  const [system, setSystem] = useState<NumerologySystem>('chaldean');

  const [nameInput, setNameInput] = useState('');
  const [vehicleInput, setVehicleInput] = useState('');
  const [otherInput, setOtherInput] = useState('');

  // Optional Birth Date for personal matching
  const [birthDate, setBirthDate] = useState<BirthDateParts | null>(null);
  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [draftYear, setDraftYear] = useState(1995);
  const [draftMonth, setDraftMonth] = useState(1);
  const [draftDay, setDraftDay] = useState(15);
  const [draftDecade, setDraftDecade] = useState(1990);
  const [dayAdjustedNotice, setDayAdjustedNotice] = useState<number | null>(null);
  const decadeScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sheetScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sheetViewportHeightRef = useRef(0);
  const dayGridYRef = useRef(0);
  const dayCellYRef = useRef<Record<number, number>>({});
  const shouldScrollSelectedDayRef = useRef(false);
  const prevDimsRef = useRef({ w: winWidth, h: winHeight });
  const draftDayRef = useRef(draftDay);
  useEffect(() => {
    draftDayRef.current = draftDay;
  }, [draftDay]);

  const [showBreakdown, setShowBreakdown] = useState(false);
  const [infoSheetOpen, setInfoSheetOpen] = useState(false);

  const methodLabel = system === 'chaldean' ? t('chaldean') : t('pythagorean');

  const birth = useMemo(
    () => (birthDate ? computeBirthNumbers(birthDate.day, birthDate.month, birthDate.year, today) : null),
    [birthDate, today],
  );

  const nameResult = useMemo(
    () => (tab === 'name' ? computeNameNumerology(nameInput, system) : null),
    [tab, nameInput, system],
  );
  const vehicleResult = useMemo(
    () => (tab === 'vehicle' ? computeVehicleNumerology(vehicleInput, system) : null),
    [tab, vehicleInput, system],
  );
  const otherResult = useMemo(
    () => (tab === 'other' ? computeNumberNumerology(otherInput, system) : null),
    [tab, otherInput, system],
  );

  const validationError = useMemo(() => {
    if (tab === 'name' && nameResult && !nameResult.valid) {
      if (nameResult.error === 'containsDigits') return t('nameErrorDigits');
      if (nameResult.error === 'containsNonLatin') return t('nameErrorNonLatin');
      return t('nameErrorNoLetters');
    }
    if (tab === 'vehicle' && vehicleResult && !vehicleResult.valid) {
      if (vehicleResult.error === 'unsupportedChars') return t('vehicleErrorUnsupported');
      if (vehicleResult.error === 'noDigits') return t('vehicleErrorNoDigits');
      if (vehicleResult.error === 'endingInLetters') return t('vehicleErrorEndingLetters');
      if (vehicleResult.error === 'missingSerial') return t('vehicleErrorMissingSerial');
      if (vehicleResult.error === 'ambiguousSerial') return t('vehicleErrorAmbiguous');
      if (vehicleResult.error === 'serialTooLong') return t('vehicleErrorSerialTooLong');
      if (vehicleResult.error === 'splitSerial') return t('vehicleErrorSplitSerial');
      return t('vehicleErrorZeroFinal', { digits: vehicleResult.lastDigits || '0000' });
    }
    if (tab === 'other' && otherResult && !otherResult.valid) {
      if (otherResult.error === 'unsupportedChars') return t('otherErrorUnsupported');
      if (otherResult.error === 'zeroTotal') return t('otherErrorZero');
      return t('otherErrorNoValues');
    }
    return null;
  }, [tab, nameResult, vehicleResult, otherResult, t]);

  const activeSummary = useMemo(() => {
    if (tab === 'name' && nameResult?.valid) {
      return {
        compound: nameResult.compound,
        root: nameResult.root,
        items: nameResult.items,
        usesLetters: true,
      };
    }
    if (tab === 'vehicle' && vehicleResult?.valid) {
      return {
        compound: vehicleResult.lastDigitsCompound,
        root: vehicleResult.lastDigitsRoot,
        items: vehicleResult.lastDigitsItems,
        usesLetters: vehicleResult.hasLetters,
      };
    }
    if (tab === 'other' && otherResult?.valid) {
      return {
        compound: otherResult.compound,
        root: otherResult.root,
        items: otherResult.items,
        usesLetters: otherResult.hasLetters,
      };
    }
    return null;
  }, [tab, nameResult, vehicleResult, otherResult]);

  const profile = activeSummary ? NUMBER_PROFILES[activeSummary.root] : null;
  const match = useMemo(
    () => (activeSummary ? evaluateMatch(activeSummary.root, birth) : null),
    [activeSummary, birth],
  );

  const showMethodSelector =
    tab === 'name' ||
    tab === 'vehicle' ||
    (tab === 'other' && Boolean(otherResult?.hasLetters));

  const matchMeta = (level: MatchLevel) => {
    if (level === 'friendly') {
      return {
        label: t('matchFriendly'),
        color: colors.good,
        bg: colors.goodBg,
        icon: 'check-circle-outline' as const,
      };
    }
    if (level === 'careful') {
      return {
        label: t('matchCareful'),
        color: colors.bad,
        bg: colors.badBg,
        icon: 'alert-circle-outline' as const,
      };
    }
    return {
      label: t('matchNeutral'),
      color: colors.ok,
      bg: colors.okBg,
      icon: 'minus-circle-outline' as const,
    };
  };

  const scrollSelectedDayIntoView = useCallback((targetDay: number) => {
    const cellY = dayCellYRef.current[targetDay];
    if (cellY === undefined) return;
    const viewportH = sheetViewportHeightRef.current;
    const absY = dayGridYRef.current + cellY;
    const centerOffset = viewportH > 0 ? Math.max(24, Math.floor((viewportH - 44) / 2)) : 72;
    const targetY = Math.max(0, absY - centerOffset);
    sheetScrollRef.current?.scrollTo({ y: targetY, animated: false });
    shouldScrollSelectedDayRef.current = false;
  }, []);

  // Keep the selected day visible only when viewport dimensions actually change (rotation/resize)
  // while the sheet is already open. Never auto-scroll on first open with no saved date or when tapping a day.
  useEffect(() => {
    const prev = prevDimsRef.current;
    const resized = prev.w !== winWidth || prev.h !== winHeight;
    prevDimsRef.current = { w: winWidth, h: winHeight };
    if (!dateSheetOpen || !resized) return;
    shouldScrollSelectedDayRef.current = true;
    const timer = setTimeout(() => {
      scrollSelectedDayIntoView(draftDayRef.current);
    }, 100);
    return () => clearTimeout(timer);
  }, [dateSheetOpen, scrollSelectedDayIntoView, winWidth, winHeight]);

  const openDateSheet = () => {
    hapticTap();
    const base = birthDate ?? {
      year: Math.min(1995, today.year),
      month: 1,
      day: 15,
    };
    const clamped = clampDraftDate(base.day, base.month, base.year, today);
    const decade = Math.floor(clamped.year / 10) * 10;
    setDraftYear(clamped.year);
    setDraftMonth(clamped.month);
    setDraftDay(clamped.day);
    setDraftDecade(decade);
    setDayAdjustedNotice(null);
    shouldScrollSelectedDayRef.current = Boolean(birthDate);
    setDateSheetOpen(true);
    const idx = decades.indexOf(decade);
    if (idx > 0) {
      setTimeout(() => {
        decadeScrollRef.current?.scrollTo({ x: Math.max(0, idx * 72 - 80), animated: false });
      }, 40);
    }
    if (birthDate) {
      setTimeout(() => {
        scrollSelectedDayIntoView(clamped.day);
      }, 80);
    } else {
      setTimeout(() => {
        sheetScrollRef.current?.scrollTo({ y: 0, animated: false });
      }, 40);
    }
  };

  const updateDraftYear = (nextYear: number) => {
    const clamped = clampDraftDate(draftDay, draftMonth, nextYear, today);
    setDraftYear(clamped.year);
    setDraftMonth(clamped.month);
    setDraftDay(clamped.day);
    setDayAdjustedNotice(clamped.adjusted ? clamped.day : null);
  };

  const updateDraftMonth = (nextMonth: number) => {
    const clamped = clampDraftDate(draftDay, nextMonth, draftYear, today);
    setDraftMonth(clamped.month);
    setDraftDay(clamped.day);
    setDayAdjustedNotice(clamped.adjusted ? clamped.day : null);
  };

  const decadeYears = useMemo(() => {
    const end = Math.min(today.year, draftDecade + 9);
    return Array.from({ length: Math.max(0, end - draftDecade + 1) }, (_, i) => draftDecade + i);
  }, [draftDecade, today.year]);

  const draftMaxMonth = draftYear === today.year ? today.month : 12;
  const draftMaxDay = useMemo(() => {
    const calMax = daysInMonth(draftYear, draftMonth);
    return draftYear === today.year && draftMonth === today.month
      ? Math.min(calMax, today.day)
      : calMax;
  }, [draftYear, draftMonth, today]);

  const applyDraftDate = () => {
    hapticTap();
    const clamped = clampDraftDate(draftDay, draftMonth, draftYear, today);
    setBirthDate({ year: clamped.year, month: clamped.month, day: clamped.day });
    setDateSheetOpen(false);
  };

  const formatDate = (d: BirthDateParts) =>
    `${d.day} ${tr(GREGORIAN_MONTHS[d.month - 1])} ${d.year}`;

  const formattedBirthDate = birthDate ? formatDate(birthDate) : null;
  const formattedDraftDate = formatDate({ day: draftDay, month: draftMonth, year: draftYear });

  const currentInput = tab === 'name' ? nameInput : tab === 'vehicle' ? vehicleInput : otherInput;
  const setCurrentInput = tab === 'name' ? setNameInput : tab === 'vehicle' ? setVehicleInput : setOtherInput;

  const renderBreakdownBlock = (items: BreakdownItem[], total: number, heading?: string) => (
    <View style={styles.breakdownWrap}>
      {heading ? (
        <AppText bold size={12} color={colors.muted}>
          {heading}
        </AppText>
      ) : null}
      <View style={styles.chipRow}>
        {items.map((it, idx) => (
          <View
            key={`${it.char}-${idx}`}
            style={[
              styles.letterPill,
              {
                backgroundColor: colors.primaryBg,
                borderColor: colors.border,
              },
            ]}
          >
            <AppText bold size={12} color={colors.primaryDark}>
              {it.char}
            </AppText>
            <AppText size={11} color={colors.muted}>
              {it.value}
            </AppText>
          </View>
        ))}
      </View>
      <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
        <AppText size={13} color={colors.muted}>
          {t('breakdownTotal')}
        </AppText>
        <AppText bold size={14} color={colors.primaryDark}>
          {total}
        </AppText>
      </View>
    </View>
  );

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.bg, paddingBottom: bottomInset },
      ]}
    >
      {/* Intro + Info guide button */}
      <View style={styles.topRow}>
        <AppText size={13} color={colors.muted} style={styles.flex}>
          {t('subtitle')}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('infoButtonLabel')}
          onPress={() => {
            hapticTap();
            setInfoSheetOpen(true);
          }}
          hitSlop={10}
          style={[styles.infoBtn, { backgroundColor: colors.primaryBg, borderColor: colors.border }]}
        >
          <MaterialCommunityIcons name="information-outline" size={20} color={colors.primaryDark} />
        </Pressable>
      </View>

      <Segmented<TabMode>
        value={tab}
        onChange={(next) => {
          setTab(next);
          setShowBreakdown(false);
        }}
        options={[
          { value: 'name', label: t('tabName') },
          { value: 'vehicle', label: t('tabVehicle') },
          { value: 'other', label: t('tabOther') },
        ]}
      />

      {/* Input & Method Card */}
      <Card style={styles.cardGap}>
        <SectionHeader
          icon={tab === 'name' ? 'alphabetical-variant' : tab === 'vehicle' ? 'car-outline' : 'dialpad'}
          title={
            tab === 'name'
              ? t('nameLabel')
              : tab === 'vehicle'
                ? t('vehicleLabel')
                : t('otherLabel')
          }
        />

        <View
          style={[
            styles.inputRow,
            {
              backgroundColor: colors.surface,
              borderColor: validationError ? colors.bad : colors.border,
            },
          ]}
        >
          <TextInput
            value={currentInput}
            onChangeText={setCurrentInput}
            placeholder={
              tab === 'name'
                ? t('namePlaceholder')
                : tab === 'vehicle'
                  ? t('vehiclePlaceholder')
                  : t('otherPlaceholder')
            }
            placeholderTextColor={colors.muted}
            autoCapitalize={tab === 'vehicle' ? 'characters' : 'words'}
            autoCorrect={false}
            accessibilityLabel={
              tab === 'name'
                ? t('nameLabel')
                : tab === 'vehicle'
                  ? t('vehicleLabel')
                  : t('otherLabel')
            }
            style={[styles.textInput, { color: colors.text }]}
          />
          {currentInput.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('reset')}
              onPress={() => {
                hapticTap();
                setCurrentInput('');
              }}
              hitSlop={10}
              style={styles.clearBtn}
            >
              <MaterialCommunityIcons name="close-circle" size={20} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        {validationError ? (
          <View style={[styles.errorBox, { backgroundColor: colors.badBg, borderColor: colors.bad }]}>
            <MaterialCommunityIcons name="alert-circle-outline" size={18} color={colors.bad} />
            <AppText size={12} color={colors.bad} style={styles.flex}>
              {validationError}
            </AppText>
          </View>
        ) : null}

        {tab === 'other' && otherResult?.valid && otherResult.hasLetters ? (
          <AppText size={12} color={colors.muted}>
            {t('otherHasLetters', { method: methodLabel })}
          </AppText>
        ) : null}

        {showMethodSelector ? (
          <View style={styles.systemBlock}>
            <View style={styles.systemRow}>
              <View style={styles.systemLabelRow}>
                <AppText size={12} color={colors.muted}>
                  {t('systemLabel')}:
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('systemInfoLabel')}
                  onPress={() => {
                    hapticTap();
                    setInfoSheetOpen(true);
                  }}
                  hitSlop={10}
                  style={styles.inlineInfoBtn}
                >
                  <MaterialCommunityIcons name="information-outline" size={16} color={colors.primary} />
                </Pressable>
              </View>
              <View style={styles.pillGroup}>
                <PillButton
                  label={t('chaldean')}
                  active={system === 'chaldean'}
                  onPress={() => setSystem('chaldean')}
                />
                <PillButton
                  label={t('pythagorean')}
                  active={system === 'pythagorean'}
                  onPress={() => setSystem('pythagorean')}
                />
              </View>
            </View>
            <AppText size={12} color={colors.muted}>
              {system === 'chaldean' ? t('chaldeanHint') : t('pythagoreanHint')}
            </AppText>
          </View>
        ) : null}
      </Card>

      {/* Main Result Card (immediately after input & method) */}
      {!activeSummary || !profile ? (
        !validationError ? (
          <Card>
            <View style={styles.emptyWrap}>
              <MaterialCommunityIcons
                name={tab === 'name' ? 'alphabetical-variant' : tab === 'vehicle' ? 'car-outline' : 'dialpad'}
                size={32}
                color={colors.muted}
              />
              <AppText center size={13} color={colors.muted}>
                {tab === 'name'
                  ? t('nameEmptyHint')
                  : tab === 'vehicle'
                    ? t('vehicleEmptyHint')
                    : t('otherEmptyHint')}
              </AppText>
            </View>
          </Card>
        ) : null
      ) : (
        <Card variant="tinted" style={styles.cardGap}>
          {/* Hero Score */}
          <View style={styles.heroRow}>
            <View
              style={[
                styles.heroCircle,
                {
                  backgroundColor: isDark ? 'rgba(255, 212, 121, 0.14)' : colors.primaryBg,
                  borderColor: colors.primary,
                },
              ]}
            >
              <AppText bold size={34} color={colors.primaryDark} style={styles.heroDigit}>
                {activeSummary.root}
              </AppText>
            </View>
            <View style={styles.flex}>
              <AppText bold size={18} color={colors.primaryDark}>
                {tr(profile.planet)}
              </AppText>
              <AppText size={13} color={colors.muted}>
                {t('compound')}: {activeSummary.compound} → {t('singleDigit')}: {activeSummary.root}
              </AppText>
              <AppText size={12} color={colors.primary}>
                {tr(profile.keywords)}
              </AppText>
            </View>
          </View>

          {/* Explicit Vehicle Basis & Summary Rows */}
          {tab === 'vehicle' && vehicleResult?.valid ? (
            <View style={[styles.vehicleGrid, { borderTopColor: colors.border }]}>
              <AppText bold size={12} color={colors.primaryDark}>
                {t('vehiclePrimaryBasis', { digits: vehicleResult.lastDigits })}
              </AppText>
              {vehicleResult.shortSerial ? (
                <AppText size={12} color={colors.ok}>
                  {t('vehicleShortSerialHint')}
                </AppText>
              ) : null}
              <View style={styles.vehicleRow}>
                <AppText size={13} color={colors.muted} style={styles.flex}>
                  {t('lastDigits')} ({vehicleResult.lastDigits})
                </AppText>
                <AppText bold size={14} color={colors.primaryDark}>
                  {vehicleResult.lastDigitsCompound} → {vehicleResult.lastDigitsRoot}
                </AppText>
              </View>
              {vehicleResult.digitsOnly !== vehicleResult.lastDigits ? (
                <View style={styles.vehicleRow}>
                  <AppText size={13} color={colors.muted} style={styles.flex}>
                    {t('allDigits')} ({vehicleResult.digitsOnly})
                  </AppText>
                  <AppText bold size={14} color={colors.primaryDark}>
                    {vehicleResult.digitsOnlyCompound} → {vehicleResult.digitsOnlyRoot}
                  </AppText>
                </View>
              ) : null}
              <View style={styles.vehicleRow}>
                <AppText size={13} color={colors.muted} style={styles.flex}>
                  {t('fullPlate')}
                </AppText>
                <AppText bold size={14} color={colors.primaryDark}>
                  {vehicleResult.fullCompound} → {vehicleResult.fullRoot}
                </AppText>
              </View>
            </View>
          ) : null}

          {/* Calm Meaning */}
          <AppText size={14} color={colors.text}>
            {tr(profile.summary)}
          </AppText>

          {/* General Traditional Relationships of the Result Number */}
          <View style={[styles.compatGrid, { borderTopColor: colors.border }]}>
            <AppText bold size={12} color={colors.muted}>
              {t('generalRelationsTitle', { num: activeSummary.root })}
            </AppText>
            <View style={styles.compatLine}>
              <AppText bold size={12} color={colors.good}>
                {t('friendlyNums')}:
              </AppText>
              <AppText size={12} color={colors.text} style={styles.flex}>
                {profile.friendly.join(', ')}
              </AppText>
            </View>
            <View style={styles.compatLine}>
              <AppText bold size={12} color={colors.ok}>
                {t('neutralNums')}:
              </AppText>
              <AppText size={12} color={colors.text} style={styles.flex}>
                {profile.neutral.length ? profile.neutral.join(', ') : t('none')}
              </AppText>
            </View>
            <View style={styles.compatLine}>
              <AppText bold size={12} color={colors.bad}>
                {t('carefulNums')}:
              </AppText>
              <AppText size={12} color={colors.text} style={styles.flex}>
                {profile.careful.length ? profile.careful.join(', ') : t('none')}
              </AppText>
            </View>
          </View>

          {/* Expandable Calculation Breakdown */}
          <ExpandableSection
            title={t('breakdownTitle')}
            icon="format-list-numbered"
            summary={
              activeSummary.usesLetters
                ? t('breakdownMethodNote', { method: methodLabel })
                : undefined
            }
            open={showBreakdown}
            onToggle={() => setShowBreakdown((v) => !v)}
          >
            {tab === 'vehicle' && vehicleResult?.valid ? (
              <View style={styles.multiBreakdown}>
                {renderBreakdownBlock(
                  vehicleResult.lastDigitsItems,
                  vehicleResult.lastDigitsCompound,
                  t('lastDigitsBreakdown', { digits: vehicleResult.lastDigits }),
                )}
                {vehicleResult.hasLetters || vehicleResult.digitsOnly !== vehicleResult.lastDigits ? (
                  <View style={[styles.subBreakdown, { borderTopColor: colors.border }]}>
                    {renderBreakdownBlock(
                      vehicleResult.fullItems,
                      vehicleResult.fullCompound,
                      t('fullPlateBreakdown', { method: methodLabel }),
                    )}
                  </View>
                ) : null}
              </View>
            ) : (
              renderBreakdownBlock(
                activeSummary.items,
                activeSummary.compound,
                activeSummary.usesLetters ? t('breakdownMethodNote', { method: methodLabel }) : undefined,
              )
            )}
          </ExpandableSection>
        </Card>
      )}

      {/* Optional Birth Date Personal Comparison Card (below main result) */}
      <Card style={styles.cardGap}>
        <SectionHeader
          icon="cake-variant-outline"
          title={t('birthDateTitle')}
          right={
            birthDate ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  hapticTap();
                  setBirthDate(null);
                }}
                hitSlop={8}
              >
                <AppText bold size={12} color={colors.bad}>
                  {t('birthDateClear')}
                </AppText>
              </Pressable>
            ) : null
          }
        />

        <Pressable
          accessibilityRole="button"
          onPress={openDateSheet}
          style={[
            styles.datePickerRow,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <MaterialCommunityIcons name="calendar-outline" size={18} color={colors.primary} />
          <AppText
            bold={Boolean(formattedBirthDate)}
            size={14}
            color={formattedBirthDate ? colors.text : colors.muted}
            style={styles.flex}
          >
            {formattedBirthDate ?? t('birthDateEmpty')}
          </AppText>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
        </Pressable>

        {birth ? (
          <>
            <View style={styles.birthChipsRow}>
              <Chip
                label={`${t('birthNumber')}: ${birth.birthNumber} (${tr(NUMBER_PROFILES[birth.birthNumber].planet)})`}
                color={colors.primary}
              />
              <Chip
                label={`${t('lifePathNumber')}: ${birth.lifePathNumber} (${tr(NUMBER_PROFILES[birth.lifePathNumber].planet)})`}
                color={colors.indigo}
              />
            </View>

            {match ? (
              <View
                style={[
                  styles.matchBox,
                  {
                    backgroundColor: matchMeta(match.overall).bg,
                    borderColor: matchMeta(match.overall).color,
                  },
                ]}
              >
                <View style={styles.matchHeader}>
                  <MaterialCommunityIcons
                    name={matchMeta(match.overall).icon}
                    size={20}
                    color={matchMeta(match.overall).color}
                  />
                  <AppText bold size={14} color={matchMeta(match.overall).color}>
                    {t('matchTitle')}: {matchMeta(match.overall).label}
                  </AppText>
                </View>
                <AppText size={12} color={colors.muted}>
                  {t('matchDirectionCaption', {
                    birth: birth.birthNumber,
                    lifePath: birth.lifePathNumber,
                  })}
                </AppText>
                <AppText size={13} color={colors.text}>
                  {tr(match.note)}
                </AppText>
                <View style={styles.chipRow}>
                  <Chip
                    label={`${t('birthNumber')}: ${matchMeta(match.vsBirth).label}`}
                    color={matchMeta(match.vsBirth).color}
                  />
                  <Chip
                    label={`${t('lifePathNumber')}: ${matchMeta(match.vsLifePath).label}`}
                    color={matchMeta(match.vsLifePath).color}
                  />
                </View>
              </View>
            ) : (
              <AppText size={12} color={colors.muted}>
                {t('matchWaitingHint')}
              </AppText>
            )}
          </>
        ) : (
          <AppText size={12} color={colors.muted}>
            {t('birthDateHint')}
          </AppText>
        )}
      </Card>

      {/* Calm Traditional Guide Footer */}
      <Card style={styles.noteCard}>
        <MaterialCommunityIcons name="information-outline" size={18} color={colors.muted} />
        <View style={styles.flex}>
          <AppText bold size={12} color={colors.muted}>
            {t('noteTitle')}
          </AppText>
          <AppText size={12} color={colors.muted}>
            {t('noteBody')}
          </AppText>
        </View>
      </Card>

      {/* Scrollable Birth Date Picker BottomSheet with Pinned Footer */}
      <BottomSheet
        visible={dateSheetOpen}
        title={t('birthDateTitle')}
        maxHeight="85%"
        onClose={() => setDateSheetOpen(false)}
      >
        <View style={[styles.draftBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText size={12} color={colors.muted}>
            {t('birthDateSelectedPrefix')}:
          </AppText>
          <AppText bold size={14} color={colors.primaryDark}>
            {formattedDraftDate}
          </AppText>
        </View>

        {dayAdjustedNotice !== null ? (
          <AppText size={12} color={colors.ok}>
            {t('birthDateAdjusted', { day: dayAdjustedNotice })}
          </AppText>
        ) : null}

        <ScrollView
          ref={sheetScrollRef}
          style={styles.sheetScroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.sheetBody}
          onLayout={(e) => {
            sheetViewportHeightRef.current = e.nativeEvent.layout.height;
            if (shouldScrollSelectedDayRef.current) {
              scrollSelectedDayIntoView(draftDay);
            }
          }}
        >
          <AppText bold size={12} color={colors.muted}>
            {t('year')}
          </AppText>
          <ScrollView
            ref={decadeScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hScroll}
          >
            {decades.map((dec) => (
              <PillButton
                key={dec}
                label={`${dec}s`}
                active={draftDecade === dec}
                onPress={() => {
                  setDraftDecade(dec);
                  updateDraftYear(dec);
                }}
              />
            ))}
          </ScrollView>
          <View style={styles.yearGrid}>
            {decadeYears.map((y) => {
              const active = draftYear === y;
              return (
                <Pressable
                  key={y}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticTap();
                    updateDraftYear(y);
                  }}
                  style={[
                    styles.yearCell,
                    {
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <AppText size={12} bold={active} color={active ? colors.onPrimary : colors.text} center>
                    {y}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <AppText bold size={12} color={colors.muted}>
            {t('month')}
          </AppText>
          <View style={styles.monthGrid}>
            {GREGORIAN_MONTHS.map((m, idx) => {
              const monthNum = idx + 1;
              const disabled = monthNum > draftMaxMonth;
              const active = draftMonth === monthNum;
              return (
                <Pressable
                  key={m.en}
                  disabled={disabled}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled }}
                  onPress={() => {
                    hapticTap();
                    updateDraftMonth(monthNum);
                  }}
                  style={[
                    styles.monthCell,
                    fontScaleFactor > 1.05 && styles.monthCellLarge,
                    {
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                      opacity: disabled ? 0.35 : 1,
                    },
                  ]}
                >
                  <AppText
                    size={12}
                    bold={active}
                    color={active ? colors.onPrimary : colors.text}
                    center
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {tr(m)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <AppText bold size={12} color={colors.muted}>
            {t('day')}
          </AppText>
          <View
            style={styles.dayGrid}
            onLayout={(e) => {
              dayGridYRef.current = e.nativeEvent.layout.y;
              if (shouldScrollSelectedDayRef.current) {
                scrollSelectedDayIntoView(draftDay);
              }
            }}
          >
            {Array.from({ length: draftMaxDay }, (_, i) => i + 1).map((d) => {
              const active = draftDay === d;
              return (
                <Pressable
                  key={d}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onLayout={(e) => {
                    dayCellYRef.current[d] = e.nativeEvent.layout.y;
                    if (active && shouldScrollSelectedDayRef.current) {
                      scrollSelectedDayIntoView(d);
                    }
                  }}
                  onPress={() => {
                    hapticTap();
                    setDraftDay(d);
                    setDayAdjustedNotice(null);
                  }}
                  style={[
                    styles.dayCell,
                    {
                      backgroundColor: active ? colors.primary : colors.card,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <AppText size={13} bold={active} color={active ? colors.onPrimary : colors.text} center>
                    {d}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* Pinned footer always reachable above navigation bar */}
        <View style={[styles.sheetActions, { borderTopColor: colors.border }]}>
          <Button
            title={t('cancel')}
            variant="outline"
            onPress={() => setDateSheetOpen(false)}
            style={styles.flex}
          />
          <Button
            title={t('apply')}
            variant="primary"
            onPress={applyDraftDate}
            style={styles.flex}
          />
        </View>
      </BottomSheet>

      {/* Bilingual Numerology Guide BottomSheet */}
      <BottomSheet
        visible={infoSheetOpen}
        title={t('infoSheetTitle')}
        maxHeight="85%"
        scrollable
        onClose={() => setInfoSheetOpen(false)}
      >
        <View style={styles.guideBlock}>
          <AppText bold size={14} color={colors.primaryDark}>
            {t('infoChaldeanTitle')}
          </AppText>
          <AppText size={13} color={colors.text}>
            {t('infoChaldeanBody')}
          </AppText>
        </View>
        <View style={styles.guideBlock}>
          <AppText bold size={14} color={colors.primaryDark}>
            {t('infoPythagoreanTitle')}
          </AppText>
          <AppText size={13} color={colors.text}>
            {t('infoPythagoreanBody')}
          </AppText>
        </View>
        <View style={styles.guideBlock}>
          <AppText bold size={14} color={colors.primaryDark}>
            {t('infoCompoundTitle')}
          </AppText>
          <AppText size={13} color={colors.text}>
            {t('infoCompoundBody')}
          </AppText>
        </View>
        <View style={styles.guideBlock}>
          <AppText bold size={14} color={colors.primaryDark}>
            {t('infoBirthTitle')}
          </AppText>
          <AppText size={13} color={colors.text}>
            {t('infoBirthBody')}
          </AppText>
        </View>
        <View style={styles.guideBlock}>
          <AppText bold size={14} color={colors.primaryDark}>
            {t('infoDirectionTitle')}
          </AppText>
          <AppText size={13} color={colors.text}>
            {t('infoDirectionBody')}
          </AppText>
        </View>
        <Button title={t('close')} onPress={() => setInfoSheetOpen(false)} />
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardGap: { gap: spacing.sm },
  flex: { flex: 1 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 10,
  },
  clearBtn: { padding: 4 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  systemBlock: {
    gap: 6,
    marginTop: 2,
  },
  systemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  systemLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inlineInfoBtn: {
    padding: 2,
  },
  pillGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  birthChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  emptyWrap: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroDigit: { lineHeight: 40 },
  matchBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  vehicleGrid: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 6,
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compatGrid: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 4,
  },
  compatLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  multiBreakdown: { gap: 12 },
  subBreakdown: { borderTopWidth: 1, paddingTop: 10 },
  breakdownWrap: { gap: 8, paddingTop: 4 },
  letterPill: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
    minWidth: 32,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  draftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  sheetScroll: { flexShrink: 1 },
  sheetBody: { gap: 10, paddingBottom: spacing.xs },
  hScroll: { gap: 6, paddingVertical: 2 },
  yearGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  yearCell: {
    width: '23%',
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  monthCell: {
    width: '31%',
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  monthCellLarge: {
    width: '48%',
  },
  dayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dayCell: {
    width: '18%',
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
  },
  guideBlock: { gap: 4 },
  noteCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
});
