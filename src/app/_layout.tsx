import * as Notifications from 'expo-notifications';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { planNightly, runNightly } from '@/lib/background';
import { todayKural } from '@/lib/daily';
import { loadJournal, allEntries } from '@/lib/journal';
import { useLocked } from '@/lib/lock';
import { purgeMedia } from '@/lib/photos';
import { planReminders } from '@/lib/notify';
import { startProblemLog } from '@/lib/problemReport';
import { settings, useSettings } from '@/lib/settings';
import { LockCover, LockScreen, Onboarding, afterOnboarding } from '@/ui/gate';
import { SplashOverlay } from '@/ui/splash';
import { ToastHost } from '@/ui/toast';
import { UIProvider, useUI } from '@/ui/ui';
import { UpdatePrompt } from '@/ui/updates';
import { refreshWidget } from '@/widget/widgets';

// Notes errors and crashes for "Report a problem" (About), from the first moment.
startProblemLog();

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <UIProvider>
        <Root />
      </UIProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const { c, day } = useUI();
  const s = useSettings();
  const locked = useLocked();
  const [ready, setReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [nativeGone, setNativeGone] = useState(false);
  const endSplash = useCallback(() => setSplashDone(true), []);

  // The native splash hands straight over to Valluvar's (SplashOverlay), which stays until the journal is open.
  // Its time on screen counts only once Android's own splash (and its exit animation) has gone.
  useEffect(() => {
    // hideAsync resolves when the hide is asked for, not when it is done; wait until frames are drawing again
    // (two animation frames), then for the system splash's exit animation.
    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => setNativeGone(true), 450))));
  }, []);

  // Keep the splash up until the journal is open, so the first screen is the real one.
  useEffect(() => {
    loadJournal()
      .then(({ failed }) => {
        // Media no page uses is tidied away only when every page opened: a page that couldn't be opened still
        // owns its photos, and a journal that didn't open at all would otherwise look as if nothing used any.
        if (failed > 0) return;
        const keep = new Set(allEntries().flatMap((e) => [...e.photos, ...e.audio, ...e.videos]));
        if (settings().avatar) keep.add(settings().avatar);
        try {
          purgeMedia(keep);
        } catch {}
      })
      .catch(() => {})
      .finally(() => {
        setReady(true);
        todayKural();
        refreshWidget();
        planReminders().catch(() => {});
        planNightly().catch(() => {});
        runNightly().catch(() => {});
      });
  }, []);

  // Coming back to the app: the widget and reminders catch up.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      refreshWidget();
      planReminders().catch(() => {});
    });
    return () => sub.remove();
  }, []);

  // A new day while the app sits open, another couplet for today, or a setting they depend on: the widget and the
  // reminders move on with it. A moment's wait gathers quick changes (tapping Another a few times) into one.
  const first = useRef(true);
  const todays = s.dayLog[day];
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (todays == null) return void todayKural(day);
    const t = setTimeout(() => {
      refreshWidget();
      planReminders().catch(() => {});
    }, 700);
    return () => clearTimeout(t);
  }, [day, todays, s.tamil, s.lockOn, s.reminderOn, s.reminderMinutes]);

  // The app proper opens once it is first unlocked, and from then on stays open under the lock.
  const free = ready && s.onboarded && !locked;
  const [opened, setOpened] = useState(false);
  if (free && !opened) setOpened(true);
  if (!s.onboarded && opened) setOpened(false);

  // The reminder's Write button opens today's page, once the app is there to show it (unlocked, set up).
  const response = Notifications.useLastNotificationResponse();
  const answered = useRef('');
  useEffect(() => {
    if (!free || !response || response.actionIdentifier !== 'write') return;
    const which = `${response.notification.request.identifier} ${response.notification.date}`;
    if (answered.current === which) return;
    answered.current = which;
    Notifications.clearLastNotificationResponse();
    requestAnimationFrame(() => router.navigate('/write'));
  }, [free, response]);

  // Onboarding's "Coming from another phone?" opens Backup once the app itself is showing.
  useEffect(() => {
    if (!s.onboarded || locked || !afterOnboarding.restore) return;
    afterOnboarding.restore = false;
    requestAnimationFrame(() => router.push({ pathname: '/backup', params: { restore: '1' } }));
  }, [s.onboarded, locked]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={c.isNight ? 'light' : 'dark'} />
      {/* The system's buttons sit on the app's own ground, with no grey scrim (enforceContrast is off in app.json).
          The style names the buttons' colour, as for StatusBar: 'dark' buttons on Ivory. The library's type docs say
          the opposite, but its native setStyle reads 'dark' as dark content. */}
      <NavigationBar style={c.isNight ? 'light' : 'dark'} />
      {!ready ? null : !s.onboarded ? (
        <Onboarding />
      ) : !opened ? (
        <LockScreen />
      ) : (
        <>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: c.bg },
              animation: s.reduceMotion ? 'fade' : 'ios_from_right',
            }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="write" options={{ animation: s.reduceMotion ? 'fade' : 'slide_from_bottom' }} />
            <Stack.Screen name="award" options={{ animation: 'fade' }} />
          </Stack>
          {/* What's new and the update prompt wait for the splash: a dialog is its own window and would sit on top. */}
          {splashDone && !locked ? <UpdatePrompt /> : null}
          {locked ? <LockCover /> : null}
        </>
      )}
      <ToastHost lift={s.onboarded ? 80 : 0} />
      {!splashDone ? <SplashOverlay ready={ready} shown={nativeGone} onDone={endSplash} /> : null}
    </View>
  );
}
