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
