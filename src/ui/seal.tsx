import { Circle, DashPathEffect, Group } from '@shopify/react-native-skia';
import { Text, View } from 'react-native';

import type { Seal } from '@/lib/progress';

import { SkiaStill } from './still';
import { F, alpha, toneDye } from './theme';
import { useUI } from './ui';

const CREAM = '#FBF4E8';
/** The kolam's dots inside the gold line, evenly round from the top. */
const DOTS = Array.from({ length: 24 }, (_, i) => [60 + 46 * Math.sin((i * Math.PI) / 12), 58 - 46 * Math.cos((i * Math.PI) / 12)]);

/**
 * A seal (முத்திரை), stamped flat in one of the silks' dyes: a thin gold line and a ring of kolam dots inside its edge,
 * and the Tamil numeral over the digit. Flat since December 2026: the brass rim, enamel and ribbons it had were the one
 * shiny thing in the app. One not earned yet is only its outline.
 */
export function SealMedal({ seal, earned, size }: { seal: Seal; earned: boolean; size: number }) {
  const { c } = useUI();
  const dye = toneDye(seal.tone);
  const h = size * (116 / 120);
  const k = size / 120;
  const glyphSize = (seal.glyph.length > 3 ? 13.5 : seal.glyph.length > 1 ? 25 : seal.num ? 36 : 42) * k;
  const face = earned ? CREAM : c.ink3;
  return (
    <View style={{ width: size, height: h }} accessible accessibilityLabel={seal.en}>
      {/* An image, not a live canvas: a canvas that never moves went blank whenever its tab was left and opened again. */}
      <SkiaStill width={size} height={h} sig={`seal ${seal.tone} ${earned} ${size} ${c.isNight}`} style={{ position: 'absolute' }}>
        <Group transform={[{ scale: k }]}>
          {earned ? (
            <>
              <Circle cx={60} cy={58} r={56} color={dye} />
              <Circle cx={60} cy={58} r={51.5} color={c.gold} style="stroke" strokeWidth={1.8} />
              {DOTS.map(([x, y], i) => (
                <Circle key={i} cx={x} cy={y} r={1.7} color={c.gold} />
              ))}
            </>
          ) : (
            <Circle cx={60} cy={58} r={54} color={alpha(c.ink3, 0.6)} style="stroke" strokeWidth={1.6}>
              <DashPathEffect intervals={[3, 5]} />
            </Circle>
          )}
        </Group>
      </SkiaStill>
      <View style={{ width: size, height: h, alignItems: 'center', justifyContent: 'center' }}>
        <Text allowFontScaling={false} style={{ fontFamily: F.serifTamil, fontSize: glyphSize, lineHeight: glyphSize * 1.5, color: face }}>
          {seal.glyph}
        </Text>
        {seal.num ? (
          <Text allowFontScaling={false} style={{ fontFamily: F.serifSemi, fontSize: 14 * k, color: earned ? alpha(CREAM, 0.86) : face, includeFontPadding: false }}>
            {seal.num}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
