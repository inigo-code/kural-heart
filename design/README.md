# Kural Heart: finding its look (December 2026)

Done the Heart Apps way, by Story Heart's `design/finding-a-look.md`.

## The problem, in one line

**Kural Heart looks like a tidy cream journal template: the Thirukkural and its Tamil voice sit inside a common
card-and-serif app instead of giving the app its look.**

Every round below is checked against that line.

## Rules that still stand (owner, 8 to 9 Nov 2026)

- "A journal app should look like a journal, Thirukkural is the main idea here, Tamil aesthetics are better, but
  don't overdo it." No loud Tamil costume worlds (cinema banners, calendar print, temple motifs).
- Valluvar is the companion: white veshti and shawl with a gold border, no holy ash or other religious mark, no
  saffron, no halo, hands without fingers.
- Couplets stay left-aligned and on exactly two lines.
- Heart red only for hearts.
- The board may change palette and type, but each pick's effect on the current docs is listed.

## Sources (step 1)

| Source | What was gathered | Where |
| --- | --- | --- |
| Dribbble | 440 shots from 13 searches (journal, journaling, diary, reflection, quote, daily quote, poetry, Bible, Quran, meditation, stoic, Tamil, Indian), 375 kept after dropping off-topic ones (invoices, food, construction), 137 downloaded full size | `refs/dribbble/` |
| Google Play | About 200 apps from six searches (Thirukkural, Tamil journal, journal diary, daily quotes, Tamil calendar, Gita daily); screenshots of 28 of them (Thirukkural, Gita, journal, quote and Tamil calendar apps) | `refs/play/` |
| Uizze | Journal, daily quote, meditation and verse searches: mostly unrelated apps, as Story Heart found. Kept: Gratitude (Daily Zen), Medito (Explore), Retro (Week 27), Insight Timer, Zazn | links on the board |
| Mobbin | Not connected in this session | none |
| Threads | Not used: it needs Inigo's own sign-in | none |
| Awesome DESIGN.md | For writing up `DESIGN.md` after the pick | `Projects\Reference\awesome-design-md` |

Dribbble twice showed a "confirm you are human" check during the searches; the gathering stopped there rather than
work around it. The `refs/` folder holds other designers' work for reference only and is kept out of git.

## The board (step 2)

`board.html`, built by `make_board.py` from `board.tsv` (pictures in `refs/board/`, not in git). Open it with the
`kh-design` server in `.claude/launch.json` (http://localhost:8197/design/board.html; it serves the project folder so the screens get the fonts and the pack).

| Numbers | Look |
| --- | --- |
| 1–9 | Paper and ink |
| 10–18 | Lamp at night |
| 19–27 | Deep colour |
| 28–36 | Painted and drawn |

Inigo picked 3, 9, 10, 12, 13, 14, 16, 19, 23, 25, 26, 27, 30 and 31. The traits, the look (Lamp and silk), what it
breaks and the six decisions are in `fresh/README.md`, and the screens are drawn in `fresh/A.html`.
