# Valluvar redrawn, 4 December 2026

Inigo: "the valluvar animations are bad now, his movements, illustrations are bad."

The drawing and motion code had not changed since 1.0.6 (12 November), so nothing broke in a recent update. The figure
itself had these faults, and they show more now that he sits larger on Today:

| What looked wrong | Why | Now |
|---|---|---|
| Arms like sausages that melt into the body | Each arm was one thick curve in the chest's own colour, starting mid-chest | Upper arm, elbow, forearm and a round hand; the shawl covers most of the chest, so arms read against white |
| The head slides over the body | The head turned about its mouth (120, 76) and didn't rise with the breath | It turns about the neck (120, 96) and sits inside the breathing chest |
| Fidgety, never settles | About fifteen loops on unrelated periods (1.8, 2.2, 3.0, 3.2, 3.6, 4.0 s…), the bun bobbing on its own every 1.8 s, the leaf floating apart from the hands | One rhythm: every loop is 0.6, 1.2, 2.4, 4.8 or 9.6 s (resting 6.4 s), eased like a sine, so he loops without a seam; the bun trails the head by 0.3 s |
| A halo | A dashed gold ring behind every pose, and gold and clay rings pulsing round his head when listening | Both gone; listening shows two small sound arcs by his ear |
| Writing scribbles in place | The stylus arm rocked back and forth | Short strokes along the leaf, then back for the next line |
| Blinks twice every 4 s | Two blinks per cycle | One blink, then a double blink, over 9.6 s |
| Walking with a box for a skirt | Torso, waist and veshti overlapped as three blocks | One veshti to the ankle with pleats and a gold hem; the free arm swings against the step |

The character stays the owner's model: bun, dark hair, round face, dot eyes, the full beard with the smile in it,
white veshti and shawl, round hands with no fingers. New: a gold border on the shawl and the veshti's hem (as in the
plan's brief), a nose line, ears behind the face. No religious marks, no halo.

`before/` and `after/` are from the web preview (react-native-web, CanvasKit) and the canvas: `all-states.jpg` is every
state still, `close-*.jpg` are the new poses at 360 px, `today-reading.jpg` and `splash-greeting.jpg` are the app.

Source: `tools/valluvar/draw_valluvar.py` draws every state from one body into `docs/canvas/project/Valluvar.dc.html`;
`gen_valluvar.py` turns that into `src/valluvar/art.ts`. Motion is in `olai.css` (`.tv`) and `src/valluvar/motions.ts`.
Reduce motion (the phone's or the app's) still shows him still.

## Later the same day: bald at night

Inigo: "valluvar is bald on the splash screen and lock screen." His hair (#232329) sat on Midnight's arch (`surface2`,
#28231F), almost the same colour, so the hair and bun vanished. A first fix (a sheen on the hair and a grey rim of
lamplight at night, `before/splash-night-sheen.jpg`, `before/night-arch-sheen.jpg`) looked like a headband and
headphones ("now the hair looks kinda ugly"), and hair recoloured blue-black at night looked bad too. So Valluvar is
drawn exactly as before, black hair in every theme, and the arch behind him changes instead: a theme colour `arch`,
ivory #EFE8DC by day (as surface2) and warm clay #5A4334 at night, on the splash and every `ArchValluvar` (lock,
Journal). Inigo chose B, warm clay, from `after/night-arch-options.jpg`; `after/splash-night-hair.jpg` shows it in the
app. Don't light his hair or add rings round it: that reads as a halo.
