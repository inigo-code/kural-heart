// Photos attached to pages. Each is shrunk to at most 2048 pixels on its long side, saved as JPEG, and sealed with
// the device key like the journal text, so a photo can't be opened from the app's files on its own. To show one, it
// is opened into memory as a data URI (and kept in a small cache). Lists, the calendar and the Media grid use a small
// copy of each, sealed beside it (`<id>.t.bin`) and made again whenever it is missing; backups leave it out.

import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { fromBase64, toBase64 } from './bytes';
import { open, seal } from './crypto';
import { uuid } from './random';

const dir = () => {
  const d = new Directory(Paths.document, 'photos');
  if (!d.exists) d.create({ intermediates: true });
  return d;
};

const fileOf = (id: string) => new File(dir(), `${id}.bin`);

const thumbOf = (id: string) => new File(dir(), `${id}.t.bin`);

/** The most recently shown pictures, already opened: a full photo is about a megabyte, a small copy about 30 KB. */
class Recent {
  private kept = new Map<string, string>();
  constructor(private most: number) {}
  get(id: string): string | undefined {
    const v = this.kept.get(id);
    if (v != null) {
      this.kept.delete(id);
      this.kept.set(id, v);
    }
    return v;
  }
  set(id: string, uri: string) {
    this.kept.delete(id);
    this.kept.set(id, uri);
    for (const old of this.kept.keys()) {
      if (this.kept.size <= this.most) break;
      this.kept.delete(old);
    }
  }
  clear() {
    this.kept.clear();
  }
}

const cache = new Recent(24);
const thumbs = new Recent(240);

/** The short side of a small copy, in pixels: enough for a third of the screen's width on a dense phone. */
const THUMB = 360;

/**
 * Pickers, the camera and the recorder leave an ordinary copy of the file in the app's cache. Once it is sealed that
 * copy goes: nothing on a page may lie about unlocked (and a video there would take its space twice).
 */
export function dropCopy(uri: string) {
  try {
    if (uri.startsWith(Paths.cache.uri)) new File(uri).delete();
  } catch {}
}

/** Seal and keep a small copy of the picture at [uri], [width] by [height]. Returns it as a data URI. */
async function makeThumb(id: string, uri: string, width: number, height: number): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri);
  if (Math.min(width, height) > THUMB) ctx.resize(width >= height ? { height: THUMB } : { width: THUMB });
  const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
  const f = thumbOf(id);
  if (!f.exists) f.write(await seal(fromBase64(out.base64 ?? '')));
  dropCopy(out.uri);
  const small = `data:image/jpeg;base64,${out.base64}`;
  thumbs.set(id, small);
  return small;
}

/** Shrink, seal and keep the picture at [uri]. Returns its id. */
export async function addPhoto(uri: string, width: number, height: number): Promise<string> {
  const side = Math.max(width, height);
  const ctx = ImageManipulator.manipulate(uri);
  if (side > 2048) ctx.resize(width >= height ? { width: 2048 } : { height: 2048 });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
  const jpeg = fromBase64(out.base64 ?? '');
  const id = uuid();
  fileOf(id).write(await seal(jpeg));
  await makeThumb(id, out.uri, out.width, out.height).catch(() => {});
  dropCopy(out.uri);
  dropCopy(uri);
  cache.set(id, `data:image/jpeg;base64,${out.base64}`);
  return id;
}

/** The photo as a data URI, or null if it is missing. */
export async function photoUri(id: string): Promise<string | null> {
  const hit = cache.get(id);
  if (hit) return hit;
  const f = fileOf(id);
  if (!f.exists) return null;
  try {
    const jpeg = await open(await f.bytes());
    const uri = `data:image/jpeg;base64,${toBase64(jpeg)}`;
    cache.set(id, uri);
    return uri;
  } catch {
    return null;
  }
}

/** A picture that is open already, to draw at once instead of a moment later. */
export const openedPhoto = (id: string, small = false): string | undefined => (small ? thumbs.get(id) : cache.get(id));

// Small copies still missing (photos from before there were any, or from a backup) are made one at a time.
let making: Promise<unknown> = Promise.resolve();

/** The photo's small copy as a data URI, or null if the photo is missing. */
export async function thumbUri(id: string): Promise<string | null> {
  const hit = thumbs.get(id);
  if (hit) return hit;
  const f = thumbOf(id);
  if (f.exists) {
    try {
      const uri = `data:image/jpeg;base64,${toBase64(await open(await f.bytes()))}`;
      thumbs.set(id, uri);
      return uri;
    } catch {
      try {
        f.delete();
      } catch {}
    }
  }
  const run = making.then(async () => {
    const again = thumbs.get(id);
    if (again) return again;
    const jpeg = await photoJpeg(id);
    if (!jpeg) return null;
    const plain = new File(tempDir(), `${id}.jpg`);
    try {
      plain.write(jpeg);
      const img = await ImageManipulator.manipulate(plain.uri).renderAsync();
      return await makeThumb(id, plain.uri, img.width, img.height);
    } catch {
      return photoUri(id);
    } finally {
      dropCopy(plain.uri);
    }
  });
  making = run.catch(() => {});
  return run;
}

/** The plain JPEG, for backups (which are sealed again with the passphrase). */
export async function photoJpeg(id: string): Promise<Uint8Array | null> {
  const f = fileOf(id);
  if (!f.exists) return null;
  try {
    return await open(await f.bytes());
  } catch {
    return null;
  }
}

/** Whether a photo, voice note or video with this id is kept here already. */
export function hasStored(id: string): boolean {
  return fileOf(id).exists;
}

export async function putJpeg(id: string, jpeg: Uint8Array) {
  const f = fileOf(id);
  if (!f.exists) f.write(await seal(jpeg));
}

// --- voice notes and videos: sealed the same way, opened into a temporary file only while being played ---

const tempDir = () => {
  const d = new Directory(Paths.cache, 'open-media');
  if (!d.exists) d.create({ intermediates: true });
  return d;
};

/** Seal and keep a recorded or picked file. Returns its id. The original in the gallery is left alone. */
export async function addMediaFile(uri: string): Promise<string> {
  const bytes = await new File(uri).bytes();
  const id = uuid();
  fileOf(id).write(await seal(bytes));
  dropCopy(uri);
  return id;
}

/** The plain bytes of a kept voice note or video (for backups, which seal them again with the passphrase). */
export const mediaBytes = photoJpeg;
export const putMediaBytes = putJpeg;

/** Open a sealed voice note or video into a temporary file, for a player. Returns its uri, or null. */
export async function openMedia(id: string, ext: 'm4a' | 'mp4'): Promise<string | null> {
  const out = new File(tempDir(), `${id}.${ext}`);
  if (out.exists) return out.uri;
  const plain = await photoJpeg(id);
  if (!plain) return null;
  out.write(plain);
  return out.uri;
}

/**
 * Remove the temporary plain copies: all of them (on start, and after a page with media is closed), or only one
 * (`id.ext`), so closing a video leaves a voice note on the same page playable.
 */
export function closeMedia(only?: string) {
  try {
    for (const f of tempDir().list()) if (!only || f.name === only) f.delete();
  } catch {}
}

/** Remove photos, voice notes and videos no page uses any more. */
export function purgeMedia(keep: Set<string>) {
  for (const f of dir().list()) {
    if (f instanceof File && !keep.has(f.name.replace(/(\.t)?\.bin$/, ''))) f.delete();
  }
  closeMedia();
}

export function deleteAllPhotos() {
  for (const f of dir().list()) f.delete();
  cache.clear();
  thumbs.clear();
  closeMedia();
}
