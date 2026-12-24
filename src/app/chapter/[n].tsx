import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { FlatList, View } from 'react-native';

import { chapter, chapterKurals } from '@/lib/pack';
import type { Kural } from '@/lib/pack';
import { useSettings } from '@/lib/settings';
import { ChapterSilk } from '@/ui/common';
import { KuralRow } from '@/ui/kuralRow';
import { Page, TextLink } from '@/ui/parts';
import { useUI } from '@/ui/ui';

export default function ChapterScreen() {
  const { n: raw } = useLocalSearchParams<{ n: string }>();
  const n = Math.min(133, Math.max(1, Number(raw) || 1));
  const { tr } = useUI();
  const router = useRouter();
  const ch = chapter(n);
  const { saved } = useSettings();
  // Another chapter opens at its beginning, not where the last one was left.
  const list = useRef<FlatList<Kural>>(null);
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [n]);
  return (
    <Page title={tr(`Chapter ${n}`, `அதிகாரம் ${n}`)} scroll={false}>
      <FlatList
        ref={list}
        style={{ flex: 1 }}
        extraData={saved}
        data={chapterKurals(n)}
        keyExtractor={(k) => String(k.n)}
        ListHeaderComponent={
          <ChapterSilk ch={ch} style={{ marginHorizontal: 16, marginTop: 4, marginBottom: 12 }} />
        }
        renderItem={({ item }) => <KuralRow k={item} saved={saved.includes(item.n)} inChapter />}
        contentContainerStyle={{ paddingBottom: 16 }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 4 }}>
        {n > 1 ? <TextLink label={tr(`‹ Chapter ${n - 1}`, `‹ அதிகாரம் ${n - 1}`)} onPress={() => router.setParams({ n: String(n - 1) })} /> : <View />}
        {n < 133 ? <TextLink label={tr(`Chapter ${n + 1} ›`, `அதிகாரம் ${n + 1} ›`)} onPress={() => router.setParams({ n: String(n + 1) })} /> : null}
      </View>
    </Page>
  );
}
