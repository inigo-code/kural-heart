import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { memo, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { ActivityIndicator, Animated as RNAnimated, Easing as RNEasing, FlatList, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, StyleProp, TextInputProps, TextStyle, ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayOf, longDate } from '@/lib/dates';
import { PARTS, chapterOf, english, questionFor } from '@/lib/pack';
import type { Chapter, Kural, Part } from '@/lib/pack';
import { openedPhoto, photoUri, thumbUri } from '@/lib/photos';
import { setSettings, useSettings } from '@/lib/settings';
import type { Entry, Weather } from '@/lib/types';
import { Valluvar } from '@/valluvar/Valluvar';
import type { ValluvarState } from '@/valluvar/Valluvar';

import { SikkuThreshold } from './kolam';
import { CoupletText, Leaf, LeafNote, Pronounce } from './leaf';
import { Icon, IconButton, Silk, T, TextLink, raised, starInk, timeLabel } from './parts';
import type { IconName } from './parts';
import { F, R, alpha, tamilSerif } from './theme';
import type { Colors } from './theme';
import { stripAt } from './topStrip';
import type { SkyTab } from './topStrip';
import { useUI } from './ui';

export const MOODS = [
  // Each feeling has its own colour (a day and a night step), shown as a small dot, so it reads at a glance.
  // (They had emoji, which looked like a chat app's reactions beside the couplet and drew differently on every phone.)
  { id: 'calm', en: 'Calm', ta: 'அமைதி', day: '#2E8B6E', night: '#5CC4A0' },
  { id: 'grateful', en: 'Grateful', ta: 'நன்றி', day: '#B07D12', night: '#E2B33C' },
  { id: 'driven', en: 'Driven', ta: 'முயற்சி', day: '#C2502C', night: '#F08A5D' },
  { id: 'unsure', en: 'Seeking clarity', ta: 'தெளிவு', day: '#3B6FC2', night: '#7CA3F0' },
  { id: 'anxious', en: 'Anxious', ta: 'கவலை', day: '#8A5BC2', night: '#B48AE8' },
  { id: 'angry', en: 'Angry', ta: 'சினம்', day: '#C23A3A', night: '#F07070' },
  { id: 'lonely', en: 'Lonely', ta: 'தனிமை', day: '#5A6F8A', night: '#9DB0C8' },
  { id: 'missing', en: 'Missing someone', ta: 'ஏக்கம்', day: '#C2457A', night: '#F08AB4' },
  { id: 'heavy', en: 'Very heavy', ta: 'மிகக் கனம்', day: '#4B5480', night: '#8E97C8' },
] as const;

export type Mood = (typeof MOODS)[number];

export const moodTint = (m: Mood, c: Colors) => (c.isNight ? m.night : m.day);

/** A feeling's colour as a small dot, beside its name. */
export function MoodDot({ m, size = 10 }: { m: Mood; size?: number }) {
  const { c } = useUI();
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: moodTint(m, c) }} />;
}

/** A feeling to pick: its colour dot and its name; chosen, the chip takes a soft wash of that colour and its edge. */
export function MoodChip({ m, on, onPress }: { m: Mood; on: boolean; onPress: () => void }) {
  const { c, tamil } = useUI();
  const tint = moodTint(m, c);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={tamil ? m.ta : m.en}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        minHeight: 40,
        borderRadius: R.sm,
        paddingLeft: 12,
        paddingRight: 14,
        paddingVertical: 8,
        borderWidth: 1.5,
        borderColor: on ? tint : 'transparent',
        backgroundColor: on ? alpha(tint, c.isNight ? 0.22 : 0.14) : pressed ? c.surface3 : c.surface2,
      })}>
      <MoodDot m={m} />
      <T v="label" color={c.ink} numberOfLines={1}>
        {tamil ? m.ta : m.en}
      </T>
    </Pressable>
  );
}

export const moodLabel = (id: string | null, tamil: boolean) => {
  const m = MOODS.find((x) => x.id === id);
  return m ? (tamil ? m.ta : m.en) : null;
};

export const WEATHER_NAMES: [Weather['kind'], string, string][] = [
  ['sun', 'Sunny', 'வெயில்'],
  ['partly', 'Partly cloudy', 'சிறிது மேகம்'],
  ['cloud', 'Cloudy', 'மேகமூட்டம்'],
  ['rain', 'Rain', 'மழை'],
  ['storm', 'Storm', 'இடிமழை'],
  ['fog', 'Mist', 'பனிமூட்டம்'],
  ['wind', 'Windy', 'காற்று'],
  ['snow', 'Cold', 'குளிர்'],
];

export function weatherLabel(w: Weather, tamil: boolean): string {
  const n = WEATHER_NAMES.find((x) => x[0] === w.kind);
  const name = n ? (tamil ? n[2] : n[1]) : w.kind;
  return w.temp != null ? `${name} · ${Math.round(w.temp)}°` : name;
}

export const partColor = (p: Part, c: Colors) => (p === 'aram' ? c.aram : p === 'porul' ? c.porul : c.inbam);

export function translator(which: string): string {
  return which === 'pope' ? 'G. U. Pope, 1886' : which === 'popeprose' ? 'G. U. Pope, 1886, prose' : 'V. V. S. Aiyar, 1916';
}

/** The question for a lens (Mind, Speech, Action): each chapter asks its own three. */
export function questionText(k: Kural, lens: number, tamil: boolean): string {
  const q = questionFor(k, lens);
  return tamil ? q.ta : q.en;
}

/** "Chapter 40 · கல்வி · Learning · Kural 391", or the Tamil form. */
export function kuralRef(k: Kural, tamil: boolean): string {
  const ch = chapterOf(k);
  return tamil ? `அதிகாரம் ${ch.n} · ${ch.ta} · குறள் ${k.n}` : `Chapter ${ch.n} · ${ch.ta} · ${ch.en} · Kural ${k.n}`;
}

export const timeOf = (e: Entry) => {
  const d = new Date(e.created);
  return timeLabel(d.getHours() * 60 + d.getMinutes());
};

/**
 * The couplet on its leaf. Turned, it shows Pope's verse on the back: the leaf tips over on its long side, as an
 * olai is turned in the hand, and comes back up showing the other face.
 *
 * Both faces stay mounted in fixed places and only their opacity changes, so turning never re-lays out the couplet
 * (which used to flicker as its size was measured afresh) and the leaf keeps the taller face's height throughout.
 */
export function KuralLeaf({ k, turned = false, onPress, max }: { k: Kural; turned?: boolean; onPress?: () => void; max?: number }) {
  const { c, tamil, type, still } = useUI();
  const ch = chapterOf(k);
  const [backH, setBackH] = useState(0);
  // The face on show trails [turned] by half a turn: it changes while the leaf is edge-on.
  const [flipped, setFlipped] = useState(turned);
  // With motion reduced the face simply changes.
  const shown = still ? turned : flipped;
  const tip = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    if (turned === flipped) {
      // Turned straight back before reaching edge-on: settle flat again.
      tip.value = withTiming(0, { duration: 180, easing: Easing.out(Easing.cubic) });
      return;
    }
    tip.value = withTiming(90, { duration: 190, easing: Easing.in(Easing.cubic) }, (done) => {
      if (!done) return;
      scheduleOnRN(setFlipped, turned);
      tip.value = -90;
      tip.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) });
    });
    // Only a new [turned] starts a turn; [flipped] catching up must not restart it. tip is a stable shared value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned, still]);
  // A touch of lift as it turns: it comes slightly towards you and its shadow eases off.
  const tipping = useAnimatedStyle(() => {
    const edge = Math.abs(tip.value) / 90;
    return { transform: [{ perspective: 1200 }, { rotateX: `${tip.value}deg` }, { scale: 1 + edge * 0.03 }] };
  });
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}>
      <Animated.View style={tipping}>
        <Leaf>
          <View style={{ alignSelf: 'stretch', minHeight: backH, justifyContent: 'center' }}>
            <View
              style={{ alignItems: 'flex-start', opacity: shown ? 0 : 1 }}
              accessibilityElementsHidden={shown}
              importantForAccessibility={shown ? 'no-hide-descendants' : 'auto'}>
              <CoupletText a={k.a} b={k.b} max={max} />
              <Pronounce a={k.a} b={k.b} />
              <LeafNote>{tamil ? `அதிகாரம் ${ch.n} · ${ch.ta} · குறள் ${k.n}` : `Chapter ${ch.n} · ${ch.ta} · Kural ${k.n}`}</LeafNote>
            </View>
            <View
              pointerEvents="none"
              style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'center', opacity: shown ? 1 : 0 }}
              accessibilityElementsHidden={!shown}
              importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}>
              <View onLayout={(e) => setBackH(Math.ceil(e.nativeEvent.layout.height))} style={{ alignItems: 'flex-start' }}>
                {[k.pa, k.pb].map((line, i) => (
                  <Text key={i} style={[type.body, { fontFamily: F.serifItalic, color: c.leafInk, marginTop: i ? 4 : 0 }]}>
                    {line}
                  </Text>
                ))}
                <LeafNote>{`G. U. Pope, 1886 · ${ch.en} · ${k.n}`}</LeafNote>
              </View>
            </View>
          </View>
        </Leaf>
      </Animated.View>
    </Pressable>
  );
}

/**
 * A value that changes behind a soft fade: when [value] changes, what was showing fades out, the new value takes its
 * place while nothing is visible, and it fades in. Returns the value to draw and the style for the fading view. It
 * animates opacity directly, not with an entering animation, which Android could leave stuck unshown (the empty leaf).
 */
export function useCrossfade<V>(value: V): [V, ReturnType<typeof useAnimatedStyle>] {
  const { still } = useUI();
  const [shown, setShown] = useState(value);
  const o = useSharedValue(1);
  useEffect(() => {
    if (still) return;
    if (value === shown) {
      o.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.quad) });
      return;
    }
    o.value = withTiming(0, { duration: 140, easing: Easing.in(Easing.quad) }, (done) => {
      if (done) scheduleOnRN(setShown, value);
    });
    // o is a stable shared value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, shown, still]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return [still ? value : shown, style];
}

/**
 * A long list on another search or filter draws its first screenful at once and the rest just after, instead of every
 * row it had room for (46 couplets at a time, a second or more on a slow phone). [which] names what is being shown.
 */
export function useFirstRows<T>(items: T[], which: string): T[] {
  const [drawn, setDrawn] = useState(which);
  useEffect(() => {
    if (drawn === which) return;
    const t = setTimeout(() => startTransition(() => setDrawn(which)), 120);
    return () => clearTimeout(t);
  }, [drawn, which]);
  return useMemo(() => (drawn === which ? items : items.slice(0, 8)), [drawn, which, items]);
}

/** The search box. It holds its own words, so a letter redraws the box and not the whole page under it. */
export function SearchBox({ label, onSearch }: { label: string; onSearch: (words: string) => void }) {
  const { c, L, type } = useUI();
  const [text, setText] = useState('');
  const change = (t: string) => {
    setText(t);
    startTransition(() => onSearch(t));
  };
  return (
    <View style={{ margin: 16, borderRadius: 14, backgroundColor: c.surface2, minHeight: 54, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Icon name="search" color={c.ink3} size={20} />
      <TextInput
        value={text}
        onChangeText={change}
        placeholder={label}
        placeholderTextColor={c.ink3}
        accessibilityLabel={label}
        selectionColor={c.primary}
        maxFontSizeMultiplier={1.6}
        style={[type.body, { flex: 1, color: c.ink, paddingVertical: 10 }]}
      />
      {/* Its touch area is wider than the cross, so it reaches into the padding: the cross sits as far in as the glass. */}
      {text ? (
        <View style={{ marginRight: -12 }}>
          <IconButton name="close" label={L.close} onPress={() => change('')} color={c.ink3} />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Props for a tab's ScrollView that keep it inside its content when the content gets shorter. Android leaves a scroll
 * view where it was when its page shrinks (Today scrolled down in Tamil, then English chosen in Settings), so an
 * empty band showed at the foot until the next touch. A tab that is not on screen can't be scrolled, so it is checked
 * again when the tab is opened. A tab that opens on a painted [sky] also brings in the strip behind the clock.
 */
export function useScrollClamp(ref: RefObject<ComponentRef<typeof ScrollView> | null>, sky?: SkyTab) {
  const m = useRef({ y: 0, view: 0, content: 0 });
  const clamp = useCallback(() => {
    const { y, view, content } = m.current;
    if (!view || !content) return;
    const max = Math.max(0, content - view);
    if (y > max + 1) ref.current?.scrollTo({ y: max, animated: false });
  }, [ref]);
  useFocusEffect(clamp);
  // A page opening again (the app closed with Back and reopened) starts at its top, and so does its strip.
  useEffect(() => {
    if (sky) stripAt(sky, 0);
  }, [sky]);
  return {
    scrollEventThrottle: 32,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      m.current.y = e.nativeEvent.contentOffset.y;
      if (sky) stripAt(sky, m.current.y);
    },
    onLayout: (e: LayoutChangeEvent) => {
      m.current.view = e.nativeEvent.layout.height;
      clamp();
    },
    onContentSizeChange: (_w: number, h: number) => {
      m.current.content = h;
      clamp();
    },
  };
}

/**
 * Holds its height and eases to the new one when its content grows or shrinks (a longer meaning, a taller leaf), so
 * what sits below glides instead of jumping. [bleed] leaves room for a shadow that would otherwise be clipped.
 */
export function SmoothHeight({ children, style, bleed = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; bleed?: number }) {
  const { still } = useUI();
  const h = useSharedValue(-1);
  const box = useAnimatedStyle(() => (h.value < 0 ? {} : { height: h.value }));
  // Once measured, the content is laid out on its own rather than inside the box: a child of a clipped box is
  // measured at most the box's height, so text that grew (a longer question, Tamil wrapping to one more line) was
  // cut to the old height and never reported its new one.
  const free = useAnimatedStyle(() => (h.value < 0 ? {} : { position: 'absolute', left: 0, right: 0, top: 0 }));
  return (
    <Animated.View style={[{ overflow: 'hidden', margin: -bleed }, box]}>
      <Animated.View
        style={[{ padding: bleed }, style, free]}
        onLayout={(e) => {
          const v = e.nativeEvent.layout.height;
          h.set(h.get() < 0 || still ? v : withTiming(v, { duration: 260, easing: Easing.out(Easing.cubic) }));
        }}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

/**
 * A piece of a screen that rises softly into place the first time the screen shows it, [i] steps after the first, so
 * a page settles in from top to bottom instead of appearing all at once. Beyond the tenth piece (a long list as it
 * scrolls) nothing waits. Nothing moves with Reduce motion on.
 */
export function Rise({ i = 0, children, style }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { still } = useUI();
  return (
    <Animated.View
      // No layout animation: on Android it holds a stale size while it runs, which crops text and lets the next
      // section ride over this one when a couplet's English grows.
      entering={still || i >= 10 ? undefined : FadeInDown.duration(420).delay(80 + Math.min(i, 8) * 70).easing(Easing.out(Easing.cubic)).withInitialValues({ transform: [{ translateY: 14 }] })}>
      {/* The look sits on an inner view: Android can leave an animating view with a background unshown. */}
      <View style={style}>{children}</View>
    </Animated.View>
  );
}

/** The English chosen in Settings, under a couplet. */
export const MUVA_BY = { en: 'Mu. Varadarasanar, Tamil', ta: 'மு. வரதராசனார் தெளிவுரை' };

/** The couplet's meaning under it: Mu. Va.'s Tamil explanation when Tamil leads, else the chosen English. */
export function MeaningUnder({ k }: { k: Kural }) {
  const s = useSettings();
  const { c, tamil } = useUI();
  const ta = tamil && !!k.ta;
  return (
    <View>
      <T v="read" color={c.ink2}>
        {ta ? k.ta : english(k, s.translation)}
      </T>
      <T v="labelM" color={c.ink3} style={{ marginTop: 4 }}>
        {ta ? MUVA_BY.ta : translator(s.translation)}
      </T>
    </View>
  );
}

/**
 * For daily life: a short note on living the couplet today, where one has been written. Nothing otherwise. Set as a
 * note in the margin of the page: a quiet label and the words, on a soft ground, with no icon to compete with the leaf.
 */
export function WisdomNote({ k, style }: { k: Kural; style?: StyleProp<ViewStyle> }) {
  const { c, tr, tamil } = useUI();
  if (!k.w) return null;
  return (
    <View style={[{ borderRadius: R.md, backgroundColor: c.surface2, paddingHorizontal: 16, paddingVertical: 16 }, style]}>
      <T v="labelM" color={c.ink3}>
        {tr('For daily life', 'அன்றாட வாழ்வில்')}
      </T>
      <T v="read" color={c.ink} style={{ marginTop: 4 }}>
        {tamil ? k.w.ta : k.w.en}
      </T>
    </View>
  );
}

/**
 * The three ways into a couplet (Mind, Speech, Action) and the chapter's question for the one chosen. The choice is
 * remembered, so the page you write opens on the same question.
 */
/** On silk the English question is a sentence in Literata italic (Lamp and silk; the Tamil keeps its serif). */
export const silkItalic = { fontFamily: F.serifItalic } as const;

export function LensQuestion({ k, silk }: { k: Kural; silk?: boolean }) {
  const { c, tamil } = useUI();
  const lens = useSettings().lastLens;
  const [question, fade] = useCrossfade(questionText(k, lens, tamil));
  return (
    <>
      <LensChips value={lens} onChange={(i) => setSettings({ lastLens: i })} silk={silk} style={{ marginTop: 12 }} />
      <SmoothHeight>
        <Animated.View style={fade}>
          <T v="question" color={silk ? c.onSilk : undefined} style={[{ marginTop: 16 }, silk && !tamil ? silkItalic : null]}>
            {question}
          </T>
        </Animated.View>
      </SmoothHeight>
    </>
  );
}

/**
 * Mind, Speech, Action: the same quiet tabs on Today and on the page you write, so the one choice looks like one
 * thing in both places. The chosen one is soft, not filled, so the screen's one filled button stays the way on.
 * 40dp tall with 4dp of slop, so each takes a 48dp touch.
 */
export function LensChips({ value, onChange, silk, style }: { value: number; onChange: (i: number) => void; silk?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c, L } = useUI();
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, style]}>
      {L.lens.map((name, i) => {
        const on = value === i;
        return (
          <Pressable
            key={name}
            onPress={() => onChange(i)}
            hitSlop={4}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => ({
              borderRadius: R.sm,
              // On a part's card (surface2) the resting chip steps up to surface3, so it still reads as a chip.
              backgroundColor: on ? c.primarySoft : pressed ? (silk ? c.line : c.surface3) : silk ? c.surface3 : c.surface2,
              minHeight: 40,
              paddingHorizontal: 16,
              justifyContent: 'center',
            })}>
            <T v="label" color={on ? c.onSoft : c.ink2}>
              {name}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * A title that never breaks mid-word: its longest word is measured unseen and the whole title shrinks (to [floor] at
 * most) when that word would not fit the width it has, as a long Tamil name on a small phone or with large text.
 * [look] gives the text's style at a size; [most] is its maxFontSizeMultiplier. Give it a key when [text] changes.
 */
export function FitTitle({ text, size, look, most, floor = 0.6, style }: { text: string; size: number; look: (size: number) => StyleProp<TextStyle>; most?: number; floor?: number; style?: StyleProp<ViewStyle> }) {
  const [box, setBox] = useState(0);
  const [words, setWords] = useState<number[]>([]);
  const parts = text.split(/\s+/);
  const widest = Math.max(0, ...words);
  const fit = box && widest > box * 0.96 ? Math.max(floor, (box * 0.96) / widest) : 1;
  return (
    <View onLayout={(e) => setBox(Math.floor(e.nativeEvent.layout.width))} style={style}>
      {/* Wider than the screen, so a word that would not fit still measures its whole width. */}
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, top: 0, width: 2000, opacity: 0, alignItems: 'flex-start' }}>
        {parts.map((w, i) => (
          <Text
            key={i}
            numberOfLines={1}
            maxFontSizeMultiplier={most}
            onLayout={(e) => {
              const wd = Math.ceil(e.nativeEvent.layout.width);
              setWords((ws) => (ws[i] === wd ? ws : Object.assign([...ws], { [i]: wd })));
            }}
            style={look(size)}
          >
            {w}
          </Text>
        ))}
      </View>
      <Text maxFontSizeMultiplier={most} style={look(size * fit)}>
        {text}
      </Text>
    </View>
  );
}

/**
 * The top of a kural or chapter page (DESIGN.md): the chapter in its part's silk, its Tamil name set large, the English
 * name under it in English, and the part and chapter number above. [room] leaves space at the foot for the leaf to
 * lie over it.
 */
export function ChapterSilk({ ch, room = 0, style }: { ch: Chapter; room?: number; style?: StyleProp<ViewStyle> }) {
  const { c, tamil, scale } = useUI();
  // The chapter's name is a title: it grows with the text size (the app's and the phone's) up to 1.3x, and stays
  // larger than the reading text.
  return (
    <Silk part={ch.part} style={[{ paddingTop: 18, paddingBottom: 20 + room }, style]}>
      <T v="label" color={c.silkLabel}>
        {tamil ? `${PARTS[ch.part].ta} · அதிகாரம் ${ch.n}` : `${PARTS[ch.part].en} · ${PARTS[ch.part].ta} · Chapter ${ch.n}`}
      </T>
      <FitTitle
        key={ch.n}
        text={ch.ta}
        size={34 * Math.min(scale, 1.3)}
        most={1.3 / Math.min(scale, 1.3)}
        look={(size) => [tamilSerif(Math.round(size)), { fontFamily: F.serifTamilBold, color: c.onSilk }]}
        style={{ marginTop: 6 }}
      />
      {tamil ? null : <Text style={{ fontFamily: F.serifItalic, fontSize: 16 * scale, lineHeight: Math.round(23 * scale), color: c.silkLabel }}>{ch.en}</Text>}
    </Silk>
  );
}

/** Valluvar inside the soft arch used on onboarding, lock and empty states. */
export function ArchValluvar({ state, size = 230, typing, once, nod }: { state: ValluvarState; size?: number; typing?: boolean; once?: boolean; nod?: boolean }) {
  const { c } = useUI();
  return (
    <View style={{ alignItems: 'center' }}>
    <View style={{ width: size + 20, height: size + 20, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View
        style={{
          position: 'absolute',
          left: 18,
          right: 18,
          top: 18,
          bottom: 0,
          backgroundColor: c.arch,
          borderTopLeftRadius: size / 2,
          borderTopRightRadius: size / 2,
          borderBottomLeftRadius: 20,
          borderBottomRightRadius: 20,
        }}
      />
      <Valluvar state={state} size={size} typing={typing} once={once} nod={nod} />
    </View>
      <SikkuThreshold height={16} style={{ width: size - 16, marginTop: 6 }} />
    </View>
  );
}

/** A page's photo to draw, whole or its [small] copy: at once if it is open already, else as soon as it is. */
export function usePhoto(id: string | null | undefined, small = false) {
  const [got, setGot] = useState<{ id: string; uri: string | null } | null>(() => {
    const uri = id ? openedPhoto(id, small) : undefined;
    return id && uri ? { id, uri } : null;
  });
  const have = got?.id === id && !!got?.uri;
  useEffect(() => {
    if (!id || have) return;
    let live = true;
    (small ? thumbUri(id) : photoUri(id)).then((uri) => live && setGot({ id, uri })).catch(() => {});
    return () => {
      live = false;
    };
  }, [id, small, have]);
  return got && got.id === id ? got.uri : null;
}

export function PhotoThumb({ id, size, round }: { id: string; size: number; round?: boolean }) {
  const { c } = useUI();
  const uri = usePhoto(id, true);
  return (
    <View style={{ width: size, height: size, borderRadius: round ? size / 2 : 12, overflow: 'hidden', backgroundColor: c.surface2 }}>
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" /> : null}
    </View>
  );
}

/** One photo of a page, cropped to a tidy size; tap to see it whole. */
function PhotoTile({ id, height, width, onPress }: { id: string; height: number; width?: number; onPress: () => void }) {
  const { c, tr } = useUI();
  const uri = usePhoto(id);
  return (
    <Pressable onPress={onPress} accessibilityRole="imagebutton" accessibilityLabel={tr('Open photo', 'படத்தைத் திற')} style={{ width: width ?? '100%', height, borderRadius: R.md, overflow: 'hidden', backgroundColor: c.surface2 }}>
      {uri ? <Image source={{ uri }} style={{ flex: 1 }} contentFit="cover" transition={150} /> : null}
      <View style={{ position: 'absolute', right: 8, bottom: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(20,16,12,0.5)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="expand" size={16} color="#F6F2EA" />
      </View>
    </Pressable>
  );
}

/**
 * A page's photos, kept compact: one fills the width at a modest height, more sit two to a row as squares. Tapping
 * one opens the viewer, the photos whole on black, swiped through one by one.
 */
export function PhotoGallery({ ids }: { ids: string[] }) {
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<number | null>(null);
  if (!ids.length) return null;
  const half = (width - 40 - 10) / 2;
  return (
    <>
      {ids.length === 1 ? (
        <PhotoTile id={ids[0]} height={230} onPress={() => setOpen(0)} />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {ids.map((id, i) => (
            <PhotoTile key={id} id={id} width={half} height={half} onPress={() => setOpen(i)} />
          ))}
        </View>
      )}
      <PhotoViewer ids={ids} start={open} onClose={() => setOpen(null)} />
    </>
  );
}

function ViewerImage({ id, width, height }: { id: string; width: number; height: number }) {
  const uri = usePhoto(id);
  return <View style={{ width, height, justifyContent: 'center' }}>{uri ? <Image source={{ uri }} style={{ width, height }} contentFit="contain" /> : <ActivityIndicator color="#FFFFFF" />}</View>;
}

/** Photos at full size on black: swipe between them, a count at the top, close to go back. */
function PhotoViewer({ ids, start, onClose }: { ids: string[]; start: number | null; onClose: () => void }) {
  const { L } = useUI();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [at, setAt] = useState(0);
  const [was, setWas] = useState<number | null>(null);
  if (start !== was) {
    setWas(start);
    if (start != null) setAt(start);
  }
  return (
    <Modal visible={start != null} transparent={false} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000000' }}>
        {start != null ? (
          <FlatList
            data={ids}
            horizontal
            pagingEnabled
            initialScrollIndex={start}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            showsHorizontalScrollIndicator={false}
            keyExtractor={(id) => id}
            onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => <ViewerImage id={item} width={width} height={height} />}
          />
        ) : null}
        <View style={{ position: 'absolute', top: insets.top + 8, left: 12, right: 16, flexDirection: 'row', alignItems: 'center' }}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={L.close} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={22} color="#FFFFFF" />
          </Pressable>
          <View style={{ flex: 1 }} />
          {ids.length > 1 ? (
            <T v="label" color="#FFFFFF">
              {`${at + 1} / ${ids.length}`}
            </T>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

export function Avatar({ size }: { size: number }) {
  const s = useSettings();
  const { c, type } = useUI();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {s.avatar ? (
        <PhotoThumb id={s.avatar} size={size} round />
      ) : s.name ? (
        <Text style={[type.headline, { color: c.onSoft, fontSize: size * 0.42, lineHeight: size * 0.6 }]}>{s.name.slice(0, 1).toUpperCase()}</Text>
      ) : (
        <Icon name="user" color={c.onSoft} size={size * 0.45} />
      )}
    </View>
  );
}

/** A small marker on a journal card: a voice note or a video is kept with the page. */
function MediaMark({ icon, n }: { icon: 'mic' | 'play'; n: number }) {
  const { c } = useUI();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: c.surface2 }}>
      <Icon name={icon} size={13} color={c.ink2} />
      {n > 1 ? <T v="small" color={c.ink2}>{String(n)}</T> : null}
    </View>
  );
}

/** One page in a list: its date, couplet number, the first lines and a photo, then its details. */
export const EntryCard = memo(function EntryCard({ e }: { e: Entry }) {
  const { c, tamil, L, type } = useUI();
  const router = useRouter();
  const ch = chapterOf(e.kural);
  const bits = [
    moodLabel(e.mood, tamil),
    e.weather ? weatherLabel(e.weather, tamil) : null,
    e.place?.name,
    timeOf(e),
    ...e.tags.map((t) => `#${t}`),
  ].filter(Boolean);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/page/[id]', params: { id: e.id } })}
      accessibilityRole="button"
      style={({ pressed }) => ({ marginHorizontal: 16, marginVertical: 6, borderRadius: R.lg, backgroundColor: pressed ? c.surface2 : c.surface, padding: 16, ...raised(c) })}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <Text style={[type.question, { fontSize: type.question.fontSize * 0.82, lineHeight: type.question.lineHeight * 0.84, color: c.ink2, flex: 1, marginRight: 10 }]} numberOfLines={2}>
          {longDate(e.date, tamil)}
        </Text>
        {/* As tall as the date's first line, so it stays level with it when a long date takes two. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', height: type.question.lineHeight * 0.84 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: partColor(ch.part, c), marginRight: 6 }} />
          <T v="label" color={c.ink2}>{`${L.kural} ${e.kural}`}</T>
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 6, gap: 10 }}>
        {/* Only the first lines show, so a long page isn't read through to draw its card. */}
        <T v="body" numberOfLines={3} color={e.text ? undefined : c.ink3} style={{ flex: 1 }}>
          {e.text ? plainMarkdown(e.text.slice(0, 600)) : tamil ? ch.ta : ch.en}
        </T>
        {e.photos[0] ? <PhotoThumb id={e.photos[0]} size={64} /> : null}
      </View>
      {bits.length || e.audio.length || e.videos.length || e.starred ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
          {e.starred ? <Icon name="star" size={15} fill color={starInk(c)} stroke={1.4} /> : null}
          {e.audio.length ? <MediaMark icon="mic" n={e.audio.length} /> : null}
          {e.videos.length ? <MediaMark icon="play" n={e.videos.length} /> : null}
          <T v="labelM" color={c.ink3} numberOfLines={2} style={{ flex: 1 }}>
            {bits.join(' · ')}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
});

// --- light Markdown: # heading, - list, - [ ] checklist, > quote, **bold** and _italic_ ---

// An underscore inside a word (a file name, an address) is only an underscore.
const INLINE = /\*\*(.+?)\*\*|(?<![\w\u00C0-\u024F\u0B80-\u0BFF])_(?!\s)(.+?)(?<!\s)_(?![\w\u00C0-\u024F\u0B80-\u0BFF])/g;

export function plainMarkdown(text: string): string {
  return text
    .split('\n')
    .map((l) => l.replace(/^(#{1,3} |- \[[ xX]\] |- |\* |> )/, ''))
    .join('\n')
    .replace(INLINE, (_m, b: string, i: string) => b || i);
}

function inline(s: string, key: string, style?: StyleProp<TextStyle>): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0;
  let n = 0;
  for (const m of s.matchAll(INLINE)) {
    if (m.index! > at) out.push(s.slice(at, m.index));
    if (m[1]) out.push(<Text key={`${key}b${n++}`} style={[style, { fontFamily: F.sansBold }]}>{m[1]}</Text>);
    else if (m[2]) out.push(<Text key={`${key}i${n++}`} style={[style, { fontStyle: 'italic' }]}>{m[2]}</Text>);
    at = m.index! + m[0].length;
  }
  out.push(s.slice(at));
  return out;
}

/** Tick or untick the checklist item on line [i] of a page's words. */
export function tickLine(text: string, i: number): string {
  return text
    .split('\n')
    .map((l, n) => (n !== i ? l : l.startsWith('- [ ] ') ? `- [x] ${l.slice(6)}` : l.replace(/^- \[[xX]\] /, '- [ ] ')))
    .join('\n');
}

/** A page's words with their light formatting. With [onTick], a tap on a checklist item ticks it. */
export function Markdown({ text, style, onTick }: { text: string; style: StyleProp<TextStyle>; onTick?: (line: number) => void }) {
  const { c } = useUI();
  const lines = text.split('\n');
  return (
    <Text style={style}>
      {lines.map((raw, i) => {
        const nl = i < lines.length - 1 ? '\n' : '';
        const k = `l${i}`;
        const head = /^#{1,3} /.exec(raw);
        if (head)
          return (
            <Text key={k} style={{ fontFamily: F.serifSemi, fontSize: 24 }}>
              {inline(raw.slice(head[0].length), k)}
              {nl}
            </Text>
          );
        if (raw.startsWith('- [ ] '))
          return (
            <Text key={k} onPress={onTick && (() => onTick(i))} suppressHighlighting accessibilityRole="checkbox" accessibilityState={{ checked: false }}>
              {'☐  '}
              {inline(raw.slice(6), k)}
              {nl}
            </Text>
          );
        if (/^- \[[xX]\] /.test(raw))
          return (
            <Text key={k} onPress={onTick && (() => onTick(i))} suppressHighlighting accessibilityRole="checkbox" accessibilityState={{ checked: true }} style={{ color: c.ink3 }}>
              <Text style={{ color: c.primary }}>{'☑  '}</Text>
              {inline(raw.slice(6), k)}
              {nl}
            </Text>
          );
        if (raw.startsWith('- ') || raw.startsWith('* '))
          return (
            <Text key={k}>
              <Text style={{ color: c.primary }}>{'•  '}</Text>
              {inline(raw.slice(2), k)}
              {nl}
            </Text>
          );
        if (raw.startsWith('> '))
          return (
            <Text key={k} style={{ fontStyle: 'italic', color: c.ink2 }}>
              {'“'}
              {inline(raw.slice(2), k)}
              {'”'}
              {nl}
            </Text>
          );
        return (
          <Text key={k}>
            {inline(raw, k)}
            {nl}
          </Text>
        );
      })}
    </Text>
  );
}

// --- inputs and dialogs ---

export function Field({ value, onChangeText, placeholder, secret, style, ...rest }: TextInputProps & { secret?: boolean; style?: StyleProp<TextStyle> }) {
  const { c, type } = useUI();
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={c.ink3}
      secureTextEntry={secret}
      autoCorrect={!secret}
      autoCapitalize={secret ? 'none' : 'sentences'}
      accessibilityLabel={placeholder}
      selectionColor={c.primary}
      cursorColor={c.primary}
      maxFontSizeMultiplier={1.6}
      style={[type.body, { color: c.ink, backgroundColor: c.surface, borderRadius: R.md, paddingHorizontal: 16, paddingVertical: 14, minHeight: 56 }, style]}
      {...rest}
    />
  );
}

/** A centred dialog, like Android's own. */
export function Dialog({
  visible,
  title,
  children,
  onClose,
  actions,
}: {
  visible: boolean;
  title?: string;
  children?: ReactNode;
  onClose: () => void;
  actions?: { label: string; onPress: () => void; color?: string; disabled?: boolean }[];
}) {
  const { c } = useUI();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: c.surface, borderRadius: 28, padding: 22, maxHeight: '90%' }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
              {title ? <T v="headline">{title}</T> : null}
              {children}
            </ScrollView>
            {actions?.length ? (
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 8 }}>
                {actions.map((a) => (
                  <TextLink key={a.label} label={a.label} onPress={a.disabled ? () => {} : a.onPress} color={a.disabled ? c.ink3 : a.color} />
                ))}
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/**
 * A sheet that rises from the foot of the screen. The dimmed backdrop fades in where it is and only the sheet slides
 * up (a Modal's own "slide" carries the backdrop with it). React Native's own Animated moves it: inside a Modal's
 * window it lands flush on the bottom edge, where an entering animation could leave a gap under the sheet.
 */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const { c, still } = useUI();
  const insets = useSafeAreaInsets();
  const [rise] = useState(() => new RNAnimated.Value(1));
  useEffect(() => {
    if (!visible) return;
    rise.setValue(still ? 0 : 1);
    if (!still) RNAnimated.timing(rise, { toValue: 0, duration: 300, easing: RNEasing.out(RNEasing.cubic), useNativeDriver: true }).start();
  }, [visible, still, rise]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.42)' }]} accessibilityLabel="Close" />
        <RNAnimated.View
          style={{
            maxHeight: '88%',
            backgroundColor: c.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingBottom: insets.bottom,
            transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, 600] }) }],
          }}>
          <View style={{ alignSelf: 'center', width: 32, height: 4, borderRadius: 2, backgroundColor: c.surface3, marginTop: 12 }} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 16, paddingBottom: 24 }}>{children}</ScrollView>
        </RNAnimated.View>
      </View>
    </Modal>
  );
}

export function Wrap({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, style]}>{children}</View>;
}

export type Action = { icon: IconName; label: string; onPress: () => void; on?: boolean };

/**
 * A couplet's actions: round icon buttons in one row with their names under them, like a player's controls. The
 * one that is on (Listen while it reads, the leaf while it is turned) fills with the accent.
 */
export function ActionRow({ items, style }: { items: Action[]; style?: StyleProp<ViewStyle> }) {
  const { c } = useUI();
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 12 }, style]}>
      {items.map((a) => (
        <Pressable
          key={a.icon + a.label}
          onPress={a.onPress}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          accessibilityState={a.on != null ? { selected: a.on } : undefined}
          style={{ flex: 1, maxWidth: 104, alignItems: 'center', gap: 8, paddingVertical: 4 }}>
          {({ pressed }) => (
            <>
              <View
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 29,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: a.on ? c.primary : pressed ? c.primarySoft : c.surface,
                  borderWidth: a.on ? 0 : 1,
                  borderColor: c.line,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                }}>
                <Icon name={a.icon} size={24} color={a.on ? c.onPrimary : pressed ? c.onSoft : c.ink} />
              </View>
              <T v="labelM" color={a.on ? c.primary : c.ink2} numberOfLines={3} style={{ textAlign: 'center', paddingHorizontal: 2 }}>
                {a.label}
              </T>
            </>
          )}
        </Pressable>
      ))}
    </View>
  );
}

/**
 * Wider ways on from a couplet (choose another, say how you feel): quiet outlined rows with an icon, side by side
 * while every label fits on one line. Once one would wrap ("How is your heart?" on a phone), they stack,
 * each full width, so neither is a lopsided two-line pill.
 */
export function LinkPills({ items, style }: { items: Action[]; style?: StyleProp<ViewStyle> }) {
  const { c } = useUI();
  const [stacked, setStacked] = useState(false);
  return (
    <View style={[{ flexDirection: stacked ? 'column' : 'row', gap: 10, paddingHorizontal: 20 }, style]}>
      {items.map((a) => (
        <Pressable
          key={a.icon + a.label}
          onPress={a.onPress}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flex: stacked ? undefined : 1,
            minHeight: 52,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: R.md,
            ...raised(c),
            backgroundColor: pressed ? c.surface2 : c.surface,
          })}>
          <Icon name={a.icon} size={20} color={c.ink2} />
          <T
            v="label"
            color={c.ink}
            numberOfLines={2}
            style={{ flex: 1 }}
            onTextLayout={(e) => {
              if (!stacked && e.nativeEvent.lines.length > 1) setStacked(true);
            }}>
            {a.label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

/** A round button that floats over a long list once it has been scrolled down, and takes it back to the top. */
export function ToTop({ visible, onPress }: { visible: boolean; onPress: () => void }) {
  const { c, still, tr } = useUI();
  if (!visible) return null;
  return (
    <Animated.View entering={still ? undefined : FadeInDown.duration(220)} style={{ position: 'absolute', right: 18, bottom: 22 }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={tr('Back to the top', 'மேலே செல்')}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          height: 48,
          paddingHorizontal: 16,
          borderRadius: 24,
          backgroundColor: c.primary,
          elevation: 6,
          shadowColor: '#000',
          transform: [{ scale: pressed ? 0.95 : 1 }],
        })}>
        <View style={{ transform: [{ rotate: '90deg' }] }}>
          <Icon name="back" size={20} color={c.onPrimary} />
        </View>
        <T v="label" color={c.onPrimary}>
          {tr('Top', 'மேலே')}
        </T>
      </Pressable>
    </Animated.View>
  );
}

/** A row of chips that wraps onto the next line, so no chip is ever cut off at the screen's edge. */
export function HScroll({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20 }, style]}>{children}</View>;
}

export function lastLabel(at: number, L: { backupNever: string; backupLast: (s: string) => string }, tamil: boolean): string {
  if (!at) return L.backupNever;
  const d = new Date(at);
  // The 12-hour clock, as everywhere else in the app.
  return L.backupLast(`${longDate(dayOf(d), tamil)}, ${timeLabel(d.getHours() * 60 + d.getMinutes())}`);
}
