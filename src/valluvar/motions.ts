// Valluvar's motions, mirrored from the `.tv` rules in docs/canvas/project/olai.css. Keep the two in step.
// The pose functions run on the UI thread (they are worklets), so they use only plain data.
//
// One rhythm for the whole figure: every loop lasts 0.6, 1.2, 2.4, 4.8 or 9.6 s (resting 6.4 s), so the parts meet
// again at the start of each cycle and he loops without a seam. The head turns about the neck and sits inside the
// breathing chest, so it rises with each breath instead of sliding over it. Movements are small and eased like a
// sine: he reads, writes and listens; he doesn't bob.

export type Key = { at: number; rot: number; tx: number; ty: number; sx: number; sy: number; skew: number; alpha: number };

const K = (at: number, p: Partial<Omit<Key, 'at'>> = {}): Key => ({ at, rot: 0, tx: 0, ty: 0, sx: 1, sy: 1, skew: 0, alpha: 1, ...p });

/** A cubic-bezier easing as [x1, y1, x2, y2]. */
export type Easing = [number, number, number, number];
/** Sine-like in and out: the default for every loop. */
const SINE: Easing = [0.37, 0, 0.63, 1];
const EASE_OUT: Easing = [0.2, 0.6, 0.3, 1];

export type Motion = {
  keys: Key[];
  duration: number;
  /** The CSS function order, for example "RT" for rotate() then translateY(). */
  order: string;
  /** Null means the group's own centre (CSS transform-box: fill-box). */
  origin: [number, number] | null;
  easing: Easing;
  phase: number;
  alternate: boolean;
  iterations: number;
};

const M = (keys: Key[], duration: number, order: string, origin: [number, number] | null, more: Partial<Motion> = {}): Motion => ({
  keys,
  duration,
  order,
  origin,
  easing: SINE,
  phase: 0,
  alternate: false,
  iterations: 0,
  ...more,
});

/** A there-and-back loop: [rest] at 0 and 1, [mid] at the half. */
const loop = (mid: Partial<Key>, rest: Partial<Key> = {}) => [K(0, rest), K(0.5, mid), K(1, rest)];

/** Motions that play twice and settle when the moment is a one-off (a new seal). */
export const ONCE = ['tv-bounce', 'tv-confetti', 'tv-armsL', 'tv-armsR'];

const NECK: [number, number] = [120, 96];
const L_SHOULDER: [number, number] = [86, 106];
const R_SHOULDER: [number, number] = [154, 106];

const heads: Record<string, Motion> = {
  // Reading along the line and back.
  'h-read': M(loop({ rot: 1.8, ty: 0.6 }, { rot: -1.5 }), 4800, 'RT', NECK),
  'h-write': M(loop({ rot: 1.4, ty: 0.8 }), 2400, 'RT', NECK),
  'h-think': M(loop({ rot: 3, ty: -1 }), 4800, 'RT', NECK),
  'h-teach': M(loop({ rot: -1.5, ty: 0.6 }, { rot: 1.5 }), 2400, 'RT', NECK),
  // A small nod as he takes in what he hears, then back.
  'h-listen': M([K(0), K(0.35, { rot: 2, ty: 1.2 }), K(0.7, { rot: -0.5 }), K(1)], 4800, 'RT', NECK),
  'h-greet': M(loop({ rot: 2.5, ty: 0.4 }), 2400, 'RT', NECK),
  'h-rest': M(loop({ rot: -1.2, ty: 1.4 }), 6400, 'RT', NECK),
  'h-cheer': M(loop({ rot: 2 }, { rot: -2 }), 2400, 'RT', NECK),
  'h-walk': M(loop({ rot: -0.8 }, { rot: 0.8 }), 2400, 'RT', NECK),
  'h-present': M(loop({ rot: 1.5, ty: 0.5 }), 4800, 'RT', NECK),
  'h-award': M(loop({ rot: 1.5 }, { rot: -1.5 }), 2400, 'RT', NECK),
};
const nod = M([K(0), K(0.45, { rot: 6, ty: 3 }), K(1)], 600, 'RT', NECK, { iterations: 2 });

const breath = M(loop({ ty: -1.2, sy: 1.012 }), 4800, 'TS', [120, 160]);
const twinkle = M(loop({ sx: 1.1, sy: 1.1, rot: 10 }, { sx: 0.9, sy: 0.9, alpha: 0.6 }), 4800, 'SR', null);
const dot = M([K(0, { alpha: 0.25 }), K(0.2), K(0.6), K(0.8, { alpha: 0.25 }), K(1, { alpha: 0.25 })], 2400, 'S', null);
const hear = M([K(0, { tx: 4, alpha: 0 }), K(0.3, { alpha: 0.9 }), K(1, { tx: -4, alpha: 0 })], 2400, 'T', [0, 0]);
const STRIDE = 2400;

const table: Record<string, Motion> = {
  'tv-breath': breath,
  'tv-breathS': { ...breath, origin: [120, 130] },
  // A blink a third of the way in, a double blink near the end: about 100 ms each way.
  'tv-blink': M(
    [K(0), K(0.29), K(0.3, { sy: 0.1 }), K(0.31), K(0.79), K(0.8, { sy: 0.1 }), K(0.81), K(0.83), K(0.84, { sy: 0.1 }), K(0.85), K(1)],
    9600,
    'S',
    [120, 58],
  ),
  // The brows lift once a cycle, as when a thought lands.
  'tv-brow': M([K(0), K(0.64), K(0.74, { ty: -1.8 }), K(0.86), K(1)], 4800, 'T', [120, 50]),
  // Speech in phrases: a few syllables, then a pause.
  'tv-chant': M(
    [0.4, 1.1, 0.5, 1, 0.4, 1.1, 0.6, 0.4, 0.4].map((sy, i) => K([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 1][i], { sy })),
    2400,
    'S',
    [120, 78.5],
  ),
  // Writing: the arm turns at the shoulder in short strokes along the leaf, then returns for the next line.
  'tv-stylus': M(
    [0, -2.2, -1.2, -4.6, -3.4, -7, -6, 0].map((rot, i) => K([0, 0.14, 0.28, 0.42, 0.56, 0.72, 0.86, 1][i], { rot })),
    2400,
    'R',
    L_SHOULDER,
  ),
  // Stroking the beard: the forearm turns at the elbow.
  'tv-stroke': M(loop({ rot: 5 }), 2400, 'R', [164, 136]),
  'tv-teach': M(loop({ rot: -7 }), 2400, 'R', [174, 128]),
  'tv-wave': M([K(0, { rot: -10 }), K(1, { rot: 12 })], 600, 'R', [176, 96], { alternate: true }),
  'tv-armsL': M(loop({ rot: -6 }), 1200, 'R', L_SHOULDER),
  'tv-armsR': M(loop({ rot: 6 }), 1200, 'R', R_SHOULDER),
  'tv-bounce': M([K(0), K(0.25, { ty: -5 }), K(0.5, { sx: 1.02, sy: 0.98 }), K(0.62), K(1)], 1200, 'TS', [120, 192]),
  'tv-confetti': { ...twinkle, duration: 2400 },
  'tv-twinkle': twinkle,
  'tv-cloud': M(loop({ ty: -2, sx: 1.03, sy: 1.03 }), 4800, 'TS', null),
  'tv-dot1': dot,
  'tv-dot2': { ...dot, phase: 2400 - 300 },
  'tv-dot3': { ...dot, phase: 2400 - 600 },
  'tv-hear': hear,
  'tv-tamil': M(loop({ ty: -4 }, { alpha: 0.8 }), 4800, 'T', [0, 0]),
  'tv-shimmer': M([K(0, { tx: -45, alpha: 0 }), K(0.5, { alpha: 0.9 }), K(1, { tx: 45, alpha: 0 })], 2400, 'T', [0, 0]),
  'tv-burst': M([K(0, { sx: 0.7, sy: 0.7, alpha: 0.8 }), K(1, { sx: 2, sy: 2, alpha: 0 })], 2400, 'S', [120, 126], { easing: EASE_OUT }),
  // Walking, seen from the front: the body rises over each passing foot and leans a little onto it.
  'tv-walk': M([K(0), K(0.25, { ty: -2, rot: 0.8 }), K(0.5), K(0.75, { ty: -2, rot: -0.8 }), K(1)], STRIDE, 'TR', [120, 196]),
  'tv-footL': M([K(0), K(0.1), K(0.25, { ty: -4, rot: -6 }), K(0.4), K(1)], STRIDE, 'TR', [92, 192]),
  'tv-footR': M([K(0), K(0.6), K(0.75, { ty: -4, rot: 6 }), K(0.9), K(1)], STRIDE, 'TR', [148, 192]),
  'tv-hem': M(loop({ skew: 1.5 }, { skew: -1.5 }), STRIDE, 'K', [120, 128]),
  'tv-staff': M(loop({ rot: -2 }, { rot: 2 }), STRIDE, 'R', [154, 92]),
  'tv-carry': M(loop({ rot: 3 }, { rot: -3 }), STRIDE, 'R', [86, 92]),
};

/** Duration classes from the canvas (d48 = 4.8 s on a head or bun, b24 = 2.4 s on a breath). */
function durationClass(classes: string[], prefix: string): number | null {
  const c = classes.find((x) => x.length === 3 && x[0] === prefix && /\d\d/.test(x.slice(1)));
  return c ? Number(c.slice(1)) * 100 : null;
}

export type Opts = { face: { eyes: string; mouth: string; focused: boolean }; typing: boolean; nod: boolean };

/** The bun sways behind the head's turn, 0.3 s late, on the head's own period. */
const BUN_LAG = 300;

export function pickMotion(classes: string[], o: Opts): Motion | null {
  if (classes.includes('tv-head')) {
    if (o.nod) return nod;
    const name = Object.keys(heads).find((h) => classes.includes(h));
    if (!name) return null;
    const d = durationClass(classes, 'd');
    return d ? { ...heads[name], duration: d } : heads[name];
  }
  if (classes.includes('tv-bun')) {
    const d = durationClass(classes, 'd') ?? 4800;
    return M(loop({ rot: 1.2 }, { rot: -1.2 }), d, 'R', [120, 38], { phase: d - BUN_LAG });
  }
  const name = classes.find((x) => table[x]);
  if (!name) return null;
  const base = table[name];
  switch (name) {
    case 'tv-breath':
    case 'tv-breathS': {
      const d = durationClass(classes, 'b');
      return d ? { ...base, duration: d } : base;
    }
    case 'tv-brow':
      return o.face.focused ? { ...base, keys: [K(0, { ty: 1 }), K(1, { ty: 1 })] } : base;
    case 'tv-stylus':
      return o.typing ? { ...base, duration: 1200 } : base;
    case 'tv-burst':
      return classes.includes('b2') ? { ...base, phase: 1200 } : base;
    case 'tv-hear':
      return classes.includes('h2') ? { ...base, phase: 2400 - 800 } : base;
    default:
      return base;
  }
}

// --- worklets: sampling a motion at a moment ---

function bezier(e: Easing, x: number): number {
  'worklet';
  const [x1, y1, x2, y2] = e;
  if (x1 === y1 && x2 === y2) return x;
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 20; i++) {
    const cx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
    if (Math.abs(cx - x) < 1e-4) break;
    if (cx < x) lo = t;
    else hi = t;
    t = (lo + hi) / 2;
  }
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
}

/** The pose at [t] ms as [rot, tx, ty, sx, sy, skew, alpha]. [settle] stops it after two plays, at its first frame. */
export function poseAt(m: Motion, t: number, settle: boolean): number[] {
  'worklet';
  const plays = settle ? 2 : m.iterations;
  const cycle = m.alternate ? m.duration * 2 : m.duration;
  const keys = m.keys;
  let p: number;
  if (plays > 0 && t >= plays * cycle) p = 0;
  else {
    p = ((t + m.phase) % cycle) / m.duration;
    if (m.alternate && p > 1) p = 2 - p;
  }
  let i = 0;
  for (let j = 0; j < keys.length; j++) if (keys[j].at <= p) i = j;
  if (i > keys.length - 2) i = keys.length - 2;
  const a = keys[i];
  const b = keys[i + 1];
  const span = b.at - a.at;
  const e = span > 0 ? bezier(m.easing, Math.min(1, Math.max(0, (p - a.at) / span))) : 1;
  const l = (x: number, y: number) => x + (y - x) * e;
  return [l(a.rot, b.rot), l(a.tx, b.tx), l(a.ty, b.ty), l(a.sx, b.sx), l(a.sy, b.sy), l(a.skew, b.skew), l(a.alpha, b.alpha)];
}

/** Affine matrices in SVG order [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f. */
export function mul(m: number[], n: number[]): number[] {
  'worklet';
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

export function poseMatrix(order: string, pose: number[], ox: number, oy: number): number[] {
  'worklet';
  let m = [1, 0, 0, 1, ox, oy];
  for (let i = 0; i < order.length; i++) {
    const op = order[i];
    if (op === 'T') m = mul(m, [1, 0, 0, 1, pose[1], pose[2]]);
    else if (op === 'R') {
      const r = (pose[0] * Math.PI) / 180;
      m = mul(m, [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]);
    } else if (op === 'S') m = mul(m, [pose[3], 0, 0, pose[4], 0, 0]);
    else if (op === 'K') m = mul(m, [1, 0, Math.tan((pose[5] * Math.PI) / 180), 1, 0, 0]);
  }
  return mul(m, [1, 0, 0, 1, -ox, -oy]);
}
