// Leafing through couplets: a swipe across the page goes to the next or the one before, as you would turn from one
// palm leaf to the next. The page follows the finger, and at the first and last couplet it only gives a little.

import { useEffect, useMemo, useRef } from 'react';
import { PanResponder, useWindowDimensions } from 'react-native';
import { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { lightTouch } from '@/lib/touch';

import { useUI } from './ui';

const out = Easing.out(Easing.cubic);

/**
 * [at] is what the page shows now; [go] moves by one (-1 back, 1 on). Returns the handlers for the page, the style for
 * its moving content, and [turn], the same movement for the buttons.
 */
export function useLeafing(at: number, first: number, last: number, go: (by: 1 | -1) => void) {
  const { still } = useUI();
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const seen = useSharedValue(1);
  // Which way the page now arriving is moving, until it is on screen.
  const coming = useRef<0 | 1 | -1>(0);
  const live = useRef({ at, go, width, still });
  useEffect(() => {
    live.current = { at, go, width, still };
  });

  // The new couplet is in place: it slides the last short way in from the side it came from.
  useEffect(() => {
    const by = coming.current;
    if (!by) return;
    coming.current = 0;
    x.set(by * Math.min(90, live.current.width * 0.22));
    x.set(withTiming(0, { duration: 240, easing: out }));
    seen.set(withTiming(1, { duration: 200, easing: out }));
  }, [at, x, seen]);

  const [turn, handlers] = useMemo(() => {
    const has = (by: 1 | -1) => (by === 1 ? live.current.at < last : live.current.at > first);
    const change = (by: 1 | -1) => live.current.go(by);
    const move = (by: 1 | -1) => {
      if (!has(by) || coming.current) return;
      lightTouch();
      if (live.current.still) return change(by);
      coming.current = by;
      seen.set(withTiming(0, { duration: 120 }));
      x.set(
        withTiming(-by * Math.min(120, live.current.width * 0.3), { duration: 130, easing: Easing.in(Easing.quad) }, () => {
          scheduleOnRN(change, by);
        }),
      );
    };
    const settle = () => x.set(withTiming(0, { duration: 220, easing: out }));
    // The handlers read the refs only when touched, never while rendering.
    // eslint-disable-next-line react-hooks/refs
    const pan = PanResponder.create({
      // Only a clear sideways drag; anything else is the page scrolling.
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 18 && Math.abs(g.dx) > Math.abs(g.dy) * 2.2 && !coming.current,
      onPanResponderMove: (_e, g) => {
        if (live.current.still) return;
        x.set(g.dx * (has(g.dx < 0 ? 1 : -1) ? 0.55 : 0.15));
      },
      onPanResponderRelease: (_e, g) => {
        const by = g.dx < 0 ? 1 : -1;
        if (has(by) && (Math.abs(g.dx) > live.current.width * 0.24 || (Math.abs(g.vx) > 0.45 && Math.sign(g.vx) === Math.sign(g.dx)))) move(by);
        else settle();
      },
      onPanResponderTerminate: settle,
    });
    return [move, pan.panHandlers] as const;
  }, [first, last, x, seen]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }], opacity: seen.get() }));
  return { turn, handlers, style };
}
