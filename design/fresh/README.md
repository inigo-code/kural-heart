# Kural Heart: the look from Inigo's picks (11 December 2026)

Inigo picked 14 of the 36 on `../board.html`:

> 3, 9, 10, 12, 13, 14, 16, 19, 23, 25, 26, 27, 30, 31

That's three from Paper and ink, six from Lamp at night, four from Deep colour and three from Painted and drawn:
picks from every group, as at Story Heart.

## Step 4: what the picks share

Each pick was opened full size and noted against the same points.

| # | What it is | Colour | Accent | Colour blocks | Type | Imagery | Layout | Controls | Mood |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | Engraved | warm paper | one red mark | no | serif | line-drawn ornament as hero | one big thing | black pill | ceremonial |
| 9 | Thirukkural Daily | warm cream | maroon | no | serif, Tamil first | none | one card | maroon pill | scholarly |
| 10 | Emberly | warm dark | amber glow | the glowing phone | sans | light as the image | one question | round | intimate |
| 12 | Mirror Within | dark | soft pastels | no | serif title | big painted scene | one big picture | chips | mysterious |
| 13 | Kottagai (Tamil) | dark, warm photos | orange | no | big bold Tamil title | big photo | one big picture | orange pill | cinematic |
| 14 | Quran Pro | warm brown to dark | white | no | serif | big portraits | one big thing | white pill | warm |
| 16 | KuralVerse | maroon dark | crimson | crimson bar | sans, Tamil | none | big number in tiles | full-width bar | nocturnal |
| 19 | Thankful | ivory and forest green | green | a full green screen | italic serif | none | one sentence | black pill | quiet |
| 23 | Poetry concept | orange, sage, lilac | many | whole screens | bold condensed | collage | big blocks | outlined pill | bold |
| 25 | Stoic Wisdom | near black | red, blue, yellow | speech bubbles | hand-drawn | statue busts | collage | none | playful |
| 26 | Indian wedding | cream | maroon and gold | no | serif | arch, flowers | cards | maroon pill | festive |
| 27 | My Gita | dark and warm cream | gold | no | serif | big painting | one big picture | gold pill | epic, calm |
| 30 | Meditation | warm grey paper | brown ink | no | serif | line drawings | cards | round | gentle |
| 31 | Quote of the day | sunset landscape | green | no | sans | big landscape | one quote | full-width pill | serene |

Counted across the 14:

| Trait | Count | Becomes |
| --- | --- | --- |
| Warm colour (paper, brown, maroon, amber, sunset) | 11 | **Rule** |
| A big picture or drawing carries the screen | 10 | **Rule** |
| Serif titles | 8 | **Rule** |
| Dark ground | 7, half | Night is a full look of its own, not day inverted |
| One big thing per screen | 7, half | Rule for Today and the kural page |
| One full-width pill for the main action | 7, half | Rule (the app has it already) |
| Deep red or maroon accent | 5 | Option: the deep colour of one part |
| Amber or gold for what you press | 4 | **Signature**, it's the icon's dawn |
| Flat deep colour blocks | 5 | **Signature**: the three parts as deep colours |
| Big Tamil display type | 2 | **Signature**: chapter names big in Tamil |
| A number in tiles | 1 | Signature for the thread |
| Italic serif sentence | 2 | Option: the day's question |

## The look's name: **Lamp and silk**

A palm-leaf manuscript read by lamplight. By day, warm paper. At night, a warm dark stage with the leaf lit like
one lamp. Each of the three parts has a deep colour, like a silk sari's body. Big pictures (Valluvar in a painted
scene of the hour) carry the screen, serif titles, Tamil chapter names set large, and the icon's dawn amber for what
you press.

## What it breaks in the current docs

| Current rule (where) | Lamp and silk |
| --- | --- |
| One clay accent, `#B4492A` light, `#E58A62` dark (PLAN.md 2, v6; `theme.ts` `primary`) | Day: the main button is an ink pill, and accent text is burnt dawn `#9A4614`. Night: dawn amber `#F0A04B` with dark text. |
| Gold is a material only, never for text or controls (PLAN.md 7, Skies) | The night's pressable amber is the icon's dawn, close to gold. The gold `#C9A45C` stays a material: it borders the silk blocks. |
| Today has "nothing behind the greeting"; Valluvar sits in a small arch with a sikku kolam under it (CLAUDE.md `dayArt.tsx`, `kolam.tsx`) | A full-width painted scene of the hour (sky, two palmyra palms, low hills, Valluvar reading) sits behind the greeting. The arch and the sikku kolam on Today go. |
| The six skies kept off text since palette B (PLAN.md 7) | The scene holds only the greeting, set in each period's ink from PLAN.md's sky table. Contrast is checked per period before building. |
| The question card is "in clay" (PLAN.md 2, v6) | The question card takes its kural's part as a deep silk block: அறம் forest `#1F4D3A`, பொருள் indigo `#24305E`, இன்பம் wine `#6B2232`, with a gold hairline and the question in italic Literata. |
| Cards are hairlines with no shadow, and the leaf is the one thing that lifts (CLAUDE.md Rules) | Kept. Only the silk blocks are solid, and they stay flat. |
| Midnight `#14110F` night ground (`theme.ts`) | A warmer lamp-black, `#150D0B` to `#22120F`, with the lamp glow behind the leaf. |
| The four accent choices (`withAccent`) | Kept for buttons only. The part colours never change. |
| Nothing else in the app is red (PLAN.md 7) | The wine of இன்பம் is deep and brown, far from the heart's pink-red `#D63B58`. Hearts stay the only red. |

Unchanged: the three font families (no native build needed), couplets on two lines and left-aligned, Valluvar's
drawing and rules, the leaf, one kolam per screen, and heart red only for hearts.

## Step 5: the six decisions

1. **The accent**, from the icon's dawn tile (`#FFD08A` to `#E5693F`): dawn amber `#F0A04B` for what you press at
   night, burnt dawn `#9A4614` for accent words by day. By day the main button is ink.
2. **The hero on Today**: today's couplet on its palm leaf, lifted over a painted scene of the hour, with Valluvar
   reading in the scene.
3. **The material**: the palm-leaf manuscript (ஏடு) by lamplight (விளக்கு), bound by the cord (நூல்). The three
   parts are deep silk colours with a gold border line. Two palmyra palms in the scene, the tree the leaves come from.
4. **The companion**: Valluvar, as now. He reads in the scene on Today, walks on Journey, and is never on the leaf,
   a page or Write (there only as the small scribe).
5. **Two signature moves**: at night the lamp's glow breathes slowly behind the leaf (one 9.6 s loop); the scene
   follows the hour, the sun or moon a little higher or lower each period, and its palms sway on a 4.8 s loop.
6. **The voice**: plain and warm. The first screen greets by the period (காலை வணக்கம் / Good morning) and names
   "Today's kural". Kural pages are titled by the chapter's Tamil name, set large. Words stay sentence case.

New Tamil text on the screens board goes to the owner for review: see the list at the foot of `A.html`.

## The screens board

`A.html`: Today, the Kural tab, a kural page, Write, Journal and Journey, by day in English and at night in Tamil.
It loads the app's fonts and `assets/kural/pack.json` through the `kh-design` server
(http://localhost:8197/design/fresh/A.html), and Valluvar from `v-*.svg`, which `valluvar_svg.py` makes from
`src/valluvar/art.ts`.

- `python -I render.py` renders it to `A.png` with headless Edge (the server must be running).
- `check.js`, run in the open page, lists text that overlaps other text or Valluvar, text cut by its box or its tab,
  and anything under the status bar or the tab bar. The last run found none.

The pronunciation line on the kural page is typed for the board only; the app makes it with `translit.ts`.

## The build, checked (12 December 2026)

Built in the app: `DESIGN.md`, the tokens (`theme.ts`, `olai.css`), `scene.tsx` (the scene of the hour and the lamp
glow), `Silk`, `ChapterSilk` and `FitTitle`, and the screens Today, Kural, a kural page, a chapter page, Write and
Journey. Journal and Settings change only through the tokens. Proof: `A-built.png` (the eight screens, day English
and night Tamil, 100% and 200% text).

### Before and after

`shoot.mjs <set>` shoots the web preview (the local `kh-web` and `kh-web-iso` servers) through Edge's DevTools, eight
screens by four combinations, into `shots/<set>/`. `before` is the last commit (`9581e62`), `after` the build.
`compare.py` puts each pair side by side in `shots/compare/`. Two differences are not the design: the clock passed
midnight between the sets, so Today shows another couplet and Journal's "On this day" card is gone; and the Kural
tab's "Continue reading" card comes from the first run's visit to a kural page. The couplet cut at the first word's
end ("அறி…") is the web preview only (it can't measure the couplet's two lines), as before.

What each screen had, and what happened to it:

| Screen | Everything it had | After |
| --- | --- | --- |
| Today | date, profile, greeting with first name, period name (English with its Tamil), Valluvar (reading, teaching while Listen plays, resting once written), the arch and sikku kolam, leaf (tap to open, turn), meaning, daily-life note, Listen / Turn / Another / Share, question with three lenses, Write or Keep writing, Choose a couplet, How is your heart, thread card | All kept. The arch and kolam give way to the scene (decision 2). The period's Tamil name is full ink on the sky, no longer the quieter ink (it would sink into the sky). Valluvar 156 → 150. |
| Kural tab | title, count, search, filter chips, part bands with progress, chapter rows | All kept; the bands are silk. |
| Kural page | back, star, chapter label, leaf, Listen / Share / Make today's, daily-life note, four translations, question with lenses, Write, previous and next | All kept. The chapter's name moves from the leaf's foot to the silk above it; the leaf's foot reads "Kural 622 · 2 of 10". |
| Chapter page | back, title, Tamil name, English name, part, ten couplets with stars, next chapter | All kept. The part shows in both languages in English ("Wealth · பொருட்பால் · Chapter 63"). |
| Write | close, title, star, keyboard, kural label, couplet, lenses and question, field, media, date and time, weather, place, tags, moods | All kept; the lenses and question sit on silk. |
| Journey | title, since date, thread number and week, rest days, insights, chapters map, seals | All kept. Valluvar moves from the thread card to the scene; the thread number sits in a tile. |
| Journal, Settings | everything | Only colours change. Settings' Clay accent is named Dawn. |

Found and fixed in the comparison:

- 200% text: the greeting broke mid-word beside Valluvar ("வணக் / கம்", also before as "மா / லை") and the period
  name was cut. With large text (the app's size times the phone's) the greeting takes the whole width and Valluvar
  sits below it. The same for Journey's title, which broke as "Journe / y".
- 200% text: the chapter's Tamil name on silk broke mid-word. It grows only to 1.3x, and shrinks to fit (`FitTitle`).
- English chapter pages had lost the part's English name ("Wealth"). Back in the silk's label.
- Journey's since-line wrapped in English at 100%. It now has the width left of Valluvar.
- The English question on silk was upright; the board set it in Literata italic (pick 19). Now italic.

### Worst cases (break-ui)

`worst.mjs` shoots real long values at 320 and 360 wide, 100% to 200%: a long first name ("Thirunavukkarasu"),
no name, a two-letter name, the longest Tamil chapter name (45, பெரியாரைத் துணைக்கோடல்), the longest English one
(120), the longest Tamil question (chapter 115) and English question (105), the Kural tab and Journey. The worst case
is the same URL with `&name=…` (a local-only switch in `.web-preview/entry.web.js`).

| # | Severity | Where | Worst case | What happened | Now |
| --- | --- | --- | --- | --- | --- |
| 1 | Broken | Today greeting | "Thirunavukkarasu", 320 and 360 wide | Broke mid-word ("Thirunavukk / arasu"); before the change it had even less room beside Valluvar | Fixed: the longest word is measured; the greeting takes the whole width when it doesn't fit beside Valluvar, and shrinks (to 70%) when it doesn't fit the screen |
| 2 | Broken | Chapter silk | Chapter 45 at 320, 100% | "பெரியாரை / த்" | Fixed with `FitTitle` |
| 3 | Ugly | Kural tab part silk | 200% | "அறத்துப்பா / ல்" (also before) | Fixed with `FitTitle` |
| 4 | Ugly | Today, chapter 45 | 320 wide and 200% together | Still breaks once at the smallest size allowed (70% and 60%) | Left: smaller would put the title under its own label. Android 14+ scales big text less than this test does |

Held up: no name (greeting and the person icon), a two-letter name, the longest questions in both languages at
360 and 130% (wrap at spaces only), the longest English chapter name (wraps in italic under the Tamil), the silk
labels in Tamil, the Write page at every size.

Not part of this build, seen on the way (already so before): at 200% "Thirukkural" breaks as "Thirukkur / al", the
action row's "Another" as "Anothe / r", and Journey's thread card words at 320 and 200%.

### Inigo's picks, and where they show

| Pick | Trait taken | Where in the app |
| --- | --- | --- |
| 3 Engraved | ceremonial, one big thing, black pill | Today's scene and leaf; the ink pill by day |
| 9 Thirukkural Daily | Tamil first, scholarly serif | Chapter names large in Noto Serif Tamil on silk; the part's Tamil name first |
| 10 Emberly | warm dark, light as the image | Lamp-black night, the lamp glow behind the leaf |
| 12 Mirror Within | big painted scene | The scene of the hour on Today and Journey |
| 13 Kottagai | big bold Tamil title, orange pill | ExtraBold Tamil chapter names; the dawn-amber button at night |
| 14 Quran Pro | warm brown to dark | The night palette, `#150D0B` to `#372519` |
| 16 KuralVerse | big number in tiles, maroon dark | The thread's number in a tile on Journey; இன்பம்'s wine silk |
| 19 Thankful | full deep-green block, italic serif sentence | அறம்'s forest silk; the question in Literata italic on silk |
| 23 Poetry concept | bold colour blocks | The three silks |
| 25 Stoic Wisdom | a drawn figure with character | Valluvar in the scene, reading, walking |
| 26 Indian wedding | maroon and gold, ornament | The gold hairline inside each silk |
| 27 My Gita | big painting, gold, epic calm | The scene; the amber of what you press |
| 30 Meditation | warm paper, brown ink, gentle | Paper `#F7F1E6` and the ink `#1F1712` |
| 31 Quote of the day | sunset landscape, full-width pill | The evening sky and hills; the full-width button on silk |

### On the emulator (12 December 2026)

A release build (`dist/kuralheart-1.1.0-lamp-and-silk-test.apk`, signed with the release key, kural-crypto inside)
installed over 1.1.0 on `KuralHeart_API36`. Proof: `A-built-emulator.png` (Today by day and at night, the silk
question, a kural page). What's new 41 shows on first open.

Found on the phone and fixed: on first open the leaf sat 46dp too high, over Valluvar's seat, with a gap under it.
The leaf's negative margin was doubled by its entrance animation on Android (the web shots run with motion off).
The scene's box now ends where the leaf begins and the painting runs on under it; no negative margin.
