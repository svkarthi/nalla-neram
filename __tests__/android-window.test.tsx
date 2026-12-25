import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { File } from 'expo-file-system';
import { watchHeadingAsync } from 'expo-location';
import { DeviceMotion } from 'expo-sensors';
import { Dimensions, Image, Platform } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useContentDimensions } from '../src/core/hooks/useContentDimensions';
import { useHeading } from '../src/features/vastu/hooks/useHeading';
import { pickPlanImage } from '../src/features/vastu/utils/pickPlanImage.android';

jest.mock('expo-file-system', () => ({ File: { pickFileAsync: jest.fn() } }));

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: async () => ({ granted: true }),
  watchHeadingAsync: jest.fn(),
}));
jest.mock('expo-sensors', () => ({
  DeviceMotion: { setUpdateInterval: jest.fn(), addListener: jest.fn() },
}));

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

it('generates an unrestricted main activity and omits legacy system bar colors', () => {
  // Exercise the Expo plugins together. The stock system-bar plugin adds both attributes.
  const config = execFileSync(process.execPath, [require.resolve('expo/bin/cli'), 'config', '--type', 'introspect', '--json'], {
    encoding: 'utf8',
    env: { ...process.env, CI: '1', EXPO_OFFLINE: '1' },
  });
  const { manifest, styles } = JSON.parse(config)._internal.modResults.android;
  const app = manifest.manifest.application[0];
  type Entry = { $: Record<string, string> };
  const main = app.activity.find((entry: Entry) => entry.$['android:name'] === '.MainActivity');
  expect([undefined, 'unspecified']).toContain(main.$['android:screenOrientation']);
  for (const entry of [app, main]) expect(entry.$['android:resizeableActivity']).not.toBe('false');
  const theme = styles.resources.style.find((entry: Entry) => entry.$.name === 'AppTheme');
  const names = theme.item.map((entry: Entry) => entry.$.name);
  expect(names).toContain('colorPrimary');
  expect(names).not.toContain('android:statusBarColor');
  expect(names).not.toContain('android:navigationBarColor');
});

it('accounts for a cutout and side navigation bar in Android layout widths', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const { result } = await renderHook(() => useContentDimensions(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <SafeAreaInsetsContext.Provider value={{ top: 24, bottom: 0, left: 32, right: 48 }}>
        {children}
      </SafeAreaInsetsContext.Provider>
    ),
  });
  expect(result.current.width).toBe(Math.min(1120, Dimensions.get('window').width - 80));
});

it('reorients the live Android compass without changing true north or leaking listeners', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const stopMotion = jest.fn();
  const stopHeading = jest.fn();
  const motion = DeviceMotion.addListener as jest.Mock;
  const heading = watchHeadingAsync as jest.Mock;
  motion.mockReturnValueOnce({ remove: stopMotion });
  heading.mockResolvedValueOnce({ remove: stopHeading });
  const { result, unmount } = await renderHook(() => useHeading(true, 10));
  await act(async () => {
    heading.mock.calls[0][0]({ trueHeading: 270, magHeading: 250, accuracy: 3 });
    motion.mock.calls[0][0]({ orientation: 90 });
  });
  expect(result.current.heading).toBe(0);
  await act(async () => { motion.mock.calls[0][0]({ orientation: -90 }); });
  expect(result.current.heading).toBe(180);
  await unmount();
  expect(stopMotion).toHaveBeenCalledTimes(1);
  expect(stopHeading).toHaveBeenCalledTimes(1);
});

describe('Android floor plan import', () => {
  it('links the file picker without the unused Android crop activity', () => {
    const dir = dirname(require.resolve('expo-modules-autolinking/package.json'));
    const cli = join(dir, 'bin', 'expo-modules-autolinking.js');
    const linked = execFileSync(process.execPath, [cli, 'resolve', '--platform', 'android', '--json'], { encoding: 'utf8' });
    const packages = JSON.parse(linked).modules.map((m: { packageName: string }) => m.packageName);
    expect(packages).toContain('expo-file-system');
    expect(packages).not.toContain('expo-image-picker');
  });

  const pick = File.pickFileAsync as jest.Mock;
  const uri = 'content://documents/plan';
  it('uses the system picker for images and checks readability before replacement', async () => {
    const decode = jest.spyOn(Image, 'getSize').mockImplementation(async () => ({ width: 800, height: 600 }));
    pick.mockResolvedValueOnce({ canceled: false, result: { uri, type: 'image/png' } });
    await expect(pickPlanImage()).resolves.toEqual({ uri, extension: 'png' });
    expect(pick).toHaveBeenCalledWith({ mimeTypes: ['image/*'] });
    expect(decode).toHaveBeenCalledWith(uri);
  });

  it('preserves the previous plan on cancel or decode failure', async () => {
    pick.mockResolvedValueOnce({ canceled: true, result: null });
    await expect(pickPlanImage()).resolves.toBeNull();
    jest.spyOn(Image, 'getSize').mockImplementation(async () => { throw new Error('unreadable'); });
    pick.mockResolvedValueOnce({ canceled: false, result: { uri } });
    await expect(pickPlanImage()).rejects.toThrow('unreadable');
  });
});
