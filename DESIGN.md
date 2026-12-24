# Kural Heart design: Lamp and silk

The look since December 2026, found the Heart Apps way (`design/README.md`, `design/fresh/README.md`) and drawn in
`design/fresh/A.html`. It replaces v6 "Olai" (PLAN.md section 7 keeps its history). The owner's rule still leads:
**a journal app should look like a journal, the Thirukkural is the main idea, Tamil aesthetics are better but must not
be overdone.**

## The idea

A palm-leaf manuscript (ஏடு) read by lamplight (விளக்கு). By day, warm paper. At night, a warm dark stage on which
the leaf glows like the one lamp in the room. The Thirukkural's three parts each have a deep silk colour, like the
body of a sari, edged with a thin gold line. Valluvar sits in a painted scene of the hour, under two palmyra palms,
the tree the leaves come from.

## Rules

1. **Warm, always.** Paper `#F7F1E6` by day, lamp-black `#150D0B` at night. No cool grey anywhere.
2. **One big thing per screen.** Today has the scene and the leaf; a kural page has its chapter and the leaf.
   Everything else is quiet.
3. **The leaf is the one thing that lifts.** Cards are a hairline with no shadow (`raised`). At night a slow lamp
   glow sits behind the leaf on Today.
4. **A part is a ribbon, not a block.** A card that belongs to one of the three parts is the same calm card as every
   other (surface2, no shadow, the screen's own ink), with a 5 dp ribbon of the part's dye down its left edge, like a
   sari's border: அறம் moss, பொருள் indigo, இன்பம் madder, in the parts' word colours (`aram`, `porul`, `inbam` in
   the table). It shows on Today's question, the part tiles on the Kural tab (their reading bar in the same dye), the
   top of a kural or chapter page, and the question on Write. The ribbon never changes with the chosen accent. Until
   December 2026 these were filled blocks of deep silk; on a phone they stood out against every other card, so they
   went (the deep dyes stay as tokens).
5. **What you press.** The one filled button is ink by day (`#1F1712` with paper text) and dawn amber at night
   (`#F0A04B` with `#2A1208` text), everywhere, part cards included. Accent words and selected things are burnt dawn
   `#9A4614` by day. Both come from the icon's dawn tile. On a part's card the resting lens chips step up to surface3.
6. **Heart red only for hearts.** `#D63B58`. The madder of இன்பம் is deep and brown, never this red.
7. **Serif titles.** Literata Display for English titles, Noto Serif Tamil for Tamil ones. A chapter's Tamil name is
   set large (ExtraBold) on its page. The interface is Anek Tamil at 400 and 500; English reading text is Literata
   at text size. On a part's card the English question is a sentence in Literata italic. Never set `fontWeight`.
   Titles never break mid-word: a long chapter or part name, or a long first name in the greeting, shrinks to fit
   (`FitTitle` in `common.tsx`, the greeting's own measure on Today), and with large text the greeting and Journey's
   title take the whole width with Valluvar below them.
8. **Couplets** are flush left, on exactly two lines, in Anek Tamil's couplet cut, only from `pack.json`.
9. **Valluvar**: white veshti and shawl with a gold border, no religious marks, no saffron, no halo, no ring round his
   head, hands without fingers. He reads in the scene on Today, walks on Journey, writes beside Save on Write. Never
   on the leaf or inside a page.
10. **A seal is stamped, not cast.** One flat dye from the silks, a thin gold line and a ring of kolam dots inside its
    edge, the Tamil numeral in cream. No metal, shine, ribbon or shadow (until What's new 45 the seals were brass and
    enamel, the one glossy thing in the app). One not earned yet is only a dotted outline.
11. **One kolam per screen**, faint. Today has none now: the scene is its picture.
12. **No emoji in the interface.**

## Colour

Tokens live in `src/ui/theme.ts` (and `docs/canvas/project/olai.css`, kept in step). Screens never hold a colour of
their own, except the scene's painted sky, hills and palms, which live in `src/ui/scene.tsx`.

| Token | Paper (day) | Lamp (night) |
| --- | --- | --- |
| bg | `#F7F1E6` | `#150D0B` |
| surface | `#FFFBF4` | `#21150F` |
| surface2 | `#EFE5D5` | `#2C1D16` |
| surface3 | `#E6DAC6` | `#372519` |
| ink | `#1F1712` | `#F6EBDD` |
| ink2 | `#5B4C40` | `#D2C0AC` |
| ink3 | `#6E6052` | `#A8957F` |
| line | `#E4D6C2` | `#3A2A21` |
| primary (accent words, selected) | `#9A4614` | `#F0A04B` |
| press / onPress (the filled button) | `#1F1712` / `#FBF4E8` | `#F0A04B` / `#2A1208` |
| primarySoft / onSoft | `#F2DCC4` / `#6A2E0A` | `#4A2C12` / `#FAD9AE` |
| aramSilk, porulSilk, inbamSilk | `#2F4A35`, `#2E3150`, `#6B2C25` | `#273828`, `#26263B`, `#51231D` |
| aram, porul, inbam (the parts' words) | `#3F6146`, `#45497A`, `#93402F` | `#A9C29A`, `#B3AACB`, `#E39A7C` |
| onSilk / silkLabel (text on a part's card) | `#1F1712` / `#6E6052` | `#F6EBDD` / `#A8957F` |

Measured contrast (WCAG): ink3 on paper 5.4, on surface2 4.9; primary on paper 5.7; ink3 on lamp-black 6.6; amber on
lamp-black 9.0; the parts' words 5.5 or more; the greeting on each sky of the hour 9 or more.

The other accents change `primary`, and `press` with it. They come from the silks' dye pot, and at night they are
the dyes under the lamp, never pastels: Indigo `#3E4470` / `#B3AACB`, Moss `#3F5A35` / `#B5BF8A`, Madder `#8E3A2C` /
`#E39A7C` (stored ids `indigo`, `green`, `rose`). The default accent is called Dawn (விடியல்), stored as `clay`.

## The scene of the hour

`Scene` (`src/ui/scene.tsx`) paints, full width behind Today's greeting: the sky of the period (the six Tamil times
of day), a low sun by day or a moon at night near the horizon (by the hour, whichever the theme; the sun is a dim
amber disc on the Lamp theme), stars at night, two layers of low hills, and two
palmyra palms behind Valluvar. Nothing sits behind the greeting but sky, so the text always reads. Journey uses a
short slice of it, without the sun or moon.

## Motion

- The palms sway about their foot, one 4.8 s sine loop, a degree or two.
- At night the lamp glow behind Today's leaf breathes, one 9.6 s loop.
- Both stop with Reduce motion. Valluvar's own motions are unchanged (`src/valluvar/motions.ts`).
- A celebration ends. On Journey, on a day you've written, Valluvar celebrates for 4.8 s when the page opens, then
  walks on; the confetti never loops.

## Voice

Plain and warm. Today greets by the period (காலை வணக்கம் / Good morning). Kural pages are titled by the chapter's
Tamil name. Words stay sentence case.
