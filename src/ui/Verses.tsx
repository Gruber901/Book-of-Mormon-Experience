// Scripture text for a list of refs, loaded from the per-book files (public/data/scripture/).
import { use, useMemo } from 'react';
import { expandRef, formatRef, parseRef, spanLabel } from '../data/refs';
import { loadBook } from '../data/content';
import { BOOK_BY_ID } from '../data/books';

let counts: Promise<Record<string, number>> | null = null;
const loadCounts = () => (counts ??= fetch('/data/scripture/chapters.json').then((r) => r.json()));

/** Verse keys for refs, in order, without repeats. */
export function useVerseKeys(refs: readonly string[]): string[] {
  const c = use(loadCounts());
  return useMemo(() => [...new Set(refs.flatMap((r) => expandRef(r, c)))], [refs, c]);
}

/** The chapters a list of refs covers, e.g. "1 Nephi 8–15" or "1 Nephi 17:1–18:4". */
export function Span({ refs }: { refs: readonly string[] }) {
  const c = use(loadCounts());
  return <span className="span">{spanLabel(refs, c)}</span>;
}

function BookVerses({ book, keys, highlight }: { book: string; keys: string[]; highlight: Set<string> }) {
  const verses = use(loadBook(book));
  let lastChapter = '';
  return (
    <>
      {keys.map((k) => {
        const [, ch, v] = k.split('.');
        const head = ch !== lastChapter ? `${BOOK_BY_ID.get(book)?.name} ${ch}` : null;
        lastChapter = ch;
        return (
          <div key={k}>
            {head && <h4 className="verse-chapter">{head}</h4>}
            <p className={highlight.has(k) ? 'verse key' : 'verse'}>
              <sup>{v}</sup> {verses[k]}
            </p>
          </div>
        );
      })}
    </>
  );
}

/** The verses of the refs; `highlight` refs are marked (teaching key verses). */
export function Verses({ refs, highlight = [] }: { refs: readonly string[]; highlight?: readonly string[] }) {
  const keys = useVerseKeys(refs);
  const hl = new Set(useVerseKeys(highlight));
  const byBook: [string, string[]][] = [];
  for (const k of keys) {
    const book = k.split('.')[0];
    const last = byBook[byBook.length - 1];
    if (last && last[0] === book) last[1].push(k);
    else byBook.push([book, [k]]);
  }
  return (
    <div className="verses" aria-label={`Text of ${refs.map((r) => formatRef(r)).join(', ')}`}>
      {byBook.map(([book, ks]) => (
        <BookVerses key={book + ks[0]} book={book} keys={ks} highlight={hl} />
      ))}
    </div>
  );
}

export function RefList({ refs }: { refs: readonly string[] }) {
  return (
    <span className="refs">
      {refs.map((r) => (
        <span key={r} className="ref" title={formatRef(r, 'full')}>
          {formatRef(r)}
        </span>
      ))}
    </span>
  );
}

export const bookOf = (ref: string) => parseRef(ref).book;
