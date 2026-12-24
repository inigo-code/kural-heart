// The strip behind the clock. Most tabs always have it, so their pages scroll beneath the clock and not through it.
// Today and Journey open on a painted sky that runs to the very top, so there it comes in only as the page scrolls.

import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { makeMutable, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

const shown = { today: makeMutable(0), journey: makeMutable(0) };
export type SkyTab = keyof typeof shown;

/** The page of [tab] has scrolled to [y]. */
export const stripAt = (tab: SkyTab, y: number) => shown[tab].set(Math.max(0, Math.min(1, y / 48)));

const TABS: Record<string, SkyTab | 'plain'> = {
  '/': 'today',
  '/kural': 'plain',
  '/journal': 'plain',
  '/journey': 'journey',
  '/journey/insights': 'plain',
  '/settings': 'plain',
};

/** The strip's opacity for the tab that is open. A page opened over the tabs leaves it as it was. */
export function useTopStrip() {
  const path = usePathname();
  const { today, journey } = shown;
  // The open tab is a shared value, not something the style closes over: rebuilt on a tab change, the style now and
  // then kept the last tab's opacity and left a solid strip over the sky.
  const open = useSharedValue<SkyTab | 'plain'>(TABS[path] ?? 'plain');
  useEffect(() => {
    const tab = TABS[path];
    if (tab) open.set(tab);
  }, [path, open]);
  return useAnimatedStyle(() => ({
    opacity: open.get() === 'today' ? today.get() : open.get() === 'journey' ? journey.get() : 1,
  }));
}
