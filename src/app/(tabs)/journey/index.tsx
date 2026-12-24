import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { currentThread } from '@/lib/actions';
import { useTabTop } from '@/lib/tabTop';
import { addDays, longDate, parseDay, monthName } from '@/lib/dates';
import { useJournal } from '@/lib/journal';
import { CHAPTERS, PARTS, kural } from '@/lib/pack';
import type { Part } from '@/lib/pack';
import { SEALS, sealProgress } from '@/lib/progress';
import type { Seal } from '@/lib/progress';
import { useSettings } from '@/lib/settings';
import { Dialog, Rise, partColor, useScrollClamp } from '@/ui/common';
import { ActionCard, raised, SectionLabel, T } from '@/ui/parts';
import { SealMedal } from '@/ui/seal';
import { Scene } from '@/ui/scene';
import { R, alpha } from '@/ui/theme';
import { useToday, useUI } from '@/ui/ui';
import { Valluvar } from '@/valluvar/Valluvar';

/** Day letters by getDay(), Sunday first: the Journal calendar's. */
const DAY_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_TA = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];

export default function JourneyScreen() {
  const { c, L, tamil, type, tr, still, period, scale } = useUI();
  const { width, fontScale } = useWindowDimensions();
  // With large text (the app's size times the phone's) the title takes the whole width, so no word breaks, and
  // Valluvar walks below it.
  const wide = scale * fontScale > 1.3;
  const [headH, setHeadH] = useState(0);
  const router = useRouter();
  const s = useSettings();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useTabTop('journey', () => scroll.current?.scrollTo({ y: 0, animated: true }));
  const clampProps = useScrollClamp(scroll, 'journey');
  const { entries } = useJournal();
  const t = useToday();
  const thread = currentThread(t);
  const [cheering, setCheering] = useState(thread.writtenToday);
  useFocusEffect(
    useCallback(() => {
      setCheering(thread.writtenToday);
      // The celebration plays twice, 1.2 s and 2.4 s a round, and is over by now.
      const done = thread.writtenToday && !still ? setTimeout(() => setCheering(false), 4800) : undefined;
      return () => clearTimeout(done);
    }, [thread.writtenToday, still]),
  );
  const [openSeal, setOpenSeal] = useState<Seal | null>(null);
  const written = useMemo(() => new Set(entries.map((e) => e.date)), [entries]);
  const chaptersWritten = useMemo(() => new Set(entries.map((e) => kural(e.kural).c)), [entries]);
  const start = s.startedOn ? parseDay(s.startedOn) : null;
  // The year too, once it isn't this one.
  const since = start ? `${start.getDate()} ${monthName(start.getMonth(), tamil)}${start.getFullYear() === Number(t.slice(0, 4)) ? '' : ` ${start.getFullYear()}`}` : null;
  return (
    <ScrollView ref={scroll} {...clampProps} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 28 }}>
      {/* A short slice of the scene of the hour, edge to edge: the title on the sky, Valluvar walking on with you on the
          hills. On a day you've written he celebrates first, once each time the page is opened. */}
      <View onLayout={(e) => setHeadH(Math.ceil(e.nativeEvent.layout.height))} style={{ minHeight: insets.top + 196 }}>
        {headH ? <Scene period={period} short width={width} height={headH} style={{ position: 'absolute', left: 0, top: 0 }} /> : null}
        <View style={{ position: 'absolute', right: 8, bottom: 2 }}>
          {/* Each drawing is a pose of its own, so one fades into the next. */}
          <Animated.View key={cheering ? 'cheer' : 'walk'} entering={still ? undefined : FadeIn.duration(260)} exiting={still ? undefined : FadeOut.duration(260)}>
            <Valluvar state={cheering ? 'celebrating' : 'walking'} size={140} headroom={0.12} once={cheering} />
          </Animated.View>
        </View>
        <View style={{ paddingTop: insets.top + 12, paddingLeft: 20, paddingBottom: wide ? 150 : 96, maxWidth: wide ? width - 20 : Math.max(220, width - 150) }}>
          <T v="display">{L.journey}</T>
          {since ? (
            // Narrow enough to end before the palms, the date kept in one piece.
            <T v="label" color={c.ink} style={wide ? null : { maxWidth: Math.max(168, width * (tamil ? 0.48 : 0.43)) }}>
              {L.since(since.replace(/ /g, '\u00A0'))}
            </T>
          ) : null}
        </View>
      </View>
      <View style={{ paddingHorizontal: 16 }}>
      <Rise i={0} style={{ marginTop: 8, borderRadius: R.lg, backgroundColor: c.surface, padding: 20, ...raised(c) }}>
        <View>
          {/* The thread's days, each figure on its own tile, and the words beside them: read as one line. */}
          <View accessible accessibilityLabel={L.threadDays(thread.days)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {String(thread.days)
                .split('')
                .map((d, i) => (
                  <View key={i} style={{ minWidth: 46 * Math.min(1.6, type.display.fontSize / 34), paddingHorizontal: 6, borderRadius: R.sm, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', ...raised(c) }}>
                    <T v="display" style={{ fontSize: type.display.fontSize * 1.1, lineHeight: type.display.lineHeight * 1.25 }}>
                      {d}
                    </T>
                  </View>
                ))}
            </View>
            <T v="bodyM" color={c.ink2} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 160 }}>
              {L.threadUnit(thread.days)}
            </T>
          </View>
          <T v="labelM" color={c.ink3}>
            {L.longest(thread.longest)}
          </T>
          <View style={{ flexDirection: 'row', gap: 4, marginTop: 10 }} accessible accessibilityLabel={L.week(thread.lastSeven)}>
            {/* A day not written is an open ring, so the week reads at night too, where a filled grey dot sank into the card.
                Each day's letter sits under its dot (the same letters as the Journal calendar); today's is darker. */}
            {[6, 5, 4, 3, 2, 1, 0].map((i) => {
              const d = addDays(t, -i);
              const on = written.has(d);
              return (
                <View key={i} style={{ width: 18, alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: on ? c.heart : 'transparent', borderWidth: on ? 0 : 1.5, borderColor: alpha(c.ink3, 0.6) }} />
                  <T v="small" allowFontScaling={false} color={i === 0 ? c.ink : c.ink3} style={{ fontSize: 10, lineHeight: 13 }}>
                    {(tamil ? DAY_TA : DAY_EN)[parseDay(d).getDay()]}
                  </T>
                </View>
              );
            })}
          </View>
          <T v="small" color={c.ink3} style={{ marginTop: 8 }}>
            {L.restNote}
          </T>
        </View>
      </Rise>
      <Rise i={1}>
        <ActionCard
          icon="chart"
          title={tr('See your insights', 'உங்கள் புள்ளிவிவரங்கள்')}
          sub={tr('Your words, feelings, writing times and chapters', 'உங்கள் சொற்கள், உணர்வுகள், எழுதும் நேரங்கள், அதிகாரங்கள்')}
          onPress={() => router.push('/journey/insights')}
          style={{ marginTop: 14 }}
        />
      </Rise>
      <Rise i={2}>
      <SectionLabel>{`${L.chapters} · ${chaptersWritten.size} ${L.of133}`}</SectionLabel>
      <View style={{ borderRadius: 20, backgroundColor: c.surface, padding: 16, ...raised(c) }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
          {/* Each dot opens its chapter. */}
          {CHAPTERS.map((ch) => {
            const col = partColor(ch.part, c);
            return (
              <Pressable
                key={ch.n}
                onPress={() => router.push({ pathname: '/chapter/[n]', params: { n: String(ch.n) } })}
                hitSlop={2.5}
                accessibilityRole="button"
                accessibilityLabel={tr(`Chapter ${ch.n}, ${ch.en}`, `அதிகாரம் ${ch.n}, ${ch.ta}`)}
                style={({ pressed }) => ({ width: 14, height: 14, borderRadius: 7, backgroundColor: chaptersWritten.has(ch.n) ? col : alpha(col, pressed ? 0.4 : 0.14), transform: [{ scale: pressed ? 1.3 : 1 }] })}
              />
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: 14, marginTop: 10, flexWrap: 'wrap' }}>
          {(['aram', 'porul', 'inbam'] as Part[]).map((p) => (
            <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: partColor(p, c) }} />
              <T v="labelM" color={c.ink2}>
                {tamil ? PARTS[p].ta : PARTS[p].en}
              </T>
            </View>
          ))}
        </View>
      </View>
      </Rise>
      <SectionLabel>{L.seals}</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly', rowGap: 14 }}>
        {SEALS.map((seal, i) => {
          const has = !!s.seals[seal.id];
          const [done, of] = sealProgress(seal.id, entries, thread);
          return (
            // The seals pop into place one after another; a tap says what each is for.
            <Animated.View key={seal.id} entering={still ? undefined : ZoomIn.delay(200 + i * 60).springify().damping(14)} style={{ width: 104 }}>
              <Pressable onPress={() => setOpenSeal(seal)} accessibilityRole="button" style={{ alignItems: 'center', gap: 2 }}>
                <SealMedal seal={seal} earned={has} size={76} />
                <T v="label" style={{ textAlign: 'center', marginTop: 4 }}>
                  {tamil ? seal.ta : seal.en}
                </T>
                <T v="labelM" color={c.ink3} style={{ textAlign: 'center' }}>
                  {has ? L.sealEarned : `${tamil ? seal.ct : seal.ce} · ${done}/${of}`}
                </T>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
      </View>
      <SealDialog seal={openSeal} onClose={() => setOpenSeal(null)} />
    </ScrollView>
  );
}

/** One seal up close: what it is for, and the day it was earned or how far along it is. */
function SealDialog({ seal, onClose }: { seal: Seal | null; onClose: () => void }) {
  const { c, L, tamil, tr, day } = useUI();
  const s = useSettings();
  const { entries } = useJournal();
  const earnedOn = seal ? s.seals[seal.id] : undefined;
  const [done, of] = seal ? sealProgress(seal.id, entries, currentThread(day)) : [0, 1];
  return (
    <Dialog visible={!!seal} onClose={onClose} actions={[{ label: L.close, onPress: onClose }]}>
      {seal ? (
        <View style={{ alignItems: 'center', gap: 8 }}>
          <SealMedal seal={seal} earned={!!earnedOn} size={112} />
          <T v="headline" style={{ alignSelf: 'stretch', textAlign: 'center' }}>
            {tamil ? seal.ta : seal.en}
          </T>
          {tamil ? null : (
            <T v="label" color={c.ink3} style={{ textAlign: 'center' }}>
              {seal.ta}
            </T>
          )}
          <T v="bodyM" color={c.ink2} style={{ textAlign: 'center' }}>
            {tamil ? seal.ct : seal.ce}
          </T>
          {earnedOn ? (
            <T v="label" color={c.primary} style={{ textAlign: 'center' }}>
              {tr(`Earned on ${longDate(earnedOn, false, true)}`, `${longDate(earnedOn, true, true)} அன்று பெற்றது`)}
            </T>
          ) : (
            <View style={{ alignSelf: 'stretch', gap: 6 }}>
              <T v="label" color={c.ink2} style={{ textAlign: 'center' }}>
                {tr(`${done} of ${of} so far`, `இதுவரை ${of}-இல் ${done}`)}
              </T>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: c.surface3, overflow: 'hidden' }}>
                <View style={{ width: `${Math.round((done / of) * 100)}%`, height: 8, borderRadius: 4, backgroundColor: c.primary }} />
              </View>
            </View>
          )}
        </View>
      ) : null}
    </Dialog>
  );
}
