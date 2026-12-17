// Derived step data: the two orderings of the scrubber steps (storyboard §3), flashback banners and
// chapter coverage. Pure functions, used by the content build and by tests.
import { BOOKS, BOOK_BY_ID } from './books';
import { parseRef } from './refs';
import type { Year } from './time';

/** The fields of a step these functions need (moments and chronicle cards both have them). */
export interface StepLike {
  id: string;
  title: string;
  year: Year;
  order: number;
  refs: string[];
  flashback?: string;
}

const BOOK_INDEX = new Map(BOOKS.map((b, i) => [b.id, i]));

/** Years between two dates, positive if b is later. There is no year 0, so 1 BC → AD 1 is one year. */
export function yearsBetween(a: Year, b: Year): number {
  let d = b - a;
  if (a < 0 && b > 0) d -= 1;
  if (a > 0 && b < 0) d += 1;
  return d;
}

/** Sort key for a ref: [book, chapter, verse]. Whole-chapter refs sort at verse 0. */
export function refSortKey(ref: string): [number, number, number] {
  const r = parseRef(ref);
  return [BOOK_INDEX.get(r.book)!, r.startChapter, r.startVerse ?? 0];
}

function cmpTuple(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** True chronology: (year, order), then id for a stable result. This is the scrubber's order. */
export function chronologicalOrder<T extends StepLike>(steps: readonly T[]): T[] {
  return [...steps].sort((a, b) => a.year - b.year || a.order - b.order || a.id.localeCompare(b.id));
}

/** The order the book tells them, from each step's first ref; ties fall back to chronology. */
export function readingOrder<T extends StepLike>(steps: readonly T[]): T[] {
  return [...steps].sort(
    (a, b) =>
      cmpTuple(refSortKey(a.refs[0]), refSortKey(b.refs[0])) || a.year - b.year || a.order - b.order || a.id.localeCompare(b.id),
  );
}

/** "about 80 years", rounded the way a reader would say it. */
export function roughYears(n: number): string {
  if (n === 1) return '1 year';
  if (n < 20) return `${n} years`;
  const step = n < 200 ? 10 : n < 1000 ? 50 : 100;
  const r = Math.round(n / step) * step;
  return r === n ? `${n} years` : `about ${r.toLocaleString('en-US')} years`;
}

/** Banners only for jumps a reader would notice; small forward steps are just the story moving on. */
export const FORWARD_JUMP_YEARS = 50;
/** A one-year step back is just two threads of the same season; it gets a banner only if the step authors one. */
export const MIN_FLASHBACK_YEARS = 2;

/**
 * Walks reading order and labels every jump back in time of 2+ years ("Flashback: 80 years earlier") and every big jump
 * forward ("Forward about 500 years"). Returns step id → banner text, for the step you arrive at.
 */
export function flashbackBanners(stepsInReadingOrder: readonly StepLike[]): Map<string, string> {
  const out = new Map<string, string>();
  for (let i = 1; i < stepsInReadingOrder.length; i++) {
    const prev = stepsInReadingOrder[i - 1];
    const cur = stepsInReadingOrder[i];
    const d = yearsBetween(prev.year, cur.year);
    let text: string | null = null;
    if (d < 0 && (-d >= MIN_FLASHBACK_YEARS || cur.flashback)) text = `Flashback: ${roughYears(-d)} earlier`;
    else if (d >= FORWARD_JUMP_YEARS) text = `Forward ${roughYears(d)}`;
    if (text) out.set(cur.id, cur.flashback ?? `${text}: ${cur.title}`);
  }
  return out;
}

/** Every chapter of the book ("alma.32") that no step's refs touch. */
export function uncoveredChapters(steps: readonly { refs: string[] }[]): string[] {
  const covered = new Set<string>();
  for (const s of steps) {
    for (const ref of s.refs) {
      const r = parseRef(ref);
      for (let c = r.startChapter; c <= r.endChapter; c++) covered.add(`${r.book}.${c}`);
    }
  }
  const missing: string[] = [];
  for (const b of BOOKS) for (let c = 1; c <= b.chapters; c++) if (!covered.has(`${b.id}.${c}`)) missing.push(`${b.id}.${c}`);
  return missing;
}

/** "Alma 32" for "alma.32". */
export function chapterLabel(key: string): string {
  const [book, ch] = key.split('.');
  return `${BOOK_BY_ID.get(book)?.name ?? book} ${ch}`;
}
