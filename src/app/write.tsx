import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as IntentLauncher from 'expo-intent-launcher';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { AppState, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { leavePage, savePage } from '@/lib/actions';
import { periodAt, todayKural } from '@/lib/daily';
import { dayOf, longDate, parseDay, shortDate, today } from '@/lib/dates';
import type { Day } from '@/lib/dates';
import { allEntries, allTags, deleteEntry, entryById, saveEntry, useJournal } from '@/lib/journal';
import { awayFor } from '@/lib/lock';
import { planReminders } from '@/lib/notify';
import { addMediaFile, addPhoto } from '@/lib/photos';
import { placeAndWeather } from '@/lib/places';
import { uuid } from '@/lib/random';
import { useSettings } from '@/lib/settings';
import type { Entry, Place, Weather } from '@/lib/types';
import { wordCount } from '@/lib/types';
import { Dialog, Field, HScroll, LensChips, MOODS, MoodChip, PhotoThumb, WEATHER_NAMES, Wrap, silkItalic, timeOf, weatherLabel } from '@/ui/common';
import { KeyboardSafe } from '@/ui/keyboard';
import { AudioNote, VideoNote, VoiceRecorder } from '@/ui/media';
import { CoupletText, Pronounce } from '@/ui/leaf';
import { BackButton, Button, Chip, Icon, IconButton, Note, Silk, StarButton, T, TextLink } from '@/ui/parts';
import { F } from '@/ui/theme';
import { toast } from '@/ui/toast';
import { useUI } from '@/ui/ui';
import { Valluvar } from '@/valluvar/Valluvar';
import { chapterOf, kural, questionFor, questionOfPage } from '@/lib/pack';

type Sel = { start: number; end: number };

export default function WriteScreen() {
  // [date]: a day in the past picked in the Journal's calendar. With nothing at all (the widget's and the reminder's
  // Write), the page is today's on today's couplet: the one already begun, if there is one.
  const params = useLocalSearchParams<{ kural?: string; id?: string; date?: string }>();
  const { c, L, tamil, tr, scale, still } = useUI();
  const s = useSettings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { entries } = useJournal();
  const [existing] = useState(() => {
    if (params.id) return entryById(params.id);
    if (params.kural || params.date) return undefined;
    const n = todayKural();
    return allEntries().find((e) => e.date === today() && e.kural === n);
  });
  const [base] = useState<Entry>(() => {
    if (existing) return existing;
    const now = Date.now();
    const on = params.date && params.date < today() ? params.date : today();
    // A past day's page is set at this time of that day, on the couplet that day had.
    const at = parseDay(on);
    const clock = new Date(now);
    at.setHours(clock.getHours(), clock.getMinutes(), 0, 0);
    const asked = Number(params.kural);
    return {
      id: uuid(),
      date: on,
      created: on === today() ? now : at.getTime(),
      updated: now,
      kural: asked >= 1 && asked <= 1330 ? asked : (s.dayLog[on] ?? todayKural()),
      lens: s.lastLens,
      period: periodAt(),
      mood: null,
      text: '',
      tags: [],
      starred: false,
      place: null,
      weather: null,
      photos: [],
      audio: [],
      videos: [],
    };
  });
  const k = kural(base.kural);
  const ch = chapterOf(k);

  const [text, setText] = useState(base.text);
  const [sel, setSel] = useState<Sel>({ start: base.text.length, end: base.text.length });
  const [forceSel, setForceSel] = useState<Sel | undefined>();
  const [mood, setMood] = useState(base.mood);
  const [lens, setLens] = useState(base.lens);
  const [date, setDate] = useState<Day>(base.date);
  const [created, setCreated] = useState(base.created);
  const [starred, setStarred] = useState(base.starred);
  const [place, setPlace] = useState<Place | null>(base.place);
  const [weather, setWeather] = useState<Weather | null>(base.weather);
  const [tags, setTags] = useState<string[]>(base.tags);
  const [photos, setPhotos] = useState<string[]>(base.photos);
  const [audio, setAudio] = useState<string[]>(base.audio);
  const [videos, setVideos] = useState<string[]>(base.videos);
  // What was just added sits under the buttons, often below the fold: the page moves to it, so it is seen to be there.
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const mediaY = useRef(0);
  const showAdded = () => void setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, mediaY.current - 220), animated: !still }), 350);
  const [recording, setRecording] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [typing, setTyping] = useState(false);
  const [draftShown, setDraftShown] = useState(false);
  const [dialog, setDialog] = useState<null | 'kb' | 'weather' | 'place' | 'tags'>(null);
  const [fetching, setFetching] = useState(false);
  const [placeInput, setPlaceInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  // A photo, voice note or video waiting for "Remove it?": the page saves at once and the file goes for good.
  const [removing, setRemoving] = useState<null | { kind: 'photo' | 'audio' | 'video'; id: string }>(null);
  const savedOnce = useRef(!!existing);
  const done = useRef(false);

  // An existing page keeps the question it was written to, until another lens is chosen.
  const asked = existing && lens === existing.lens ? questionOfPage(existing) : questionFor(k, lens);
  const current = (): Entry => ({
    ...base,
    text: text.trim(),
    mood,
    lens,
    q: asked,
    date,
    created,
    updated: Date.now(),
    period: periodAt(new Date(created)),
    starred,
    place,
    weather,
    tags,
    photos,
    audio,
    videos,
  });
  const latest = useRef(current);
  latest.current = current;

  // Changes not yet saved, and whether anything was changed at all this time.
  const dirty = useRef(false);
  const touched = useRef(false);
  const notSaved = () => toast(tr('This couldn’t be saved. Check that your phone has free space, and try again.', 'இதைச் சேமிக்க இயலவில்லை. அலைபேசியில் இடம் உள்ளதா எனப் பார்த்து மீண்டும் முயலுங்கள்.'));
  const autosave = () => {
    const e = latest.current();
    if (done.current || !(e.text || e.photos.length || e.audio.length || e.videos.length)) return;
    dirty.current = false;
    saveEntry(e)
      .then(() => {
        savedOnce.current = true;
        setDraftShown(true);
      })
      .catch(() => {
        dirty.current = true;
        notSaved();
      });
  };

  // Typing settles for a moment, then the draft saves itself.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    dirty.current = touched.current = true;
    setTyping(true);
    setDraftShown(false);
    const t = setTimeout(() => {
      setTyping(false);
      autosave();
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  // Details changed: save straight away.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    dirty.current = touched.current = true;
    autosave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood, date, created, starred, place, weather, tags, photos, audio, videos, lens]);

  // Leaving the app for another: the last words typed are saved at once, as Android may close it at any time.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active' && dirty.current) autosave();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A new page fills in its place and weather on its own, if the person turned that on. (Not one for a past day: the
  // weather now isn't that day's.)
  useEffect(() => {
    if (!existing && base.date === today() && s.autoDetails) fetchDetails(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Leaving an emptied new page removes its draft (which leaves no tombstone unless a sync had already sent it out).
  // Leaving with words on the page keeps them, the last ones typed included, and says so with a way to take it back.
  useEffect(
    () => () => {
      if (done.current) return;
      const e = latest.current();
      const empty = !e.text && !e.photos.length && !e.audio.length && !e.videos.length;
      if (!empty && touched.current) return void leavePage(e, existing).catch(notSaved);
      (empty && savedOnce.current && !existing ? deleteEntry(base.id) : Promise.resolve(undefined)).then(() => planReminders()).catch(() => {});
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  /** [quiet]: filled in unasked, so it never replaces what the person has chosen meanwhile, nor complains. */
  async function fetchDetails(quiet = false) {
    setFetching(true);
    try {
      const r = await awayFor(() => placeAndWeather());
      if (r.place) setPlace((p) => (quiet && p ? p : r.place));
      if (r.weather) setWeather((w) => (quiet && w ? w : r.weather));
      if (!quiet && !r.place && !r.weather) toast(tr('Location is off or not allowed.', 'இருப்பிடம் முடக்கப்பட்டுள்ளது அல்லது அனுமதிக்கப்படவில்லை.'));
    } catch {
      if (!quiet) toast(tr('The place couldn’t be found just now.', 'இடத்தை இப்போது கண்டறிய இயலவில்லை.'));
    } finally {
      setFetching(false);
    }
  }

  async function addFrom(r: ImagePicker.ImagePickerResult) {
    if (r.canceled) return;
    const ids: string[] = [];
    for (const a of r.assets) {
      try {
        ids.push(await addPhoto(a.uri, a.width, a.height));
      } catch {}
    }
    if (ids.length) {
      setPhotos((p) => [...p, ...ids]);
      showAdded();
    }
    const missed = r.assets.length - ids.length;
    if (missed) toast(tr(missed === 1 ? 'One photo couldn’t be added.' : `${missed} photos couldn’t be added.`, missed === 1 ? 'ஒரு படத்தைச் சேர்க்க இயலவில்லை.' : `${missed} படங்களைச் சேர்க்க இயலவில்லை.`));
  }

  const pickPhotos = () =>
    awayFor(() => ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 6, quality: 1 })).then(addFrom);
  const camera = async () => {
    const p = await awayFor(() => ImagePicker.requestCameraPermissionsAsync());
    if (!p.granted) return toast(tr('Kural Heart isn’t allowed to use the camera. You can allow it in your phone’s settings.', 'கேமராவைப் பயன்படுத்த Kural Heart-க்கு அனுமதி இல்லை. அலைபேசி அமைப்புகளில் அனுமதிக்கலாம்.'));
    awayFor(() => ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 })).then(addFrom);
  };
  // Videos: up to a minute, compressed by the picker, then sealed like photos.
  const pickVideo = async () => {
    if (videoBusy) return;
    const r = await awayFor(() =>
      ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        allowsMultipleSelection: false,
        videoMaxDuration: 60,
        videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
      }),
    );
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    if (a.duration && a.duration > 61000) return toast(tr('Choose a video of a minute or less.', 'ஒரு நிமிடம் அல்லது குறைவான காணொளியைத் தேர்ந்தெடுக்கவும்.'));
    // It is sealed in one piece in the phone's memory, and so is every backup that carries it.
    if (a.fileSize && a.fileSize > 100 * 1024 * 1024) return toast(tr('That video is too large. Choose one under 100 MB.', 'அந்தக் காணொளி மிகப் பெரியது. 100 MB-க்குக் குறைவானதைத் தேர்ந்தெடுக்கவும்.'));
    setVideoBusy(true);
    try {
      const id = await addMediaFile(a.uri);
      setVideos((v) => [...v, id]);
      showAdded();
    } catch {
      toast(tr('That video couldn’t be added.', 'அந்தக் காணொளியைச் சேர்க்க இயலவில்லை.'));
    }
    setVideoBusy(false);
  };

  // --- formatting, stored as light Markdown ---
  const apply = (next: string, selection: Sel) => {
    setText(next);
    setSel(selection);
    setForceSel(selection);
    setTimeout(() => setForceSel(undefined), 50);
  };
  const wrap = (marker: string) => {
    const { start, end } = sel;
    if (start === end) apply(text.slice(0, start) + marker + marker + text.slice(end), { start: start + marker.length, end: start + marker.length });
    else apply(text.slice(0, start) + marker + text.slice(start, end) + marker + text.slice(end), { start: start + marker.length, end: end + marker.length });
  };
  const linePrefix = (prefix: string) => {
    const { start, end } = sel;
    const ls = start === 0 ? 0 : text.lastIndexOf('\n', start - 1) + 1;
    if (text.startsWith(prefix, ls)) {
      const p = Math.max(ls, start - prefix.length);
      apply(text.slice(0, ls) + text.slice(ls + prefix.length), { start: p, end: Math.max(p, end - prefix.length) });
    } else apply(text.slice(0, ls) + prefix + text.slice(ls), { start: start + prefix.length, end: end + prefix.length });
  };

  const pickDate = () =>
    DateTimePickerAndroid.open({
      value: parseDay(date),
      mode: 'date',
      maximumDate: new Date(),
      onChange: (ev, d) => {
        if (ev.type === 'set' && d) {
          const nd = dayOf(d);
          setDate(nd);
          const t = new Date(created);
          const at = parseDay(nd);
          at.setHours(t.getHours(), t.getMinutes(), 0, 0);
          // Never later than now: last night's time moved to today would be tonight's.
          setCreated(Math.min(at.getTime(), Date.now()));
        }
      },
    });
  const pickTime = () =>
    DateTimePickerAndroid.open({
      value: new Date(created),
      mode: 'time',
      is24Hour: false,
      onChange: (ev, d) => {
        if (ev.type === 'set' && d) {
          const at = parseDay(date);
          at.setHours(d.getHours(), d.getMinutes(), 0, 0);
          setCreated(Math.min(at.getTime(), Date.now()));
        }
      },
    });

  const canSave = text.trim() !== '' || photos.length > 0 || audio.length > 0 || videos.length > 0;
  const words = wordCount(text);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const writeSize = 19 * scale * (tamil ? 1.08 : 1);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <KeyboardSafe inset={insets.bottom}>
        <View style={{ height: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
          <BackButton close onPress={close} />
          <T v="headline" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ flex: 1, marginLeft: 4 }}>
            {/* A page for another day says which. */}
            {existing ? L.edit : date !== today() ? tr(`Page for ${shortDate(date, false)}`, `${shortDate(date, true)} பக்கம்`) : tr('New page', 'புதிய பக்கம்')}
          </T>
          <StarButton on={starred} label={starred ? tr('Remove the star', 'நட்சத்திரத்தை நீக்கு') : tr('Star this page', 'இந்தப் பக்கத்தை நட்சத்திரமிடு')} onPress={() => setStarred(!starred)} />
          <IconButton name="keyboard" label={L.kbTitle} color={c.ink2} onPress={() => setDialog('kb')} />
        </View>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 20 }}>
          <View style={{ paddingHorizontal: 20 }}>
            <Pressable
              onPress={() => router.push({ pathname: '/kural/[n]', params: { n: String(k.n) } })}
              style={{ alignSelf: 'flex-start', borderRadius: 10, backgroundColor: c.primarySoft, paddingHorizontal: 12, paddingVertical: 6 }}>
              <T v="label" color={c.onSoft}>
                {tamil ? `குறள் ${k.n} · அதிகாரம் ${ch.n} · ${ch.ta}` : `Kural ${k.n} · Chapter ${ch.n} · ${ch.en}`}
              </T>
            </Pressable>
            <View style={{ marginTop: 10 }}>
              <CoupletText a={k.a} b={k.b} max={23} min={17} color={c.ink2} />
              <Pronounce a={k.a} b={k.b} color={c.ink3} size={15} />
            </View>
          </View>
          <View style={{ paddingHorizontal: 20 }}>
            {/* The question on its couplet's part, in that part's silk, as on Today. */}
            <Silk part={ch.part} style={{ marginTop: 16, paddingTop: 14, paddingBottom: 18 }}>
              <LensChips value={lens} onChange={setLens} silk />
              <T v="question" color={c.onSilk} style={[{ marginTop: 12 }, tamil ? null : silkItalic]}>
                {tamil ? asked.ta : asked.en}
              </T>
            </Silk>
            <View style={{ marginTop: 14, borderRadius: 20, backgroundColor: c.surface, padding: 16, minHeight: 240 }}>
              <TextInput
                value={text}
                onChangeText={setText}
                onSelectionChange={(e) => setSel(e.nativeEvent.selection)}
                selection={forceSel}
                multiline
                autoFocus={!existing}
                placeholder={L.writeHere}
                placeholderTextColor={c.ink3}
                accessibilityLabel={L.writeHere}
                selectionColor={c.primary}
                cursorColor={c.primary}
                textAlignVertical="top"
                autoCapitalize="sentences"
                maxFontSizeMultiplier={1.4}
                style={{ fontFamily: F.sans, fontSize: writeSize, lineHeight: (tamil ? 33 : 30) * scale, color: c.ink, minHeight: 220, padding: 0 }}
              />
            </View>
          </View>
          {/* Everything that goes with the words, right under them: what to add, then when, where and how. */}
          <HScroll style={{ marginTop: 12 }}>
            <Chip label={tr('Photos', 'படங்கள்')} icon="gallery" onPress={pickPhotos} />
            <Chip label={tr('Camera', 'கேமரா')} icon="photo" onPress={camera} />
            <Chip label={videoBusy ? '…' : tr('Video', 'காணொளி')} icon="video" onPress={pickVideo} />
            <Chip label={tr('Voice note', 'குரல் குறிப்பு')} icon="mic" onPress={() => setRecording(true)} />
          </HScroll>
          <HScroll style={{ marginTop: 8 }}>
            <Chip label={longDate(date, tamil)} icon="calendar" onPress={pickDate} />
            <Chip label={timeOf(current())} icon="clock" onPress={pickTime} />
            <Chip
              label={weather ? weatherLabel(weather, tamil) : tr('Weather', 'வானிலை')}
              icon={weather?.kind === 'sun' || weather?.kind === 'wind' ? 'sun' : 'cloud'}
              on={!!weather}
              onPress={() => setDialog('weather')}
            />
            <Chip
              label={place?.name ?? tr('Place', 'இடம்')}
              icon="pin"
              on={!!place}
              onPress={() => {
                setPlaceInput(place?.name ?? '');
                setDialog('place');
              }}
            />
            <Chip
              label={tags.length ? tags.map((t) => `#${t}`).join(' ') : tr('Tags', 'குறிச்சொற்கள்')}
              icon="tag"
              on={tags.length > 0}
              onPress={() => {
                setTagInput('');
                setDialog('tags');
              }}
            />
          </HScroll>
          <View onLayout={(e) => (mediaY.current = e.nativeEvent.layout.y)} />
          {photos.length ? (
            <HScroll style={{ marginTop: 12 }}>
              {photos.map((id) => (
                <View key={id}>
                  <PhotoThumb id={id} size={96} />
                  <Pressable
                    onPress={() => setRemoving({ kind: 'photo', id })}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={tr('Remove photo', 'படத்தை நீக்கு')}
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: 'rgba(30,26,22,0.6)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Icon name="close" size={16} color="#F6F2EA" />
                  </Pressable>
                </View>
              ))}
            </HScroll>
          ) : null}
          {/* Voice notes and videos play right here, so you can check them before keeping the page. */}
          {audio.length || videos.length ? (
            <View style={{ gap: 8, marginHorizontal: 20, marginTop: 10 }}>
              {audio.map((id) => (
                <AudioNote key={id} id={id} onRemove={() => setRemoving({ kind: 'audio', id })} />
              ))}
              {videos.map((id) => (
                <VideoNote key={id} id={id} onRemove={() => setRemoving({ kind: 'video', id })} />
              ))}
            </View>
          ) : null}
          <HScroll style={{ marginTop: 12 }}>
            {MOODS.map((m) => (
              <MoodChip key={m.id} m={m} on={mood === m.id} onPress={() => setMood(mood === m.id ? null : m.id)} />
            ))}
          </HScroll>
          {mood === 'heavy' ? (
            <Pressable onPress={() => router.push('/feeling')} style={{ marginHorizontal: 20, marginTop: 10 }}>
              <Note icon="heart" iconColor={c.heart}>
                {L.heavyLink}
              </Note>
            </Pressable>
          ) : null}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface2, paddingHorizontal: 8 }}>
          <IconButton name="bold" label={tr('Bold', 'தடித்த எழுத்து')} color={c.ink2} onPress={() => wrap('**')} />
          <IconButton name="italic" label={tr('Italic', 'சாய்வு எழுத்து')} color={c.ink2} onPress={() => wrap('_')} />
          <IconButton name="heading" label={tr('Heading', 'தலைப்பு')} color={c.ink2} onPress={() => linePrefix('# ')} />
          <IconButton name="bullets" label={tr('List', 'பட்டியல்')} color={c.ink2} onPress={() => linePrefix('- ')} />
          <IconButton name="check" label={tr('Checklist', 'சரிபார்ப்புப் பட்டியல்')} color={c.ink2} onPress={() => linePrefix('- [ ] ')} />
          <IconButton name="quote" label={tr('Quote', 'மேற்கோள்')} color={c.ink2} onPress={() => linePrefix('> ')} />
          <View style={{ flex: 1 }} />
          <Valluvar state="writing" size={64} typing={typing} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 6 }}>
          <T v="labelM" color={c.ink3} style={{ flex: 1 }}>
            {L.wordsN(words)}
          </T>
          {draftShown ? (
            <T v="labelM" color={c.aram}>
              {L.draftSaved}
            </T>
          ) : null}
        </View>
        <View style={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 12 }}>
          <Button
            label={L.save}
            enabled={canSave}
            onPress={() => {
              if (done.current) return; // a second tap while the first is saving
              done.current = true;
              savePage(current(), close).catch(() => {
                done.current = false;
                notSaved();
              });
            }}
          />
        </View>
      </KeyboardSafe>

      <VoiceRecorder visible={recording} onClose={() => setRecording(false)} onSaved={(id) => {
        setAudio((a) => [...a, id]);
        showAdded();
      }} />

      <Dialog
        visible={!!removing}
        title={
          removing?.kind === 'audio'
            ? tr('Remove this voice note?', 'இந்தக் குரல் குறிப்பை நீக்கவா?')
            : removing?.kind === 'video'
              ? tr('Remove this video?', 'இந்தக் காணொளியை நீக்கவா?')
              : tr('Remove this photo?', 'இந்தப் படத்தை நீக்கவா?')
        }
        onClose={() => setRemoving(null)}
        actions={[
          { label: L.cancel, onPress: () => setRemoving(null) },
          {
            label: tr('Remove', 'நீக்கு'),
            color: c.heartInk,
            onPress: () => {
              if (removing) {
                const { kind, id } = removing;
                const drop = (list: string[]) => list.filter((x) => x !== id);
                if (kind === 'photo') setPhotos(drop);
                else if (kind === 'audio') setAudio(drop);
                else setVideos(drop);
              }
              setRemoving(null);
            },
          },
        ]}>
        <T v="bodyM" color={c.ink2}>
          {removing?.kind === 'audio'
            ? tr('It leaves this page, and the recording is deleted. This can’t be undone.', 'இது இந்தப் பக்கத்திலிருந்து நீங்கும்; பதிவும் அழிக்கப்படும். இதைத் திரும்பப் பெற முடியாது.')
            : removing?.kind === 'video'
              ? tr('It leaves this page and can’t be brought back here. The video stays in your gallery.', 'இது இந்தப் பக்கத்திலிருந்து நீங்கும்; இங்கே திரும்பப் பெற முடியாது. காணொளி உங்கள் கேலரியில் அப்படியே இருக்கும்.')
              : tr('It leaves this page and can’t be brought back here. A photo picked from your gallery stays there.', 'இது இந்தப் பக்கத்திலிருந்து நீங்கும்; இங்கே திரும்பப் பெற முடியாது. கேலரியிலிருந்து எடுத்த படம் அங்கேயே இருக்கும்.')}
        </T>
      </Dialog>

      <Dialog
        visible={dialog === 'kb'}
        title={L.kbTitle}
        onClose={() => setDialog(null)}
        actions={[
          { label: L.kbLater, onPress: () => setDialog(null) },
          {
            label: L.kbOpen,
            onPress: () => {
              setDialog(null);
              IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.INPUT_METHOD_SETTINGS).catch(() => {});
            },
          },
        ]}>
        <T v="bodyM" color={c.ink2}>{`${L.kbBody}\n\n1. ${L.kb1}\n2. ${L.kb2}\n3. ${L.kb3}`}</T>
      </Dialog>

      <Dialog
        visible={dialog === 'weather'}
        title={tr('Weather', 'வானிலை')}
        onClose={() => setDialog(null)}
        actions={[
          ...(weather
            ? [
                {
                  label: tr('Remove', 'நீக்கு'),
                  onPress: () => {
                    setWeather(null);
                    setDialog(null);
                  },
                },
              ]
            : []),
          { label: L.close, onPress: () => setDialog(null) },
        ]}>
        <Wrap>
          {WEATHER_NAMES.map(([kind, en, ta]) => (
            <Chip key={kind} label={tamil ? ta : en} on={weather?.kind === kind} onPress={() => setWeather({ kind, temp: weather?.temp ?? null })} />
          ))}
        </Wrap>
        <TextLink
          label={fetching ? '…' : tr('Fill in from where I am', 'நான் இருக்கும் இடத்திலிருந்து நிரப்பு')}
          onPress={() => {
            setDialog(null);
            fetchDetails();
          }}
        />
      </Dialog>

      <Dialog
        visible={dialog === 'place'}
        title={tr('Place', 'இடம்')}
        onClose={() => setDialog(null)}
        actions={[
          {
            label: tr('Remove', 'நீக்கு'),
            onPress: () => {
              setPlace(null);
              setDialog(null);
            },
          },
          {
            label: L.save,
            onPress: () => {
              const n = placeInput.trim();
              setPlace(n ? { name: n, lat: place?.lat ?? null, lon: place?.lon ?? null } : null);
              setDialog(null);
            },
          },
        ]}>
        <Field
          value={placeInput}
          onChangeText={setPlaceInput}
          placeholder={tr('Where were you?', 'எங்கே இருந்தீர்கள்?')}
          style={{ backgroundColor: c.surface2 }}
        />
        <TextLink
          label={tr('Use where I am', 'நான் இருக்கும் இடம்')}
          onPress={() => {
            setDialog(null);
            fetchDetails();
          }}
        />
        <T v="labelM" color={c.ink3}>
          {tr('The name is looked up by Android from your rough position.', 'பெயர் உங்கள் தோராயமான இருப்பிடத்திலிருந்து Android-ஆல் கண்டறியப்படும்.')}
        </T>
      </Dialog>

      <Dialog
        visible={dialog === 'tags'}
        title={tr('Tags', 'குறிச்சொற்கள்')}
        onClose={() => setDialog(null)}
        actions={[
          { label: L.cancel, onPress: () => setDialog(null) },
          {
            label: L.save,
            onPress: () => {
              const add = tagInput
                .split(/[,\s]+/)
                .map((t) => t.trim().replace(/^#/, ''))
                .filter(Boolean);
              setTags((t) => [...t, ...add.filter((x) => !t.includes(x))]);
              setDialog(null);
            },
          },
        ]}>
        <Field
          value={tagInput}
          onChangeText={setTagInput}
          placeholder={tr('Add a tag, like family', 'ஒரு குறிச்சொல், எ.கா. குடும்பம்')}
          autoCapitalize="none"
          style={{ backgroundColor: c.surface2 }}
        />
        <Wrap>
          {[...new Set([...tags, ...allTags(entries)])].slice(0, 24).map((t) => (
            <Chip key={t} label={`#${t}`} on={tags.includes(t)} onPress={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))} />
          ))}
        </Wrap>
      </Dialog>
    </View>
  );
}
