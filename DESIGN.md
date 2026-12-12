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
4. **Silk is for the three parts only.** அறம் forest `#1F4D3A`, பொருள் indigo `#24305E`, இன்பம் wine `#6B2232`, with
   cream text `#FBF1E2`, a gold hairline inside the edge, and gold-cream labels `#E9D3A4`. It shows on Today's
   question, the part tiles on the Kural tab, the top of a kural or chapter page, and the question on Write. A screen
   has at most two silk blocks. Silk never changes with the chosen accent.
5. **What you press.** The one filled button is ink by day (`#1F1712` with paper text) and dawn amber at night
   (`#F0A04B` with `#2A1208` text). Accent words and selected things are burnt dawn `#9A4614` by day. Both come from
   the icon's dawn tile. On silk, the button is cream by day and amber at night.
6. **Heart red only for hearts.** `#D63B58`. The wine of இன்பம் is deep and brown, never this red.
7. **Serif titles.** Literata Display for English titles, Noto Serif Tamil for Tamil ones. A chapter's Tamil name is
   set large (ExtraBold) on its page. The interface is Anek Tamil at 400 and 500; English reading text is Literata
   at text size. On silk the English question is a sentence in Literata italic. Never set `fontWeight`.
   Titles never break mid-word: a long chapter or part name, or a long first name in the greeting, shrinks to fit
   (`FitTitle` in `common.tsx`, the greeting's own measure on Today), and with large text the greeting and Journey's
   title take the whole width with Valluvar below them.
8. **Couplets** are flush left, on exactly two lines, in Anek Tamil's couplet cut, only from `pack.json`.
9. **Valluvar**: white veshti and shawl with a gold border, no religious marks, no saffron, no halo, no ring round his
   head, hands without fingers. He reads in the scene on Today, walks on Journey, writes beside Save on Write. Never
   on the leaf or inside a page.
10. **One kolam per screen**, faint. Today has none now: the scene is its picture.
11. **No emoji in the interface.**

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
| aramSilk, porulSilk, inbamSilk | `#1F4D3A`, `#24305E`, `#6B2232` | the same |
| onSilk / silkLabel | `#FBF1E2` / `#E9D3A4` | the same |

Measured contrast (WCAG): ink3 on paper 5.4, on surface2 4.9; primary on paper 5.7; ink3 on lamp-black 6.6; amber on
lamp-black 9.0; cream on the silks 8.6 to 11.3; silk labels 6.6 to 8.6; the greeting on each sky of the hour 9 or more.

The other accents (indigo, green, rose) still change `primary`, and `press` with it. The default accent is called
Dawn (விடியல்).

## The scene of the hour

`Scene` (`src/ui/scene.tsx`) paints, full width behind Today's greeting: the sky of the period (the six Tamil times
of day), a low sun by day or a moon at night near the horizon, stars at night, two layers of low hills, and two
palmyra palms behind Valluvar. Nothing sits behind the greeting but sky, so the text always reads. Journey uses a
short slice of it, without the sun or moon.

## Motion

- The palms sway about their foot, one 4.8 s sine loop, a degree or two.
- At night the lamp glow behind Today's leaf breathes, one 9.6 s loop.
- Both stop with Reduce motion. Valluvar's own motions are unchanged (`src/valluvar/motions.ts`).

## Voice

Plain and warm. Today greets by the period (காலை வணக்கம் / Good morning). Kural pages are titled by the chapter's
Tamil name. Words stay sentence case.
