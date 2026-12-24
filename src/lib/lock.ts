// The app lock: locked at start and whenever the app goes to the background, unless it left only to pick a file,
// a photo or a Google account (those open other apps on top of this one).

import * as LocalAuthentication from 'expo-local-authentication';
import { useSyncExternalStore } from 'react';
import { AppState, Keyboard } from 'react-native';

import { settings } from './settings';
import { stopReading } from './speak';

let locked = true;
let away = 0;
const listeners = new Set<() => void>();

function set(v: boolean) {
  locked = v;
  listeners.forEach((l) => l());
}

export function useLocked() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => locked && settings().lockOn,
    () => false,
  );
}

/** Wrap anything that opens another app on top (pickers, camera, sign-in), so returning doesn't lock. */
export async function awayFor<T>(work: () => Promise<T>): Promise<T> {
  away++;
  try {
    return await work();
  } finally {
    setTimeout(() => (away = Math.max(0, away - 1)), 800);
  }
}

function lock() {
  // The screen underneath stays as it was, so nothing on it may go on by itself behind the lock.
  Keyboard.dismiss();
  stopReading();
  set(true);
}

// The prompt that is open, if any. The PIN screen can be another app, so leaving while it is open says nothing yet:
// what happens on the way back does (see below).
let prompt = 0;
let made = 0;
let left = false;
/** When Android was last told to clear a prompt. It shows no new one until the old one has gone. */
let cleared = 0;
/** When the last prompt was answered. */
let answered = 0;
const returns = new Set<() => void>();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const clearPrompt = async () => {
  prompt = 0;
  cleared = Date.now();
  await LocalAuthentication.cancelAuthenticate().catch(() => {});
};

AppState.addEventListener('change', (s) => {
  if (s === 'background') {
    if (prompt) left = true;
    else if (away === 0 && settings().lockOn) lock();
    return;
  }
  if (s !== 'active') return;
  if (!prompt) {
    // Coming back from the PIN screen itself is no return: cancelling there would ask again at once.
    if (away === 0 && Date.now() - answered > 800) returns.forEach((r) => r());
    return;
  }
  if (!left) return;
  left = false;
  // Back with a prompt still open. If it was the PIN screen, its answer comes at once. If the app was left with the
  // prompt up, Android has dropped it and never answers: clear it, lock, and ask again.
  const which = prompt;
  setTimeout(async () => {
    if (prompt !== which || AppState.currentState !== 'active') return;
    await clearPrompt();
    if (settings().lockOn && !locked) lock();
    else returns.forEach((r) => r());
  }, 700);
});

export function unlockNow() {
  set(false);
}

export async function canLock(): Promise<boolean> {
  const level = await LocalAuthentication.getEnrolledLevelAsync();
  return level !== LocalAuthentication.SecurityLevel.NONE;
}

// Android can lose a prompt when the app is going to or coming from the background: it never shows it and never answers,
// yet refuses every later one at once ('app_cancel') until it is cleared, and shows no new one until the old one is gone.
async function ask(title: string) {
  if (prompt) await clearPrompt();
  const which = (prompt = ++made);
  left = false;
  const rest = cleared + 600 - Date.now();
  if (rest > 0) await wait(rest);
  const opts = { promptMessage: title, disableDeviceFallback: false };
  try {
    // Another prompt took over during the wait: that one asks.
    if (prompt !== which) return { success: false as const };
    let r = await LocalAuthentication.authenticateAsync(opts);
    if (!r.success && r.error === 'app_cancel' && prompt === which && AppState.currentState === 'active') {
      cleared = Date.now();
      await LocalAuthentication.cancelAuthenticate().catch(() => {});
      await wait(600);
      if (prompt === which) r = await LocalAuthentication.authenticateAsync(opts);
    }
    return r;
  } finally {
    if (prompt === which) {
      prompt = 0;
      answered = Date.now();
      // Answered while the app is away: the PIN screen closing is followed by the app at once, going home isn't.
      if (AppState.currentState !== 'active')
        setTimeout(() => {
          if (AppState.currentState !== 'active' && !prompt && away === 0 && settings().lockOn && !locked) lock();
        }, 700);
    }
  }
}

export async function authenticate(title: string): Promise<boolean> {
  return (await ask(title)).success;
}

/**
 * Runs [work] whenever the app is on screen: now if it already is, and on every return. A prompt asked for while the
 * app is still in the background gets lost, and one cut short by leaving needs asking again when you come back. A
 * return from the prompt itself (the PIN screen is another app) doesn't count, or cancelling would ask again at once.
 */
export function onEachReturn(work: () => void): () => void {
  if (AppState.currentState === 'active') work();
  returns.add(work);
  return () => {
    returns.delete(work);
  };
}
