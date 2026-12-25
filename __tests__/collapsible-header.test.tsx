import { act, renderHook } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { HEADER_BAR_HEIGHT, useHideOnScrollHeader } from '../src/core/navigation/CollapsibleHeader';

const scrollEvent = (y: number) =>
  ({ nativeEvent: { contentOffset: { x: 0, y } } }) as never;

describe('useHideOnScrollHeader', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('hides on sustained downward scroll, ignores tiny jitter, and shows on upward scroll or near top', async () => {
    const started: number[] = [];
    jest.spyOn(Animated, 'timing').mockImplementation((_value, config) => {
      started.push(config.toValue as number);
      return { start: (cb?: (r: { finished: boolean }) => void) => cb?.({ finished: true }), stop: jest.fn(), reset: jest.fn() };
    });

    const { result } = await renderHook(() => useHideOnScrollHeader());
    expect(result.current.headerHeight).toBe(HEADER_BAR_HEIGHT);

    // Near top (<= headerHeight) stays visible.
    await act(async () => result.current.onScroll(scrollEvent(40)));
    expect(started).toEqual([]);

    // Sustained downward scroll past header height hides header once.
    await act(async () => result.current.onScroll(scrollEvent(80)));
    expect(started).toEqual([1]);

    // Further downward scroll does not re-trigger animation.
    await act(async () => result.current.onScroll(scrollEvent(120)));
    expect(started).toEqual([1]);

    // Tiny upward tremor (< 8px threshold) keeps header hidden.
    await act(async () => result.current.onScroll(scrollEvent(116)));
    expect(started).toEqual([1]);

    // Clear upward scroll reveals header once.
    await act(async () => result.current.onScroll(scrollEvent(100)));
    expect(started).toEqual([1, 0]);

    // Hiding again then returning to top always reveals header.
    await act(async () => result.current.onScroll(scrollEvent(150)));
    expect(started).toEqual([1, 0, 1]);
    await act(async () => result.current.onScroll(scrollEvent(0)));
    expect(started).toEqual([1, 0, 1, 0]);
  });
});
