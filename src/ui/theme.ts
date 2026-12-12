// Lamp and silk tokens (DESIGN.md), one for one with `.o` and `.o.night` in docs/canvas/project/olai.css. Change a
// colour there and here together. Paper by day, lamp-black at night, the three parts in deep silk.

export type Colors = {
  bg: string;
  surface: string;
  surface2: string;
  surface3: string;
  /** The arch behind Valluvar (splash, lock, Journal). At night a warm clay, as his black hair vanished into surface2. */
  arch: string;
  ink: string;
  ink2: string;
  ink3: string;
  line: string;
  /** Accent words and selected things. */
  primary: string;
  onPrimary: string;
  /** The one filled button: ink by day, dawn amber at night (the icon's dawn), or the chosen accent. */
  press: string;
  onPress: string;
  primarySoft: string;
  onSoft: string;
  aram: string;
  porul: string;
  inbam: string;
  aramSoft: string;
  porulSoft: string;
  inbamSoft: string;
  /** The three parts as deep silk blocks, the same by day and at night, with cream text and gold-cream labels. */
  aramSilk: string;
  porulSilk: string;
  inbamSilk: string;
  onSilk: string;
  silkLabel: string;
  heart: string;
  /** Heart red for words (a warning, a delete): the heart itself is too light for text, 4.1 to 1. */
  heartInk: string;
  gold: string;
  /** Premium (planned, not shown yet): the palm leaf's gold as a fill, text on it, and a card wash. */
  premium: string;
  onPremium: string;
  premiumSoft: string;
  leaf1: string;
  leaf2: string;
  leafInk: string;
  leafNote: string;
  leafRib: string;
  isNight: boolean;
};

const SILK = { aramSilk: '#1F4D3A', porulSilk: '#24305E', inbamSilk: '#6B2232', onSilk: '#FBF1E2', silkLabel: '#E9D3A4' };

const LEAF = { heart: '#D63B58', gold: '#C9A45C', leaf1: '#F3E7C6', leaf2: '#E7D4A2', leafInk: '#2B1E10', leafNote: '#563B17', leafRib: '#7A5A2E' };

export const Ivory: Colors = {
  bg: '#F7F1E6',
  surface: '#FFFBF4',
  surface2: '#EFE5D5',
  surface3: '#E6DAC6',
  arch: '#EFE5D5',
  ink: '#1F1712',
  ink2: '#5B4C40',
  ink3: '#6E6052',
  line: '#E4D6C2',
  // Burnt dawn: 5.7 to 1 on the paper.
  primary: '#9A4614',
  onPrimary: '#FFF6EC',
  press: '#1F1712',
  onPress: '#FBF4E8',
  // Strong enough to read as 'selected' on the paper, not just a tint of it.
  primarySoft: '#F2DCC4',
  onSoft: '#6A2E0A',
  aram: '#2F6B53',
  porul: '#3A4E86',
  inbam: '#A8475C',
  aramSoft: '#E1EDE6',
  porulSoft: '#E2E6F2',
  inbamSoft: '#F4E1E5',
  ...SILK,
  ...LEAF,
  heartInk: '#B32E48',
  premium: '#C9A45C',
  onPremium: '#2B1E10',
  premiumSoft: '#F5EBD3',
  isNight: false,
};

export const Midnight: Colors = {
  bg: '#150D0B',
  surface: '#21150F',
  surface2: '#2C1D16',
  surface3: '#372519',
  arch: '#5A4334',
  ink: '#F6EBDD',
  ink2: '#D2C0AC',
  ink3: '#A8957F',
  line: '#3A2A21',
  // Dawn amber, the lamp: 9 to 1 on lamp-black.
  primary: '#F0A04B',
  onPrimary: '#2A1208',
  press: '#F0A04B',
  onPress: '#2A1208',
  primarySoft: '#4A2C12',
  onSoft: '#FAD9AE',
  aram: '#7FC3A5',
  porul: '#9DB0E6',
  inbam: '#E79AAD',
  aramSoft: '#1F2C26',
  porulSoft: '#1F2433',
  inbamSoft: '#33222A',
  ...SILK,
  ...LEAF,
  heartInk: '#EC6E86',
  premium: '#D9B873',
  onPremium: '#2B1E10',
  premiumSoft: '#2B2418',
  // On Midnight the leaf is dimmed to 90%, as in the canvas (its filter dims the note with it). The note stays
  // 5 to 1 or better down to the leaf's darkened foot.
  leaf1: '#DBD0B2',
  leaf2: '#D0BF92',
  leafNote: '#4A3212',
  isNight: true,
};

/** The four accents a person can choose. Each keeps 4.5:1 contrast for its text on both grounds. The default (Dawn)
 * keeps the ink button by day; the others fill the button with their own colour. */
export function withAccent(c: Colors, accent: string): Colors {
  const n = c.isNight;
  switch (accent) {
    case 'indigo':
      return n
        ? { ...c, primary: '#9DB0E6', onPrimary: '#10162A', press: '#9DB0E6', onPress: '#10162A', primarySoft: '#2C3A63', onSoft: '#DCE3FA' }
        : { ...c, primary: '#3A4E86', onPrimary: '#F7F8FF', press: '#3A4E86', onPress: '#F7F8FF', primarySoft: '#D3DAF0', onSoft: '#22305C' };
    case 'green':
      return n
        ? { ...c, primary: '#7FC3A5', onPrimary: '#0E1F18', press: '#7FC3A5', onPress: '#0E1F18', primarySoft: '#21463A', onSoft: '#C9EBDA' }
        : { ...c, primary: '#2F6B53', onPrimary: '#F4FBF7', press: '#2F6B53', onPress: '#F4FBF7', primarySoft: '#CDE3D7', onSoft: '#1A4333' };
    case 'rose':
      return n
        ? { ...c, primary: '#E79AAD', onPrimary: '#2A1118', press: '#E79AAD', onPress: '#2A1118', primarySoft: '#55293A', onSoft: '#F8D5DE' }
        : { ...c, primary: '#A8475C', onPrimary: '#FFF7F9', press: '#A8475C', onPress: '#FFF7F9', primarySoft: '#F0CFD7', onSoft: '#64202F' };
    default:
      return c;
  }
}

// 'clay' is the stored id of the default accent, now called Dawn: the swatch shows its amber.
export const ACCENT_SWATCH: Record<string, string> = { clay: '#D9782E', indigo: '#3A4E86', green: '#2F6B53', rose: '#A8475C' };

/**
 * Three bundled families (all SIL OFL, licences in assets/licenses), cut into static fonts by tools/fonts/make_fonts.py
 * because React Native can't set variable-font axes. Each weight (and optical size) is its own family name.
 *
 * Anek Tamil is the interface in both scripts and the couplet face; Literata is the Latin serif, in three optical
 * sizes (display for titles, 24 for questions, text for reading); Noto Serif Tamil is the Tamil serif for titles.
 */
export const F = {
  sans: 'AnekTamil-Regular',
  sansMedium: 'AnekTamil-Medium',
  sansSemi: 'AnekTamil-SemiBold',
  sansBold: 'AnekTamil-Bold',
  couplet: 'AnekTamil-Couplet',
  coupletBold: 'AnekTamil-CoupletBold',
  display: 'Literata-Display',
  serif: 'Literata-Regular',
  serifMedium: 'Literata-Medium',
  serifSemi: 'Literata-SemiBold',
  serifItalic: 'Literata-Italic',
  serifTamil: 'NotoSerifTamil-Regular',
  serifTamilMedium: 'NotoSerifTamil-Medium',
  serifTamilSemi: 'NotoSerifTamil-SemiBold',
  serifTamilBold: 'NotoSerifTamil-ExtraBold',
};

/**
 * Corner radii, by size of thing: a chip or small control, a field or inner note, a card or group, a sheet or dialog.
 * Buttons and round icon buttons stay fully round, as Material draws them.
 */
export const R = { sm: 10, md: 14, lg: 20, xl: 28 } as const;

export type Variant = 'display' | 'headline' | 'question' | 'title' | 'read' | 'body' | 'bodyM' | 'label' | 'labelM' | 'small';

type Style = { fontFamily: string; fontSize: number; lineHeight: number; letterSpacing?: number };

/**
 * Type roles. Sizes are a step above Material's defaults because a journal is read slowly, and Tamil gets a further
 * lift: Anek Tamil's letters sit smaller than Latin ones at the same size. The text-size setting scales all of it.
 *
 * Hierarchy comes from size, face and colour, not weight: the interface is Anek at 400 and 500 only (600 is kept for
 * the odd strong word), titles are the serif, and English reading text (a couplet's meaning, a note on daily life) is
 * Literata at its text size, so it reads as a page rather than as a control.
 */
export function typeScale(tamil: boolean, scale: number): Record<Variant, Style> {
  const k = (tamil ? 1.08 : 1) * scale;
  const s = (size: number, lh: number, fontFamily: string, letterSpacing?: number): Style => ({
    fontFamily,
    fontSize: Math.round(size * scale * 10) / 10,
    lineHeight: Math.round(lh * scale),
    letterSpacing,
  });
  return {
    // Noto Serif Tamil's vowel signs reach far above and below the line, so Tamil headings get 1.6 leading.
    // Literata's box is 1.49 em tall and its g and y reach 0.23 em down; Android trims the line box to the line height
    // evenly at top and bottom, so below about 1.4 leading the last line's tails are cut (the g of a name on Today).
    display: tamil ? s(30, 48, F.serifTamilMedium) : s(34, 48, F.display, -0.4),
    headline: tamil ? s(23, 37, F.serifTamilMedium) : s(25, 35, F.display, -0.1),
    // The day's question: the serif a size down, at its own optical size, so it is the warmest line on the card.
    question: tamil ? s(20, 32, F.serifTamilMedium) : s(22, 31, F.serifMedium),
    // Anek's Latin runs about a quarter narrower than Literata's and a little shorter, so the interface roles sit a
    // size above the serif ones to look the same size beside them, and nothing that is read goes below 14.
    title: { fontFamily: F.sansMedium, fontSize: 19 * k, lineHeight: Math.round(19 * k * 1.4) },
    read: tamil
      ? { fontFamily: F.sans, fontSize: 18.5 * k, lineHeight: Math.round(33 * scale) }
      : s(17.5, 29, F.serif),
    body: { fontFamily: F.sans, fontSize: 18 * k, lineHeight: Math.round((tamil ? 32 : 27) * scale) },
    bodyM: { fontFamily: F.sans, fontSize: 16.5 * k, lineHeight: Math.round((tamil ? 29 : 24) * scale) },
    label: { fontFamily: F.sansMedium, fontSize: 16 * k, lineHeight: Math.round(16 * k * 1.35) },
    labelM: { fontFamily: F.sans, fontSize: 15 * k, lineHeight: Math.round(15 * k * 1.4) },
    small: { fontFamily: F.sansMedium, fontSize: 13.5 * k, lineHeight: Math.round(13.5 * k * 1.35), letterSpacing: tamil ? 0 : 0.1 },
  };
}

/** A style in Noto Serif Tamil with room for its tall vowel signs (used for Tamil titles in either language). */
export function tamilSerif(size: number, weight: 'regular' | 'medium' | 'semi' = 'medium') {
  const fontFamily = weight === 'regular' ? F.serifTamil : weight === 'semi' ? F.serifTamilSemi : F.serifTamilMedium;
  return { fontFamily, fontSize: size, lineHeight: Math.round(size * 1.62) };
}

export function toneColors(tone: string): [string, string, string] {
  switch (tone) {
    case 'rose':
      return ['#D65473', '#8A2238', '#6C1A2C'];
    case 'indigo':
      return ['#5C72B8', '#26366A', '#1B2852'];
    case 'green':
      return ['#4E9A79', '#1D4B3B', '#143A2D'];
    default:
      return ['#D2714A', '#8E3418', '#6E2810'];
  }
}

/** [hex] moved [k] (0 to 1) of the way towards [to]: for a gradient's lighter or darker end. */
export function mix(hex: string, to: string, k: number): string {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const ch = (i: number) => Math.round(n(hex, i) + (n(to, i) - n(hex, i)) * k).toString(16).padStart(2, '0');
  return `#${ch(0)}${ch(1)}${ch(2)}`;
}

export function alpha(hex: string, a: number): string {
  const v = Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex.slice(0, 7)}${v}`;
}
