# Valluvar's arms stay joined, 4 December 2026

Inigo: "The hand movements of valluvar avatar is disconnected from the body."

Each arm is one stroke (shoulder, elbow, hand) plus a round hand. Three motions turned the *whole* arm about the
elbow: the wave (greeting), the teaching gesture and stroking the beard (contemplating). Turning about the elbow moves
the shoulder end too, so the upper arm slid about under the shawl and the hand seemed stuck on beside the body
(`before-elbow-moves-whole-arm.jpg`: columns are 0, 0.3 and 0.6 s).

Now `bent_arm()` in `tools/valluvar/draw_valluvar.py` draws the upper arm on its own and puts only the forearm and
hand in the motion group, whose origin is the elbow. Both strokes end round at the elbow, so the joint stays closed
at every angle. The timings and origins in `olai.css` and `motions.ts` didn't change.

The other moving arms already turn at the shoulder and stay joined: writing (`tv-stylus`), celebrating
(`tv-armsL/R`), walking (`tv-staff`, `tv-carry`). Hands that rest on the leaf, the lap or the seal don't move apart
from their arms, which breathe with the chest.

Checked on the canvas with every state paused at 0, 0.6, 1.2 and 1.8 s (`light-1..3.jpg`, `dark-1..3.jpg`, on the
Ivory and Midnight grounds), close-ups of the three fixed poses (`after-*.png`), and the app's own Skia drawing of the
wave on the opening screen (`app-splash-light.jpg`, `app-splash-dark.png`).
