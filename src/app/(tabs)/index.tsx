import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { currentThread } from '@/lib/actions';
import { useTabTop } from '@/lib/tabTop';
import { PERIODS, anotherToday, pick, todayKural } from '@/lib/daily';
import { longDate } from '@/lib/dates';
import { useJournal } from '@/lib/journal';
import { chapterOf, english, kural } from '@/lib/pack';
import { markRead, useSettings } from '@/lib/settings';
import { readAloud, stopReading, useSpeaker } from '@/lib/speak';
import { ActionRow, Avatar, KuralLeaf, LensQuestion, LinkPills, MeaningUnder, Rise, SmoothHeight, WisdomNote, useCrossfade, useScrollClamp } from '@/ui/common';
import { ActionCard, Button, Icon, Silk, T } from '@/ui/parts';
import type { IconName } from '@/ui/parts';
import { LampGlow, Scene } from '@/ui/scene';
import { useToday, useUI } from '@/ui/ui';
import { Valluvar } from '@/valluvar/Valluvar';

/** The sun or moon beside the time of day's name. */
const PERIOD_ICON: Record<string, IconName> = { vaigarai: 'moon', kaalai: 'sunrise', nanpagal: 'sun', erpadu: 'sun', maalai: 'sunrise', yaamam: 'moon' };

/** How far the leaf lies over the foot of the scene. */
const LEAF_OVER = 36;

export default function TodayScreen() {
  const { c, L, tamil, tr, period, scale, type, morning } = useUI();
  const s = useSettings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  // The scene is at least 300 tall under the status bar, and grows with the greeting (large text, a long name) so
  // Valluvar always has his corner below it. The greeting keeps to the left of him unless its longest word or the time
  // of day would not fit there (a long name, a narrow phone, large text: the app's size times the phone's); then it
  // takes the whole width, so no word breaks, and Valluvar sits wholly under it.
  const [greetBottom, setGreetBottom] = useState(0);
  const [wordW, setWordW] = useState(0);
  const [labelW, setLabelW] = useState(0);
  // Larger text leaves no room beside the palm for the time of day in both languages: the lead one stays.
  const both = !tamil && scale * fontScale <= 1.1;
  const narrowW = Math.max(240, width * 0.62) - 20;
  const wide = scale * fontScale > 1.3 || Math.max(wordW, labelW) > narrowW;
  // A word wider than the whole screen (a long first name on a small phone) shrinks the greeting to fit, to 70% at most.
  const fullW = (width - 40) * 0.96;
  const fit = wordW > fullW ? Math.max(0.7, fullW / wordW) : 1;
  const greetStyle = fit < 1 ? { fontSize: type.display.fontSize * fit, lineHeight: Math.round(type.display.lineHeight * fit) } : null;
  const sceneH = Math.max(insets.top + 300, greetBottom + (wide ? 200 : 150));
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useTabTop('index', () => scroll.current?.scrollTo({ y: 0, animated: true }));
  const clampProps = useScrollClamp(scroll, 'today');
  const { entries } = useJournal();
  const speaker = useSpeaker();
  const day = useToday();
  // Reading s.dayLog keeps this in step when today's couplet changes; a new day is recorded after drawing.
  const k = kural(s.dayLog[day] ?? pick(s.dayLog, s.seed, day, s.promptMode === 'random'));
  useEffect(() => {
    todayKural(day);
  }, [day]);
  const written = entries.some((e) => e.date === day);
  // The page written today on this couplet, if there is one: the button keeps writing it, and says so.
  const mine = entries.find((e) => e.date === day && e.kural === k.n);
  const thread = currentThread(day);
  // Turned belongs to the couplet it was turned on: a new day's or another couplet starts face up.
  const [turnedFor, setTurnedFor] = useState<number | null>(null);
  const turned = turnedFor === k.n;
  const p = PERIODS[period];
  // நண்பகல் begins at ten, but in English it is still morning until noon.
  const hello = tamil ? p.greetTa : morning ? 'Good morning' : p.greetEn;
  const greeting = s.name ? `${hello},\n${s.name.split(' ')[0]}` : hello;
  const playing = speaker.speaking === k.n;
  // A new couplet fades out and in on the leaf and under it together, and the space they take eases to its new size.
  const [shownN, leafFade] = useCrossfade(k.n);
  const shownK = kural(shownN);
  // A new couplet on screen: whatever was being read stops, so Listen always reads what you see.
  useEffect(() => {
    stopReading();
  }, [k.n]);
  // Today's couplet counts as read once it has been in front of you for a few seconds.
  useFocusEffect(
    useCallback(() => {
      const t = setTimeout(() => markRead(k.n), 4000);
      return () => clearTimeout(t);
    }, [k.n]),
  );
  const part = chapterOf(k).part;
  return (
    <ScrollView ref={scroll} {...clampProps} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 28 }}>
      {/* The scene of the hour, edge to edge under the status bar: sky behind the greeting, Valluvar reading under the
          palms in the corner. It is Today's picture, so Today has no kolam. */}
      {/* The box ends where the leaf begins; the painted scene runs on 36 under the leaf's top. (A negative margin on
          the leaf instead was doubled by its entrance on Android until the next layout, covering Valluvar.) */}
      <View style={{ height: sceneH - LEAF_OVER, zIndex: 0 }}>
        <Scene period={period} width={width} height={sceneH} style={{ position: 'absolute', left: 0, top: 0 }} />
        {/* He recites while Listen plays, rests once you've written today, and otherwise reads. */}
        <View style={{ position: 'absolute', right: 6, bottom: 44 - LEAF_OVER }}>
          <Valluvar state={playing ? 'teaching' : written ? 'resting' : 'reading'} size={150} label={tr('Valluvar', 'வள்ளுவர்')} />
        </View>
        {/* The date and your profile. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + 8, paddingLeft: 20, paddingRight: 16, minHeight: insets.top + 64 }}>
          <T v="label" color={c.ink} style={{ flex: 1 }}>
            {longDate(day, tamil)}
          </T>
          <Pressable onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel={tr('Your profile', 'உங்கள் சுயவிவரம்')} hitSlop={8}>
            <Avatar size={40} />
          </Pressable>
        </View>
        {/* Unseen: the greeting's words one under another, and the time of day, to measure the widest. Wider than the
            screen, so a word that would not fit still measures its whole width. */}
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, top: 0, width: 2000, opacity: 0, alignItems: 'flex-start' }}>
          <View onLayout={(e) => setWordW(Math.ceil(e.nativeEvent.layout.width))} style={{ alignItems: 'flex-start' }}>
            {greeting.split(/\s+/).map((w, i) => (
              <T key={i} v="display" numberOfLines={1}>
                {w}
              </T>
            ))}
          </View>
          <View onLayout={(e) => setLabelW(Math.ceil(e.nativeEvent.layout.width))} style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ width: 18 }} />
            <T v="label" numberOfLines={1}>{both ? `${p.en}  ·  ${p.ta}` : tamil ? p.ta : p.en}</T>
          </View>
        </View>
        <Rise i={0} style={{ paddingLeft: 20, maxWidth: wide ? width - 20 : narrowW + 20 }}>
          <View onLayout={(e) => setGreetBottom(Math.ceil(e.nativeEvent.layout.y + e.nativeEvent.layout.height + insets.top + 64))}>
            <T v="display" style={greetStyle}>
              {greeting}
            </T>
            {/* The time of day (சிறுபொழுது) in the lead language; English leads with its own name and keeps the Tamil
                one beside it. On the sky both are full ink, as the quieter inks would sink into it. The gap clears the
                display face's descenders (the g in a name). */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
              <Icon name={PERIOD_ICON[period]} size={18} color={c.ink} />
              <T v="label" color={c.ink} numberOfLines={1} style={{ flexShrink: 1 }}>
                {tamil ? p.ta : p.en}
                {both ? `  ·  ${p.ta}` : null}
              </T>
            </View>
          </View>
        </Rise>
      </View>
      {/* The leaf lifts over the scene's foot. At night the lamp glows behind it. */}
      <Rise i={1} style={{ paddingHorizontal: 20, zIndex: 1 }}>
        <LampGlow width={width + 80} height={340} style={{ left: -60, top: -110 }} />
        <SmoothHeight bleed={10}>
          <Animated.View style={leafFade}>
            <KuralLeaf k={shownK} turned={turned} onPress={() => router.push({ pathname: '/kural/[n]', params: { n: String(shownK.n) } })} />
          </Animated.View>
        </SmoothHeight>
      </Rise>
      <Rise i={2} style={{ paddingHorizontal: 20, paddingTop: 16 }}>
        <SmoothHeight style={{ paddingBottom: 12 }}>
          <Animated.View style={leafFade}>
            <MeaningUnder k={shownK} />
            <WisdomNote k={shownK} style={{ marginTop: 16 }} />
          </Animated.View>
        </SmoothHeight>
      </Rise>
      <Rise i={3}>
        <ActionRow
          style={{ marginTop: 16 }}
          items={[
            { icon: playing ? 'stop' : 'play', label: playing ? tr('Stop', 'நிறுத்து') : tr('Listen', 'கேள்'), on: playing, onPress: () => readAloud(k, english(k, s.translation)) },
            { icon: 'turn', label: L.turn, on: turned, onPress: () => setTurnedFor(turned ? null : k.n) },
            {
              icon: 'shuffle',
              label: tr('Another', 'வேறு குறள்'),
              onPress: () => {
                stopReading();
                anotherToday();
              },
            },
            { icon: 'share', label: L.share, onPress: () => router.push({ pathname: '/share/[n]', params: { n: String(k.n) } }) },
          ]}
        />
      </Rise>
      {/* The question and the one filled button come straight after the couplet's own actions; the ways elsewhere
          (another couplet by hand, a couplet for a feeling) wait under it. */}
      {/* The question on its couplet's part, in that part's silk. */}
      <Rise i={4} style={{ margin: 20, marginTop: 24 }}>
        <Silk part={part}>
          <T v="label" color={c.silkLabel}>
            {L.todayQ}
          </T>
          <LensQuestion k={k} silk />
          <Button
            label={mine ? L.keep : L.write}
            icon="pen"
            style={{ marginTop: 20 }}
            onPress={() => router.push({ pathname: '/write', params: mine ? { kural: String(k.n), id: mine.id } : { kural: String(k.n) } })}
          />
        </Silk>
      </Rise>
      <Rise i={5}>
        <LinkPills
          style={{ marginBottom: 20 }}
          items={[
            { icon: 'book', label: tr('Choose a couplet', 'குறள் தேர்வு'), onPress: () => router.navigate({ pathname: '/kural', params: { from: 'today' } }) },
            { icon: 'heart', label: L.feel, onPress: () => router.push('/feeling') },
          ]}
        />
      </Rise>
      {thread.days > 0 ? (
        <Rise i={6}>
          <ActionCard
            icon="journey"
            title={L.threadDays(thread.days)}
            sub={tr('Your seals, chapters and insights', 'உங்கள் முத்திரைகள், அதிகாரங்கள், புள்ளிவிவரங்கள்')}
            onPress={() => router.navigate('/journey')}
            style={{ marginHorizontal: 20 }}
          />
        </Rise>
      ) : null}
    </ScrollView>
  );
}
