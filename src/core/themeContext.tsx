import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { useAppSelector } from './store/hooks';
import { darkPalette, lightPalette, shadowsFor, type ThemeMode, type ThemePalette } from './theme';

export type ThemeContextValue = {
  colors: ThemePalette;
  isDark: boolean;
  themeMode: ThemeMode;
  seniorMode: boolean;
  /** Multiplier for AppText sizes when Senior-friendly mode is enabled. */
  fontScaleFactor: number;
  /** Minimum interactive touch target size (44 normally, 52 in senior mode). */
  touchMin: number;
  /** Extra padding multiplier (1 normally, 1.2 in senior mode). */
  padScale: number;
  shadows: ReturnType<typeof shadowsFor>;
};

const defaultValue: ThemeContextValue = {
  colors: lightPalette,
  isDark: false,
  themeMode: 'light',
  seniorMode: false,
  fontScaleFactor: 1,
  touchMin: 44,
  padScale: 1,
  shadows: shadowsFor(false),
};

const ThemeContext = createContext<ThemeContextValue>(defaultValue);

/** Safe outside provider (e.g., standalone unit tests): falls back to light default theme. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const themeMode = useAppSelector((s) => s.settings.themeMode) ?? 'light';
  const seniorMode = useAppSelector((s) => s.settings.seniorMode) ?? false;

  const value = useMemo<ThemeContextValue>(() => {
    const isDark = themeMode === 'dark' || (themeMode === 'system' && systemScheme === 'dark');
    return {
      colors: isDark ? darkPalette : lightPalette,
      isDark,
      themeMode,
      seniorMode,
      fontScaleFactor: seniorMode ? 1.18 : 1,
      touchMin: seniorMode ? 52 : 44,
      padScale: seniorMode ? 1.18 : 1,
      shadows: shadowsFor(isDark),
    };
  }, [themeMode, systemScheme, seniorMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
