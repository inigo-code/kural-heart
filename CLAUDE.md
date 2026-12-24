# Kural Heart

A private Android journal with Thiruvalluvar, online only for what the person turns on. Read `PRODUCT.md` (who it is for, brand rules) and `PLAN.md` (the build plan, milestones, decisions) before changing anything.

Built like Prompt Heart and Watch Heart: Expo (SDK 58), React Native, Expo Router, EAS builds and `eas update` over the air. The Kotlin app it replaced (0.10.0) is kept at the git tag `native-0.10.0`.

## Layout

- `index.ts`: the entry. Registers the widget handler and the nightly task before Expo Router.
- `src/app/`: the routes. `(tabs)/` holds Today (`index`), Kural, Journal, Journey and Settings; `(tabs)/journey/` is a small stack (Journey, then Insights) so the tab bar stays under Insights; pushed pages are `write`, `page/[id]`, `kural/[n]`, `chapter/[n]`, `share/[n]`, `award`, `feeling`, `backup`, `profile`, `about`, `sources`, `atlas` (OpenStreetMap), `video/[id]`. `_layout.tsx` opens the journal, gates onboarding and the lock, and plans reminders.
- `src/lib/`: no UI.
  - `pack.ts` (the couplet pack), `daily.ts` (daily pick, mood pick, the six times of day), `settings.ts` (settings and history in one kv-store value), `journal.ts` (SQLite, private part sealed with the device key), `crypto.ts` (device key in SecureStore, KHB1 backups), `backup.ts` (also runs syncs, backups and restores one at a time), `drive.ts`, `syncState.ts` (what Drive and the folder last got, and tombstones of deleted pages, so a sync keeps deletions and tells an edit from a conflict; the merge rules are `decide` in `journal.ts`), `places.ts` (place and weather), `photos.ts` (sealed photos, voice notes and videos; played from temporary files; small sealed copies `<id>.t.bin` for lists), `progress.ts` (the thread and the nine seals), `speak.ts` (Listen: the phone's Tamil voice, then English; 1.0.2's recorded Piper voice was dropped in 1.0.3 as less natural than Google's), `translit.ts` (the pronunciation line: simple, or scholarly ISO 15919), `notify.ts` (reminders), `background.ts` (nightly backup and sync), `lock.ts` (follows its own open prompt by number: Android can lose one when the app is left, so on return a lost prompt is cleared and asked again), `touch.ts` (haptics), `actions.ts` (save, delete with undo, seals), `whatsNew.ts`, `helplines.ts` (checked support lines by country for a very heavy day; recheck before releases that touch it).
- `src/ui/`: `theme.ts` (Lamp and silk tokens `Ivory`, `Midnight`, the three part silks, accents, fonts, type scale; colours mirror `docs/canvas/project/olai.css`, change both together; the rules are in `DESIGN.md`), `ui.tsx` (theme, language and text-size context), `parts.tsx` (icons, text, buttons, rows, `Silk`), `leaf.tsx` (`Leaf`, `CoupletText`), `common.tsx` (shared screen pieces, `SearchBox` and `useFirstRows` (search types freely and draws the first rows at once), `ChapterSilk`, `FitTitle`, Markdown), `seal.tsx`, `gate.tsx` (onboarding, lock), `updates.tsx` (update prompt and What's new), `toast.tsx`, `splash.tsx` (Valluvar's winking start), `kolam.tsx` (the faint Tamil patterns: pulli kolam band, sikku threshold, mayil-kann silk border, Athangudi tile corner), `options.tsx` (choice sheets, voice picker), `media.tsx` (voice notes, video tiles), `atlas.tsx` (the tile map), `scene.tsx` (`Scene`: the six times of day as a painted sky, hills and palms behind the greeting on Today and the title on Journey; `LampGlow` behind the leaf at night), `dayArt.tsx` (`ArchSky`, unused since Lamp and silk), `kuralRow.tsx` (a couplet in a list), `leafing.ts` (swipe between couplets), `topStrip.ts` (the strip behind the clock on the sky tabs), `still.tsx` (`SkiaStill`, `useKeptCanvas`).
- `src/valluvar/`: `Valluvar.tsx` (drawn with Skia, moved on the UI thread), `motions.ts`, `model.ts`. `art.ts` is generated, never edit it.
- `src/i18n/strings.ts`: English and Tamil interface text.
- `src/widget/`: the Today widget (react-native-android-widget; never shows journal text).
- `assets/kural/pack.json`: the couplet pack. Built by script, never edited by hand. Each couplet has Mu. Varadarasanar's Tamil explanation (`ta`), from Tamil Wikisource (nationalised, CC0), parsed by `tools/content/muva.py`.
- `assets/fonts/`: static cuts of the three families, made by `tools/fonts/make_fonts.py` from `assets/fonts/source/`.
- `tools/content/`: `build_pack.py`, the downloaded `sources/`, `questions.json` (the daily pool's chapters and their Mind question, moods), `lenses.json` (every chapter's Speech and Action questions, and Mind for chapters outside the pool), `wisdom.json` ("For daily life" notes by kural, English and Tamil; its `_note` is the style guide), `muva.py` (Mu. Va. parser; `SLIPS` mends known transcription slips), `choices.json` (the 12 lines chosen by hand), `report.md` (what needs the owner's eye).
- `tools/valluvar/draw_valluvar.py`: draws all eleven Valluvar states from one body (neck, shoulders, elbows) into the canvas's `Valluvar.dc.html`; change the drawing there, not in the canvas by hand. `tools/valluvar/gen_valluvar.py`: regenerates `src/valluvar/art.ts` from the canvas. `scripts/make-icons.mjs`: the launcher, splash and notification icons.
- `docs/canvas/project/`: the design canvas (https://claude.ai/artifact/3Xg9JoNNjmiztxxaed8Fnz), the design source of truth.
- `android/`: generated by `npx expo prebuild`, ignored by git. Never edit it by hand; change `app.json` or a config plugin.
- `plugins/withOptionalHardware.js`: marks a portrait screen, camera, location and microphone as optional, so Google Play doesn't hide the app from tablets, Chromebooks and XR. Shared by all Heart Apps: the master copy is `..\Tools\expo\withOptionalHardware.js`, synced by `..\Tools\expo\sync_android_features.py`; keep it last in app.json's plugins. Run that script with a built APK before a release; it fails if any hardware is still required.
- `dist/`: APKs handed out for testing and Play bundles (ignored by git).
- `store/`: Google Play: `listing.md` (store text), `play-console.md` (the release steps and every App content answer), `graphics/` (made by `tools/make_store_graphics.py`). `docs/hero.png` and `docs/gallery.png` for the README come from `tools/make_readme_images.py`.

## Commands

Run from this folder (Node, JDK 17, Android SDK in `%LOCALAPPDATA%\Android\Sdk`):

```bash
npm run typecheck && npm run lint
```

```bash
npx expo prebuild -p android --clean --no-install
```

Local APKs can't be built from this folder: its path is too long for Windows' 260-character limit in the C++ steps (Skia, Worklets, Reanimated's codegen), and a `subst` drive breaks autolinking. Build from a short copy, as for Prompt Heart: copy the project (without the top-level `node_modules`, `android`, `.git`) to `C:\kh`, run `npm ci` and the prebuild there, set `updates.requestHeaders` to `{"expo-channel-name": "preview"}` in that copy's `app.json`, append this to `android/settings.gradle`, then build. Copy the APK to `dist/` and delete `C:\kh` and `C:\c` afterwards.

```groovy
gradle.beforeProject { p ->
  ['com.android.library', 'com.android.application'].each { id ->
    p.plugins.withId(id) {
      p.android.externalNativeBuild.cmake.buildStagingDirectory = "C:/c/${p.name}"
      p.android.defaultConfig.externalNativeBuild.cmake.arguments "-DCMAKE_OBJECT_PATH_MAX=128"
    }
  }
}
```

```bash
cd /c/kh/android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
```

For a Google Play bundle, the same short copy with `updates.requestHeaders` set to `{"expo-channel-name": "production"}` and the next versionCode, signed with the EAS key (the upload key; Play keeps the app signing key), then `./gradlew :app:bundleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64`. GitHub APKs and Play bundles share one versionCode sequence. See `store/play-console.md`.

A release: the APK goes on a GitHub release of inigo-code/kural-heart as `kuralheart.apk` and `kuralheart-X.Y.Z.apk` (the site's buttons use `releases/latest/download/kuralheart.apk`), then into the F-Droid repo with `./publish.sh path/to/kuralheart.apk` in `..\Kural Heart F-Droid` (see its README). That script also publishes the site: Pages serves `gh-pages`, so pushing the site's `main` alone changes nothing live.

`modules/kural-crypto` is a local native module: Android's PBKDF2 for backups (JavaScript's took about 50 seconds). Its `android/` folder must reach the short copy: excluding every folder named `android` (robocopy `/XD android`) drops it, the app quietly falls back to JavaScript, and every backup, restore and Drive sync seems to hang (1.0.6 and 1.0.7 shipped like this). After each build, check the APK or bundle has it:

```bash
unzip -p dist/kuralheart-X.apk 'classes*.dex' | grep -a -c -i kuralcrypto
```

For a Play bundle, read `'base/dex/*'` instead of `'classes*.dex'`. A count of 0 means the module is missing.

```bash
python -I tools/content/build_pack.py
```

```bash
python -I tools/valluvar/draw_valluvar.py && python -I tools/valluvar/gen_valluvar.py
```

A local build is signed with the prebuild's debug key, which is fine for testing but won't install over a published release. Released APKs (GitHub, F-Droid) are signed with the EAS key in `credentials/android/keystore.jks` (passwords in `credentials.json`, both ignored by git), the same key as the Play bundle's upload key: re-sign the built APK with build-tools' `apksigner sign --ks credentials/android/keystore.jks --ks-key-alias <keyAlias> --out dist/kuralheart-X.apk app-release.apk`, then check with `apksigner verify --print-certs` that the SHA-256 is `b276f669…3e8c7cd4`, as on 1.0.7. EAS project: @inigojo/kural-heart (`eas.json`: development, preview APK, production). Ask before running `eas build` or `eas update`. Publish updates with `node scripts/ota.mjs "message"`, not a plain `eas update`: the build's channel header is part of the runtime fingerprint, and the script sets it per channel (and keeps the export out of `dist/`, which `eas update` would empty).

Emulator: AVD `KuralHeart_API36` (Pixel 7, Android 16). Start it with `-gpu host`; the software renderer (`swiftshader_indirect`) segfaults on this PC. Gboard on the emulator sometimes opens its stylus tutorial and swallows typed text; cancel it.

## Rules

- Permissions: `app.json` lists what the app may ask for and blocks the rest (`blockedPermissions`). Check the merged manifest after adding a library.
- The journal leaves the phone only sealed with the passphrase (folder backup, Drive `appDataFolder`). Network code lives in `src/lib/drive.ts` and `places.ts` only, plus expo-updates.
- Backups keep the KHB1 format (see `crypto.ts`), so files from the Kotlin app and from other phones open.
- Google Drive needs the owner's Google Cloud setup: `docs/GOOGLE_DRIVE_SETUP.md`.
- Anything Skia draws once and leaves still goes through `SkiaStill` (an image); a chart that draws itself in uses `useKeptCanvas`. A plain `Canvas` goes blank when its tab is left and opened again (the seals did until What's new 43).
- Tabs keep `animation: 'fade'` always, at zero length with Reduce motion. Switching it to `'none'` while the app is open leaves pages invisible.
- A page holding a dialog with a text box needs `keyboardShouldPersistTaps="handled"` on its own ScrollView, or the dialog's buttons take two taps.
- A folder backup is written as a new file and swapped in; another phone's file is kept as "Kural Heart backup (earlier).khb". Never write over the only copy.
- Every update shows What's new: bump `WHATS_NEW.id` in `src/lib/whatsNew.ts` and write its lines (Heart Apps rule).
- Kural text comes only from `pack.json`, built by `build_pack.py`. Never type Tamil couplets into code.
- Couplets are always flush left.
- Fonts are separate families per weight and optical size (`F` in `theme.ts`, cut with every axis pinned by `tools/fonts/make_fonts.py`); never set `fontWeight` on them. Titles are Literata Display, English reading text the `read` role (Literata at text size), the interface Anek at 400 and 500. A font change needs a native build: the fingerprint changes, so `eas update` can't carry it.
- Cards are a hairline with no shadow (`raised`), radii from `R`; the leaf is the one thing that lifts. No emoji in the interface; one kolam per screen.
- Valluvar: white robes, no religious marks, no halo, hands without fingers.
- Valluvar's motions live in two places: `.tv` rules in `olai.css` and `src/valluvar/motions.ts`. Keep them in step. One rhythm: every loop 0.6, 1.2, 2.4, 4.8 or 9.6 s (resting 6.4 s), sine-eased and small; the head turns about the neck (120, 96) inside the breathing chest. No ring behind him or round his head (it reads as a halo). See `docs/valluvar-pass/`.
- Commits as `Inigo <270059847+inigo-code@users.noreply.github.com>`, with no Claude co-author line. Commit only when asked.
