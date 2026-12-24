// Google Drive sync. The app asks only for Drive's app-data scope: a hidden folder that belongs to Kural Heart,
// invisible in the Drive app and closed to other apps. The one file there is the passphrase-sealed backup.
//
// Sync: download the Drive copy (if any), merge it into this phone, then upload the merged journal. Two phones that
// sync take turns this way and end up with every page; deletions travel as tombstones, an edit of a synced page
// replaces it, and only a page edited on both phones since they last met is kept twice (see journal.ts, decide).
//
// Needs the owner's Google Cloud setup (docs/GOOGLE_DRIVE_SETUP.md): the Drive API, the consent screen, and an
// Android OAuth client for com.inigocode.kuralheart with each signing key's SHA-1.

import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';

import { currentFingerprint, exportSnapshot, importBytes, oneAtATime } from './backup';
import { BackupError } from './crypto';
import { isWhole } from './journal';
import type { MergeMode, MergeResult } from './journal';
import { setSettings, settings } from './settings';
import { forgetUpload, markExported, setUploaded, syncState } from './syncState';

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const NAME = 'kural-heart.khb';

let configured = false;
function configure() {
  if (configured) return;
  GoogleSignin.configure({ scopes: [SCOPE], offlineAccess: false });
  configured = true;
}

export class DriveError extends Error {}
/** Google turned the sign-in's token away. */
class Expired extends DriveError {}

/** Sign in (showing Google's own screen) and grant the app-data scope. Returns the account's email. */
export async function connectDrive(): Promise<string> {
  configure();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const r = await GoogleSignin.signIn();
    if (r.type !== 'success') throw new DriveError('cancelled');
    if (!r.data.scopes.includes(SCOPE)) {
      const added = await GoogleSignin.addScopes({ scopes: [SCOPE] });
      if (!added) throw new DriveError('cancelled');
    }
    setSettings({ driveOn: true, driveEmail: r.data.user.email });
    return r.data.user.email;
  } catch (e) {
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED) throw new DriveError('cancelled');
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new DriveError('Google Play services are needed for Drive.');
      if (e.code === 'DEVELOPER_ERROR' || String(e.code) === '10') throw new DriveError('Drive isn’t set up for this copy of the app yet.');
    }
    throw e;
  }
}

export async function disconnectDrive() {
  configure();
  try {
    await GoogleSignin.revokeAccess();
    await GoogleSignin.signOut();
  } catch {}
  forgetUpload();
  setSettings({ driveOn: false, driveEmail: '' });
}

async function token(): Promise<string> {
  configure();
  const again = () => new DriveError(settings().tamil ? 'Google உள்நுழைவு காலாவதியானது. Drive ஒத்திசைவை அணைத்து மீண்டும் இயக்கவும்.' : 'The Google sign-in has expired. Turn Drive sync off and on again.');
  if (!GoogleSignin.hasPreviousSignIn()) throw again();
  const r = await GoogleSignin.signInSilently();
  if (r.type !== 'success') throw again();
  const t = await GoogleSignin.getTokens();
  return t.accessToken;
}

type Auth = { Authorization: string };

/**
 * Run [work] with a fresh sign-in. Android keeps an access token for a while and may hand back one that Google has
 * since let lapse; that one is thrown away and the work tried once more, rather than telling the person to sign in.
 */
async function signedIn<T>(work: (auth: Auth) => Promise<T>): Promise<T> {
  const t = await token();
  try {
    return await work({ Authorization: `Bearer ${t}` });
  } catch (e) {
    if (!(e instanceof Expired)) throw e;
    await GoogleSignin.clearCachedAccessToken(t).catch(() => {});
    return work({ Authorization: `Bearer ${await token()}` });
  }
}

/** Google's errors, said plainly. */
function explain(status: number, body: string): string {
  const ta = settings().tamil;
  if (status === 403 && /has not been used|is disabled|accessNotConfigured|SERVICE_DISABLED/i.test(body))
    return ta
      ? 'Google Drive இப்போது இந்தச் செயலிக்குக் கிடைக்கவில்லை. பிறகு மீண்டும் முயலுங்கள்.'
      : 'Google Drive isn’t available to this app just now. Try again later.';
  if (status === 401 || /invalid_grant|unauthorized/i.test(body))
    return ta ? 'Google உள்நுழைவு காலாவதியானது. Drive ஒத்திசைவை அணைத்து மீண்டும் இயக்கவும்.' : 'The Google sign-in has expired. Turn Drive sync off and on again.';
  if (status === 403 && /storageQuota|quotaExceeded/i.test(body))
    return ta ? 'உங்கள் Google சேமிப்பகம் நிரம்பியுள்ளது.' : 'Your Google storage is full.';
  if (status >= 500) return ta ? 'Google Drive இப்போது பதிலளிக்கவில்லை. சற்று கழித்து முயலுங்கள்.' : 'Google Drive isn’t answering just now. Try again in a little while.';
  return ta ? 'Google Drive கோரிக்கையை மறுத்தது. பிறகு மீண்டும் முயலுங்கள்.' : 'Google Drive refused the request. Try again later.';
}

async function call(url: string, init: RequestInit & { headers: Record<string, string> }): Promise<Response> {
  const r = await fetch(url, init);
  if (!r.ok) {
    const said = explain(r.status, await r.text().catch(() => ''));
    throw r.status === 401 ? new Expired(said) : new DriveError(said);
  }
  return r;
}

type DriveFile = { id: string; modifiedTime: string };

/** The Kural Heart file in the app folder; the most recently changed one, should there ever be two. */
async function findFile(auth: Auth): Promise<DriveFile | null> {
  const q = encodeURIComponent(`name = '${NAME}'`);
  const order = encodeURIComponent('modifiedTime desc');
  const list = (await (
    await call(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&orderBy=${order}&fields=files(id,modifiedTime)`, { headers: auth })
  ).json()) as {
    files: { id: string; modifiedTime?: string }[];
  };
  const f = list.files[0];
  return f ? { id: f.id, modifiedTime: f.modifiedTime ?? '' } : null;
}

/**
 * Upload with Google's resumable protocol: one request opens a session, a second sends the bytes. Simple and
 * multipart uploads stop at 5 MB, which a journal with photos, voice notes or a video soon passes. Returns the file's
 * new modifiedTime ('' if Google didn't say).
 */
async function upload(auth: Auth, id: string | null, bytes: Uint8Array): Promise<string> {
  const meta = id ? {} : { name: NAME, parents: ['appDataFolder'] };
  const start = await call(
    id
      ? `https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=resumable&fields=id,modifiedTime`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,modifiedTime',
    {
      method: id ? 'PATCH' : 'POST',
      headers: { ...auth, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'application/octet-stream', 'X-Upload-Content-Length': String(bytes.length) },
      body: JSON.stringify(meta),
    },
  );
  const session = start.headers.get('Location') ?? start.headers.get('location');
  if (!session) throw new DriveError(settings().tamil ? 'Google Drive பதிவேற்றத்தைத் தொடங்கவில்லை.' : 'Google Drive didn’t start the upload.');
  const done = await call(session, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer });
  try {
    const f = (await done.json()) as { modifiedTime?: string };
    return f.modifiedTime ?? '';
  } catch {
    return '';
  }
}

const NOTHING: MergeResult = { added: 0, keptBoth: 0, removed: 0, updated: 0 };

/** Download the Drive copy and merge it in. A passphrase that doesn't open it is said as DriveError('passphrase'). */
async function pull(auth: Auth, file: DriveFile, opts: { pass?: string; mode: MergeMode }): Promise<MergeResult> {
  const remote = new Uint8Array(await (await call(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`, { headers: auth })).arrayBuffer());
  try {
    const { result, held } = await importBytes(remote, { pass: opts.pass, mode: opts.mode, where: opts.mode === 'sync' ? 'drive' : 'any' });
    // Drive holds these versions: what this phone now has the same as Drive's copy.
    markExported('drive', held, false);
    return result;
  } catch (e) {
    if (e instanceof BackupError && /passphrase/i.test(e.message)) throw new DriveError('passphrase');
    throw e;
  }
}

/**
 * Sync now. Returns what came in from Drive. The Drive copy is opened with this phone's passphrase, or with
 * [drivePass] when it was locked with another (a fresh install that chose a new one); either way the merged journal
 * goes back up locked with this phone's passphrase. Nothing is uploaded unless the Drive copy opened, so a wrong
 * passphrase can't replace it, and nothing is uploaded when Drive already holds this very journal.
 *
 * Drive's file still being the one this phone last uploaded means no other phone has written since: there is nothing
 * in it to bring in, so it isn't downloaded (with photos and videos it can be tens of megabytes). The exception is a
 * phone with pages it couldn't open, which that copy may mend.
 */
export function syncDrive(drivePass?: string): Promise<MergeResult> {
  return oneAtATime(() =>
    signedIn(async (auth) => {
      const file = await findFile(auth);
      const [sent, sentAt] = syncState().uploaded.split(' ');
      const ours = !!file?.modifiedTime && !drivePass && sentAt === file.modifiedTime && isWhole();
      const result = file && !ours ? await pull(auth, file, { pass: drivePass, mode: 'sync' }) : NOTHING;
      // The very journal Drive has: done.
      if (ours && sent === currentFingerprint()) {
        setSettings({ lastDriveSync: Date.now() });
        return result;
      }
      const snap = await exportSnapshot();
      const modified = await upload(auth, file?.id ?? null, snap.bytes);
      markExported('drive', snap.stamps);
      setUploaded(modified ? `${snap.fingerprint} ${modified}` : '');
      setSettings({ lastDriveSync: Date.now() });
      return result;
    }),
  );
}

/** Whether there is a Kural Heart backup in this Google account's Drive (signed in already). */
export function driveCopyExists(): Promise<boolean> {
  return signedIn(async (auth) => !!(await findFile(auth)));
}

/**
 * Open the Drive copy with [pass] and merge it in, without uploading: a new phone proving the passphrase it was made
 * with. A restore, so every page in the copy comes back. Throws DriveError('passphrase') if [pass] doesn't open it.
 */
export function openDriveCopy(pass: string): Promise<MergeResult> {
  return oneAtATime(() =>
    signedIn(async (auth) => {
      const file = await findFile(auth);
      return file ? pull(auth, file, { pass, mode: 'restore' }) : NOTHING;
    }),
  );
}

/** Delete the copy in Drive (this phone's journal is untouched). Returns whether there was one. */
export function deleteDriveCopy(): Promise<boolean> {
  return oneAtATime(() =>
    signedIn(async (auth) => {
      const file = await findFile(auth);
      if (!file) return false;
      await call(`https://www.googleapis.com/drive/v3/files/${file.id}`, { method: 'DELETE', headers: auth });
      forgetUpload();
      setSettings({ lastDriveSync: 0 });
      return true;
    }),
  );
}

/** Sign out of the current account and pick another (Google's account chooser). Returns the new email. */
export async function switchDriveAccount(): Promise<string> {
  configure();
  try {
    await GoogleSignin.signOut();
  } catch {}
  forgetUpload();
  setSettings({ driveOn: false, driveEmail: '', lastDriveSync: 0 });
  return connectDrive();
}

/** For background runs: sync only if access was granted before and needs no screen. */
export async function syncQuietly(): Promise<boolean> {
  const s = settings();
  if (!s.driveOn || !s.hasPassphrase) return false;
  try {
    await syncDrive();
    return true;
  } catch {
    return false;
  }
}
