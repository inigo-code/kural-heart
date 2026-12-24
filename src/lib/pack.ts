// The couplet pack, built by tools/content/build_pack.py. Kural text lives only there, never in code.

import raw from '../../assets/kural/pack.json';

export type Part = 'aram' | 'porul' | 'inbam';

export const PARTS: Record<Part, { ta: string; en: string }> = {
  aram: { ta: 'அறத்துப்பால்', en: 'Virtue' },
  porul: { ta: 'பொருட்பால்', en: 'Wealth' },
  inbam: { ta: 'காமத்துப்பால்', en: 'Love' },
};

export type Chapter = { n: number; ta: string; en: string; part: Part };

export type Kural = {
  n: number;
  /** Chapter number. */
  c: number;
  a: string;
  b: string;
  /** Aiyar's prose (1916). */
  en: string;
  /** Mu. Varadarasanar's Tamil explanation (Thirukkural Thelivurai, 1969); empty for the one couplet the scan lacks. */
  ta: string;
  /** Pope's verse, two lines, and the prose printed with it (1886). */
  pa: string;
  pb: string;
  pp: string;
  /** How the Tamil was verified: agree, voted or review. */
  check: string;
  /** A short note on living the couplet day to day, written for Kural Heart, where one has been written. */
  w?: Question;
};

export type Question = { en: string; ta: string };
export type Lens = 'mind' | 'speech' | 'action';

type PackJson = {
  chapters: Chapter[];
  kurals: Kural[];
  questions: {
    lens: Record<string, Question>;
    chapter: Record<string, Question>;
    /** Every chapter's three questions, one for each lens. */
    sets: Record<string, Record<Lens, Question>>;
    welcome: number[];
    moods: Record<string, number[]>;
    avoid: number[];
  };
};

const pack = raw as unknown as PackJson;

if (pack.kurals.length !== 1330 || pack.chapters.length !== 133) throw new Error('The couplet pack is incomplete');

export const KURALS: readonly Kural[] = pack.kurals;
export const CHAPTERS: readonly Chapter[] = pack.chapters;
export const LENS = pack.questions.lens;
export const WELCOME = pack.questions.welcome;
export const MOODS = pack.questions.moods;
export const AVOID = new Set(pack.questions.avoid);

export const kural = (n: number): Kural => KURALS[n - 1];
export const chapter = (n: number): Chapter => CHAPTERS[n - 1];
export const chapterOf = (k: Kural | number): Chapter => chapter(typeof k === 'number' ? kural(k).c : k.c);
export const partOf = (k: Kural | number): Part => chapterOf(k).part;

export const chapterKurals = (c: number): Kural[] => KURALS.slice((c - 1) * 10, c * 10);

/** The chapters that daily couplets come from (68 core and 22 selective, see PLAN.md). */
export const POOL_CHAPTERS: number[] = Object.keys(pack.questions.chapter).map(Number).sort((a, b) => a - b);

/** Every couplet in the pool chapters, in order. */
export const POOL: number[] = POOL_CHAPTERS.flatMap((c) => Array.from({ length: 10 }, (_, i) => (c - 1) * 10 + i + 1));

export const LENS_KEYS = ['mind', 'speech', 'action'] as const;

/** The chapter's question for a lens (0 Mind, 1 Speech, 2 Action); each chapter has its own three. */
export function questionFor(k: Kural | number, lens = 0): Question {
  const c = typeof k === 'number' ? kural(k).c : k.c;
  const key = LENS_KEYS[lens] ?? 'mind';
  return pack.questions.sets[String(c)]?.[key] ?? LENS[key];
}

/**
 * The question a saved page answered. Pages keep theirs since 1.0.7; older ones asked the chapter's Mind question
 * (or the shared one) or the shared Speech or Action question, so they still show what was asked.
 */
export function questionOfPage(e: { kural: number; lens: number; q?: Question }): Question {
  if (e.q) return e.q;
  const key = LENS_KEYS[e.lens] ?? 'mind';
  return key === 'mind' ? (pack.questions.chapter[String(kural(e.kural).c)] ?? LENS.mind) : LENS[key];
}

/** Everything a couplet can be found by, in lower case, built once on the first search. */
let index: string[] | null = null;

function searchIndex(): string[] {
  // Everyday words too: Mu. Va.'s modern Tamil, Pope's prose and the daily-life note find what the couplet's old words
  // wouldn't. A line break between them, so no word is found across two.
  index ??= KURALS.map((k) => {
    const ch = chapter(k.c);
    return [`${k.a} ${k.b}`, ch.ta, ch.en, k.en, `${k.pa} ${k.pb}`, k.ta, k.pp, k.w?.ta, k.w?.en].filter(Boolean).join('\n').toLowerCase();
  });
  return index;
}

/**
 * The couplets that match [query]: its number (first, then the chapter of that number), or every word of it anywhere
 * in the couplet, its chapter or its meanings.
 */
export function searchKurals(query: string): Kural[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...KURALS];
  if (words.length === 1 && /^\d+$/.test(words[0])) {
    const n = Number(words[0]);
    const own = n >= 1 && n <= KURALS.length ? [kural(n)] : [];
    return [...own, ...(n >= 1 && n <= CHAPTERS.length ? chapterKurals(n).filter((k) => k.n !== n) : [])];
  }
  const all = searchIndex();
  return KURALS.filter((_, i) => words.every((w) => all[i].includes(w)));
}

/** The English the person chose to read under a couplet. */
export function english(k: Kural, t: 'aiyar' | 'pope' | 'popeprose'): string {
  if (t === 'pope') return `${k.pa}\n${k.pb}`;
  if (t === 'popeprose') return k.pp;
  return k.en;
}

