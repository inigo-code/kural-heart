import { useEffect } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { Period } from '@/lib/daily';

import { mix } from './theme';
import { useUI } from './ui';

/**
 * The scene of the hour (DESIGN.md): a painted sky for each of the six Tamil times of day, a low sun by day or a moon
 * at night near the horizon (by the hour, whichever the theme), a few stars at night, two layers of low hills, and two palmyra palms, the tree the leaves
 * come from. Flat paint, no outlines. The colours here are the scene's own and live only in this file.
 *
 * The greeting sits on the sky's upper part, so each sky keeps the screen's ink readable there: light skies on Paper
 * (9 to 1 or better against ink), dark ones on Lamp. Nothing is drawn behind the greeting but sky; the sun, moon, stars
 * and palms keep to the lower and right-hand parts.
 */

/** Each period's sky, top to horizon: [Paper, Lamp]. The Lamp skies stay in the lamp-black's warm family (no cool
 * blue or violet), each only a shade apart, so the scene matches the dyes and the gold. */
const SKY: Record<Period, [[string, string], [string, string]]> = {
  vaigarai: [['#E6DEEC', '#F4DCCB'], ['#1D1418', '#3E2A2A']],
  kaalai: [['#F6E6CC', '#F4C994'], ['#2A1C14', '#4A2E1C']],
  nanpagal: [['#E8EEEC', '#F3E2C2'], ['#2B2119', '#4A3824']],
  erpadu: [['#F6E2BE', '#EDB57E'], ['#2A1E12', '#4A3018']],
  maalai: [['#F3DCCD', '#E8A487'], ['#22141A', '#4A2620']],
  yaamam: [['#DEDDEB', '#EAD7CA'], ['#130C0D', '#2C1B19']],
};

const HILLS = { day: ['#E7C196', '#D49D6C'], night: ['#2A1A17', '#1E1310'] };
const PALM = { day: '#7A4A2A', night: '#0B0706' };
const SUN = ['#FBE7B4', '#F8D27E'];
// The sun on the Lamp theme by day: the same sun seen from a dim room, a low amber disc, so it doesn't blaze on the
// dark sky.
const SUN_LAMP = ['#5A3E24', '#C98A48'];
const MOON = '#F4ECD8';

const isNightPeriod = (p: Period) => p === 'vaigarai' || p === 'maalai' || p === 'yaamam';

/** A sine-eased back and forth: [half] ms each way, so one loop is twice that. Off with Reduce motion. */
function useLoop(half: number, still: boolean) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (still) {
      cancelAnimation(t);
      t.value = 0.5;
      return;
    }
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: half, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(t);
  }, [half, still, t]);
  return t;
}

/** One palmyra palm, swaying about its foot. [x] is its trunk's foot, [bottom] its height above the scene's foot. */
function Palm({ x, bottom, h, color, delay = 0 }: { x: number; bottom: number; h: number; color: string; delay?: number }) {
  const { still } = useUI();
  // One loop of 4.8 s; the second palm a little out of step with the first.
  const t = useLoop(2400 + delay, still);
  const sway = useAnimatedStyle(() => ({ transform: [{ rotate: `${(t.value - 0.5) * 2.4}deg` }] }));
  const w = h * 0.95;
  const cx = w / 2;
  const top = h * 0.36;
  // The crown: six fronds fanning from the trunk's top, drawn in the palm's own box.
  const frond = (dx: number, dy: number, bend: number) =>
    `M${cx} ${top} C${cx + dx * 0.45} ${top + dy * 0.6 - bend} ${cx + dx * 0.8} ${top + dy * 0.85 - bend} ${cx + dx} ${top + dy} C${cx + dx * 0.7} ${top + dy * 0.7} ${cx + dx * 0.35} ${top + dy * 0.45 + 2} ${cx} ${top + 3}Z`;
  const s = h / 120;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - cx, bottom, width: w, height: h, transformOrigin: 'bottom' }, sway]}>
      <Svg width={w} height={h}>
        <Path d={`M${cx - 2.6 * s} ${top} C${cx - 3 * s} ${top + h * 0.3} ${cx - 3.6 * s} ${h * 0.75} ${cx - 4.2 * s} ${h}L${cx + 3.2 * s} ${h}C${cx + 2.4 * s} ${h * 0.75} ${cx + 1.8 * s} ${top + h * 0.3} ${cx + 2.2 * s} ${top}Z`} fill={color} />
        <Path d={frond(-50 * s, 16 * s, 14 * s)} fill={color} />
        <Path d={frond(48 * s, 14 * s, 14 * s)} fill={color} />
        <Path d={frond(-46 * s, -14 * s, 6 * s)} fill={color} />
        <Path d={frond(44 * s, -18 * s, 6 * s)} fill={color} />
        <Path d={frond(-12 * s, -38 * s, 2 * s)} fill={color} />
        <Path d={frond(14 * s, -36 * s, 2 * s)} fill={color} />
      </Svg>
    </Animated.View>
  );
}

/**
 * The scene, [width] by [height]. [short] is Journey's slice: hills and palms only, no sun or moon, palms nearer the
 * middle. Valluvar and the greeting are laid over it by the screen.
 */
export function Scene({ period, width, height, short, style }: { period: Period; width: number; height: number; short?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useUI();
  const n = c.isNight;
  const [top, horizon] = SKY[period][n ? 1 : 0];
  const [h1, h2] = n ? HILLS.night : HILLS.day;
  const W = width;
  const b = height;
  const hill1 = `M0 ${b - 64}C${W * 0.17} ${b - 86} ${W * 0.33} ${b - 78} ${W * 0.53} ${b - 88}C${W * 0.69} ${b - 96} ${W * 0.83} ${b - 86} ${W} ${b - 94}V${b}H0Z`;
  const hill2 = `M0 ${b - 38}C${W * 0.25} ${b - 52} ${W * 0.56} ${b - 44} ${W} ${b - 56}V${b}H0Z`;
  const ground = `M0 ${b - 12}C${W * 0.28} ${b - 20} ${W * 0.72} ${b - 14} ${W} ${b - 22}V${b}H0Z`;
  // The hour decides sun or moon, never the theme: the Lamp theme at midday keeps its sun (dimmed), not a moon.
  const night = isNightPeriod(period);
  const sun = n ? SUN_LAMP : SUN;
  // The sun or moon low over the hills, left of the middle: below the greeting, clear of Valluvar.
  const orbY = b - (period === 'nanpagal' ? 104 : 82);
  const stars: [number, number, number][] = night
    ? [
        [0.6, 0.12, 1.3],
        [0.76, 0.2, 1],
        [0.93, 0.09, 1.2],
        [0.55, 0.36, 0.9],
        [0.88, 0.42, 1],
        [0.1, 0.72, 1],
        [0.27, 0.64, 0.8],
      ]
    : [];
  const palm = n ? PALM.night : PALM.day;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, overflow: 'hidden' }, style]}>
      <Svg width={W} height={b} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="0.55" stopColor={mix(top, horizon, 0.45)} />
            <Stop offset="1" stopColor={horizon} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={b} fill="url(#sky)" />
        {stars.map(([x, y, r], i) => (
          <Circle key={i} cx={x * W} cy={y * b} r={r} fill={MOON} opacity={0.75} />
        ))}
        {short ? null : night ? (
          <>
            <Circle cx={W * 0.4} cy={orbY - 18} r={15} fill={MOON} />
            <Circle cx={W * 0.4 + 7} cy={orbY - 23} r={13} fill={mix(top, horizon, 0.75)} />
          </>
        ) : (
          <>
            <Circle cx={W * 0.42} cy={orbY} r={32} fill={sun[0]} />
            <Circle cx={W * 0.42} cy={orbY} r={22} fill={sun[1]} />
          </>
        )}
        <Path d={hill1} fill={h1} />
      </Svg>
      {short ? (
        <>
          <Palm x={W * 0.55} bottom={60} h={76} color={palm} />
          <Palm x={W * 0.63} bottom={56} h={60} color={palm} delay={300} />
        </>
      ) : (
        <>
          <Palm x={W * 0.66} bottom={76} h={124} color={palm} />
          <Palm x={W * 0.81} bottom={72} h={96} color={palm} delay={300} />
        </>
      )}
      <Svg width={W} height={b} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Path d={hill2} fill={h2} />
        <Path d={ground} fill={c.bg} />
      </Svg>
    </View>
  );
}

/** The lamp's glow behind the leaf at night: a soft amber pool that breathes on one 9.6 s loop. Nothing by day. */
export function LampGlow({ width, height, style }: { width: number; height: number; style?: StyleProp<ViewStyle> }) {
  const { c, still } = useUI();
  const t = useLoop(4800, still || !c.isNight);
  const breathe = useAnimatedStyle(() => ({ opacity: 0.7 + t.value * 0.3 }));
  if (!c.isNight) return null;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width, height }, breathe, style]}>
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={c.primary} stopOpacity={0.3} />
            <Stop offset="0.6" stopColor={c.primary} stopOpacity={0.08} />
            <Stop offset="1" stopColor={c.primary} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#glow)" />
      </Svg>
    </Animated.View>
  );
}
