import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useJournal } from '@/lib/journal';
import { useTabTop } from '@/lib/tabTop';
import { CHAPTERS, KURALS, PARTS, chapter, searchKurals } from '@/lib/pack';
import type { Chapter, Kural, Part } from '@/lib/pack';
import { useSettings } from '@/lib/settings';
import { ArchValluvar, FitTitle, HScroll, SearchBox, ToTop, partColor, useFirstRows } from '@/ui/common';
import { KuralRow } from '@/ui/kuralRow';
import { BackButton, Chip, Icon, Silk, T } from '@/ui/parts';
import { alpha, tamilSerif } from '@/ui/theme';
import { useUI } from '@/ui/ui';

type Filter = 'all' | Part | 'saved' | 'written' | 'unread';

type Item = { kind: 'part'; p: Part } | { kind: 'chapter'; ch: Chapter } | { kind: 'kural'; k: Kural } | { kind: 'count'; n: number };

export default function LibraryScreen() {
  const { c, tr, type, tamil } = useUI();
  const s = useSettings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { entries } = useJournal();
  // Opened from Today or Settings: a back button returns there, and Settings can ask for the saved couplets.
  const { from, show } = useLocalSearchParams<{ from?: string; show?: string }>();
  const [query, setQuery] = useState('');
  const list = useRef<FlatList<Item>>(null);
  const [far, setFar] = useState(false);
  useTabTop('kural', () => list.current?.scrollToOffset({ offset: 0, animated: true }));
  const [filter, setFilter] = useState<Filter>('all');
  const [shown, setShown] = useState<string | undefined>(undefined);
  if (show && show !== shown) {
    setShown(show);
    if (show === 'saved') setFilter('saved');
  }
  const goBack = () => {
    const to = from === 'settings' ? '/settings' : '/';
    router.setParams({ from: undefined, show: undefined });
    setShown(undefined);
    router.navigate(to);
  };
  const written = useMemo(() => new Set(entries.map((e) => e.kural)), [entries]);
  // Typing stays quick: the box keeps its own words, and the list follows a moment behind them.
  const q = useDeferredValue(query.trim());
  const kuralMode = q !== '' || filter === 'saved' || filter === 'written' || filter === 'unread';
  const read = useMemo(() => new Set(s.read), [s.read]);
  const saved = useMemo(() => new Set(s.saved), [s.saved]);
  // Only the Saved list changes with the stars; the others just redraw the one star.
  const savedList = filter === 'saved' ? saved : null;

  const items: Item[] = useMemo(() => {
    if (kuralMode) {
      const list = searchKurals(q).filter((k) =>
        savedList
          ? savedList.has(k.n)
          : filter === 'written'
            ? written.has(k.n)
            : filter === 'unread'
              ? !read.has(k.n)
              : filter === 'all' || chapter(k.c).part === filter,
      );
      return [{ kind: 'count', n: list.length }, ...list.map((k) => ({ kind: 'kural' as const, k }))];
    }
    const parts: Part[] = filter === 'aram' || filter === 'porul' || filter === 'inbam' ? [filter] : ['aram', 'porul', 'inbam'];
    return parts.flatMap((p) => [{ kind: 'part' as const, p }, ...CHAPTERS.filter((ch) => ch.part === p).map((ch) => ({ kind: 'chapter' as const, ch }))]);
  }, [kuralMode, q, filter, savedList, written, read]);

  const rows = useFirstRows(items, `${filter} ${q}`);

  const filters: [Filter, string][] = [
    ['all', tr('All', 'அனைத்தும்')],
    ['aram', tr('Virtue · அறம்', 'அறம்')],
    ['porul', tr('Wealth · பொருள்', 'பொருள்')],
    ['inbam', tr('Love · இன்பம்', 'இன்பம்')],
    ['saved', tr(`Saved (${s.saved.length})`, `சேமித்தவை (${s.saved.length})`)],
    ['written', tr('Written about', 'எழுதியவை')],
    ['unread', tr('Not read yet', 'இன்னும் படிக்காதவை')],
  ];
  // Continue reading: the couplet after the bookmark, which moves only when you read on in order. Hidden until then.
  const next = s.bookmark > 0 && s.bookmark < 1330 ? s.bookmark + 1 : 0;
  const nextCh = next ? chapter(KURALS[next - 1].c) : null;

  const header = (
    <View>
      <View style={{ paddingHorizontal: 20, paddingTop: insets.top + 12 }}>
        {from ? (
          <View style={{ marginLeft: -6, marginBottom: 8 }}>
            <BackButton onPress={goBack} label={from === 'settings' ? tr('Back to Settings', 'அமைப்புகளுக்குத் திரும்பு') : tr('Back to Today', 'இன்று திரைக்குத் திரும்பு')} />
          </View>
        ) : null}
        <T v="display">{tr('Thirukkural', 'திருக்குறள்')}</T>
        <T v="label" color={c.ink3}>
          {tr('1,330 couplets · 133 chapters', '1,330 குறள்கள் · 133 அதிகாரங்கள்')}
        </T>
      </View>
      <SearchBox label={tr('A number, a word in Tamil or English', 'எண் அல்லது ஒரு சொல்')} onSearch={setQuery} />
      <HScroll style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        {filters.map(([f, label]) => (
          <Chip key={f} label={label} on={filter === f} onPress={() => setFilter(f)} />
        ))}
      </HScroll>
      {next && nextCh && !kuralMode && filter === 'all' ? (
        <Pressable
          onPress={() => router.push({ pathname: '/kural/[n]', params: { n: String(next), on: '1' } })}
          accessibilityRole="button"
          android_ripple={{ color: c.surface3 }}
          style={{
            marginHorizontal: 16,
            marginTop: 12,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: c.line,
            backgroundColor: c.surface,
            padding: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            overflow: 'hidden',
          }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="book" color={c.onSoft} size={22} />
          </View>
          <View style={{ flex: 1 }}>
            <T v="labelM" color={c.primary}>
              {tr('Continue reading', 'தொடர்ந்து படிக்க')}
            </T>
            <Text style={[tamilSerif(type.title.fontSize), { color: c.ink }]} numberOfLines={1}>
              {nextCh.ta}
            </Text>
            <T v="labelM" color={c.ink3} numberOfLines={1}>
              {tr(`Kural ${next} · Chapter ${nextCh.n}`, `குறள் ${next} · அதிகாரம் ${nextCh.n}`)}
            </T>
          </View>
          <Icon name="chevron" color={c.ink3} size={20} />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
    <FlatList
      ref={list}
      data={rows}
      extraData={saved}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      // Room under the last chapter, clear of the tab bar's pattern.
      contentContainerStyle={{ paddingBottom: 72 }}
      onScroll={(e) => setFar(e.nativeEvent.contentOffset.y > 1400)}
      scrollEventThrottle={100}
      initialNumToRender={14}
      windowSize={9}
      keyExtractor={(it) => (it.kind === 'part' ? `p${it.p}` : it.kind === 'chapter' ? `c${it.ch.n}` : it.kind === 'kural' ? `k${it.k.n}` : 'count')}
      renderItem={({ item }) => {
        if (item.kind === 'count' && item.n === 0) return <Nothing filter={filter} searching={q !== ''} />;
        if (item.kind === 'count')
          return (
            <T v="label" color={c.ink3} style={{ marginLeft: 20, marginVertical: 4 }}>
              {tr(`${item.n} ${item.n === 1 ? 'couplet' : 'couplets'}`, `${item.n} குறள்கள்`)}
            </T>
          );
        if (item.kind === 'kural') return <KuralRow k={item.k} saved={saved.has(item.k.n)} />;
        if (item.kind === 'part') {
          // Each of the three books opens with its silk (DESIGN.md) and how much of it has been read, so the long list
          // has landmarks.
          const range = item.p === 'aram' ? '1–38' : item.p === 'porul' ? '39–108' : '109–133';
          const [first, last] = item.p === 'aram' ? [1, 380] : item.p === 'porul' ? [381, 1080] : [1081, 1330];
          const total = last - first + 1;
          let done = 0;
          for (let i = first; i <= last; i++) if (read.has(i)) done++;
          return (
            <Silk part={item.p} style={{ marginHorizontal: 16, marginTop: 20, marginBottom: 8, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 18 }}>
              <FitTitle text={PARTS[item.p].ta} size={type.title.fontSize + 8} look={(size) => [tamilSerif(size), { color: c.onSilk }]} />
              <T v="label" color={c.silkLabel}>
                {tamil ? `அதிகாரங்கள் ${range}` : `${PARTS[item.p].en} · chapters ${range}`}
              </T>
              <View
                accessible
                accessibilityLabel={tr(`${done} of ${total} couplets read`, `${total} குறள்களில் ${done} படித்தவை`)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
                <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: alpha(c.onSilk, 0.18), overflow: 'hidden' }}>
                  <View style={{ width: `${(done / total) * 100}%`, minWidth: done > 0 ? 6 : 0, height: 6, borderRadius: 3, backgroundColor: c[item.p] }} />
                </View>
                <T v="labelM" color={c.silkLabel}>
                  {tr(`${done} of ${total} read`, `படித்தவை ${done} / ${total}`)}
                </T>
              </View>
            </Silk>
          );
        }
        const ch = item.ch;
        const col = partColor(ch.part, c);
        let readCount = 0;
        for (let i = (ch.n - 1) * 10 + 1; i <= ch.n * 10; i++) if (read.has(i)) readCount++;
        return (
          <Pressable
            onPress={() => router.push({ pathname: '/chapter/[n]', params: { n: String(ch.n) } })}
            android_ripple={{ color: c.surface3 }}
            style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: alpha(col, 0.12), alignItems: 'center', justifyContent: 'center' }}>
              <T v="label" color={col}>
                {ch.n}
              </T>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[tamilSerif(type.title.fontSize + 1), { color: c.ink }]}>{ch.ta}</Text>
              <T v="labelM" color={c.ink3} numberOfLines={2}>
                {ch.en}
              </T>
            </View>
            {readCount > 0 ? (
              <T v="labelM" color={c.ink3}>
                {readCount}/10
              </T>
            ) : null}
          </Pressable>
        );
      }}
    />
    <ToTop visible={far} onPress={() => list.current?.scrollToOffset({ offset: 0, animated: true })} />
    </View>
  );
}

/** No couplet to list: what this list is for, or what else to try. */
function Nothing({ filter, searching }: { filter: Filter; searching: boolean }) {
  const { c, tr, L } = useUI();
  const [title, sub] = searching
    ? [L.noResults, tr('Try another word, in Tamil or English, or a number from 1 to 1330.', 'தமிழிலோ ஆங்கிலத்திலோ வேறொரு சொல்லை, அல்லது 1 முதல் 1330 வரை ஓர் எண்ணை முயலுங்கள்.')]
    : filter === 'saved'
      ? [tr('No saved couplets yet', 'சேமித்த குறள்கள் இன்னும் இல்லை'), tr('Tap the star on a couplet to keep it here.', 'ஒரு குறளின் நட்சத்திரத்தைத் தொட்டால் அது இங்கே இருக்கும்.')]
      : filter === 'written'
        ? [tr('Nothing written about yet', 'இன்னும் எந்தக் குறளைப் பற்றியும் எழுதவில்லை'), tr('The couplets you write about gather here.', 'நீங்கள் எழுதும் குறள்கள் இங்கே சேரும்.')]
        : [tr('You have read them all', 'அனைத்தையும் படித்துவிட்டீர்கள்'), tr('All 1,330 couplets. Valluvar bows to you.', '1,330 குறள்களும். வள்ளுவர் உங்களை வணங்குகிறார்.')];
  return (
    // While searching the keyboard is up, so the words come first, above it.
    <View style={{ alignItems: 'center', padding: 24, gap: 4 }}>
      {searching ? null : <ArchValluvar state={filter === 'unread' ? 'greeting' : 'reading'} size={170} />}
      <T v="headline" style={{ alignSelf: 'stretch', textAlign: 'center', marginTop: 8 }}>
        {title}
      </T>
      <T v="bodyM" color={c.ink2} style={{ textAlign: 'center', maxWidth: 300 }}>
        {sub}
      </T>
      {searching ? <ArchValluvar state="listening" size={170} /> : null}
    </View>
  );
}
