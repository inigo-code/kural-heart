// A small touch of the phone at the few moments that deserve one: a star, a tick, a leaf turned, a seal. Android's own
// touch feedback, so it follows the phone's vibration settings and asks for no permission.

import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';

const feel = (type: AndroidHaptics) => () => void performAndroidHapticsAsync(type).catch(() => {});

/** Something small changed under the finger. */
export const lightTouch = feel(AndroidHaptics.Clock_Tick);
/** Something was done, or earned. */
export const doneTouch = feel(AndroidHaptics.Confirm);
