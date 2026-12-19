// Canonical scripture refs, used everywhere in content:
//   "1ne.3"         whole chapter
//   "1ne.3.7"       one verse
//   "1ne.3.7-15"    verse range in one chapter
//   "1ne.3.29-4.3"  range across chapters
import { BOOK_BY_ID } from './books';

export interface ParsedRef {
  book: string;
  startChapter: number;
  startVerse: number | null; // null = whole chapter(s)
  endChapter: number;
  endVerse: number | null;
}

/** Verses per chapter, keyed "book.chapter" (e.g. "1ne.3" -> 31). Produced by the scripture parser. */
export type ChapterVerseCounts = Readonly<Record<string, number>>;

const REF_RE = /^([a-z0-9]+)\.(\d+)(?:\.(\d+))?(?:-(\d+)(?:\.(\d+))?)?$/;

export class RefError extends Error {}

export function parseRef(ref: string): ParsedRef {
  const m = REF_RE.exec(ref.trim());
  if (!m) throw new RefError(`Malformed scripture ref "${ref}"`);
  const [, book, c1, v1, a, b] = m;
  const info = BOOK_BY_ID.get(book);
  if (!info) throw new RefError(`Unknown book "${book}" in ref "${ref}"`);

  const startChapter = Number(c1);
  const startVerse = v1 === undefined ? null : Number(v1);
  let endChapter = startChapter;
  let endVerse = startVerse;

  if (a !== undefined) {
    if (startVerse === null) {
      // "alma.43-44": chapter range
      if (b !== undefined) throw new RefError(`Ref "${ref}" mixes a chapter start with a verse end`);
      endChapter = Number(a);
    } else if (b !== undefined) {
      endChapter = Number(a);
      endVerse = Number(b);
    } else {
      endVerse = Number(a);
    }
  }

  for (const ch of [startChapter, endChapter]) {
    if (ch < 1 || ch > info.chapters) {
      throw new RefError(`Ref "${ref}": ${info.name} has ${info.chapters} chapters, not ${ch}`);
    }
  }
  if (startVerse === 0 || endVerse === 0) throw new RefError(`Ref "${ref}": verses start at 1`);
  if (
    endChapter < startChapter ||
    (endChapter === startChapter && startVerse !== null && endVerse !== null && endVerse < startVerse)
  ) {
    throw new RefError(`Ref "${ref}" ends before it starts`);
  }
  return { book, startChapter, startVerse, endChapter, endVerse };
}

/** Expands a ref into verse keys ("1ne.3.7"). Needs verse counts to resolve whole chapters and cross-chapter ranges. */
export function expandRef(ref: string, counts: ChapterVerseCounts): string[] {
  const r = parseRef(ref);
  const keys: string[] = [];
  for (let ch = r.startChapter; ch <= r.endChapter; ch++) {
    const total = counts[`${r.book}.${ch}`];
    if (total === undefined) throw new RefError(`No verse count for ${r.book}.${ch} (ref "${ref}")`);
    const from = ch === r.startChapter && r.startVerse !== null ? r.startVerse : 1;
    const to = ch === r.endChapter && r.endVerse !== null ? r.endVerse : total;
    if (to > total) throw new RefError(`Ref "${ref}": ${r.book} ${ch} has only ${total} verses`);
    for (let v = from; v <= to; v++) keys.push(`${r.book}.${ch}.${v}`);
  }
  return keys;
}

/**
 * The span a list of refs covers, one label per book in order: "1 Nephi 8–15" when it starts and ends on
 * whole chapters, else "1 Nephi 17:1–18:4" (counts fill in the last verse of a whole end chapter).
 */
export function spanLabel(refs: readonly string[], counts: ChapterVerseCounts, style: 'abbr' | 'full' = 'full'): string {
  const byBook = new Map<string, { s: [number, number | null]; e: [number, number | null] }>();
  const before = (a: [number, number | null], b: [number, number | null]) => a[0] < b[0] || (a[0] === b[0] && (a[1] ?? 0) < (b[1] ?? 0));
  const after = (a: [number, number | null], b: [number, number | null]) => a[0] > b[0] || (a[0] === b[0] && (a[1] ?? Infinity) > (b[1] ?? Infinity));
  for (const ref of refs) {
    const r = parseRef(ref);
    const s: [number, number | null] = [r.startChapter, r.startVerse];
    const e: [number, number | null] = [r.endChapter, r.endVerse];
    const cur = byBook.get(r.book);
    if (!cur) byBook.set(r.book, { s, e });
    else {
      if (before(s, cur.s)) cur.s = s;
      if (after(e, cur.e)) cur.e = e;
    }
  }
  return [...byBook]
    .map(([book, { s, e }]) => {
      const total = (ch: number) => counts[`${book}.${ch}`];
      // A range that starts at verse 1 and ends on a chapter's last verse is whole chapters.
      const whole = (s[1] === null || s[1] === 1) && (e[1] === null || e[1] === total(e[0]));
      const body = whole ? `${s[0]}–${e[0]}` : `${s[0]}:${s[1] ?? 1}–${e[0]}:${e[1] ?? total(e[0])}`;
      return formatRef(`${book}.${body.replace(/:/g, '.').replace('–', '-')}`, style);
    })
    .join('; ');
}

/** Human label, e.g. "1 Ne. 3:7–15", "Alma 43–44", "1 Ne. 3:29–4:3". */
export function formatRef(ref: string, style: 'abbr' | 'full' = 'abbr'): string {
  const r = parseRef(ref);
  const info = BOOK_BY_ID.get(r.book)!;
  const name = style === 'abbr' ? info.abbr : info.name;
  const start = r.startVerse === null ? `${r.startChapter}` : `${r.startChapter}:${r.startVerse}`;
  if (r.startChapter === r.endChapter) {
    if (r.startVerse === r.endVerse) return `${name} ${start}`;
    return `${name} ${start}–${r.endVerse}`;
  }
  const end = r.endVerse === null ? `${r.endChapter}` : `${r.endChapter}:${r.endVerse}`;
  return `${name} ${start}–${end}`;
}
