// Parses the Project Gutenberg Book of Mormon (eBook #17) into:
//   content/scripture/verses.json    { "1ne.3.7": "And it came to pass that I, Nephi, said ..." }
//   content/scripture/chapters.json  { "1ne.3": 31 }   (verse counts, used to validate refs)
// Usage: npm run parse:scripture -- [input.txt]
//
// Source format: paragraphs separated by blank lines; verses start with "c:v " (e.g. "3:7 And ...").
// 4 Nephi's verses carry a book prefix ("4 Nephi 1:1"), and a few verses run on inside the previous
// paragraph ("... them. Alma 58:22 Now this ..."). Each unprefixed "1:1" starts the next book in order.
// The script checks every book, chapter and verse number is contiguous and fails loudly if not.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { BOOKS } from '../src/data/books';

const input = process.argv[2] ?? 'book_of_mormon.txt';
const raw = readFileSync(input, 'utf8').replace(/\r\n/g, '\n');

const start = raw.indexOf('*** START OF THE PROJECT GUTENBERG');
const end = raw.indexOf('*** END OF THE PROJECT GUTENBERG');
if (start < 0 || end < 0) throw new Error('Gutenberg start/end markers not found: is this eBook #17?');
const body = raw.slice(raw.indexOf('\n', start) + 1, end);

// Book-name prefixes as they appear in the text, mapped to book ids.
const PREFIX: Record<string, string> = {};
for (const b of BOOKS) {
  PREFIX[b.name.toLowerCase()] = b.id;
  for (const a of b.aliases) PREFIX[a] = b.id;
}

// A verse marker: optional book name, then chapter:verse, then a space. Must start a paragraph or follow whitespace.
const MARKER = /(?:^|(?<=\s))(?:((?:[1-4] )?[A-Z][a-z]+(?: of Mormon)?) )?(\d{1,2}):(\d{1,3}) /g;

const sequential = BOOKS.filter((b) => b.id !== '4ne'); // 4 Nephi is always prefixed
let seqIndex = -1;
let book: string | null = null;
const verses: Record<string, string> = {};
const order: { book: string; ch: number; v: number }[] = [];
let openKey: string | null = null;

for (const para of body.split(/\n\s*\n/)) {
  const text = para.replace(/\s*\n\s*/g, ' ').trim();
  if (!text) continue;
  const matches = [...text.matchAll(MARKER)];
  if (!matches.length) {
    openKey = null; // heading, book intro or chapter summary: ends the current verse
    continue;
  }
  // Text before the first marker continues the open verse (if any).
  const lead = text.slice(0, matches[0].index).trim();
  if (lead && openKey) verses[openKey] += ' ' + lead;
  else if (lead && !openKey && matches[0].index! > 0 && !matches[0][1]) {
    // A paragraph that starts with prose and then a bare marker; prose is a heading, ignore it.
  }

  matches.forEach((m, i) => {
    const [, prefix, chS, vS] = m;
    const ch = Number(chS);
    const v = Number(vS);
    if (prefix) {
      const id = PREFIX[prefix.toLowerCase()];
      if (!id) throw new Error(`Unknown book prefix "${prefix}" before ${ch}:${v}`);
      if (id !== '4ne' && id !== book) throw new Error(`Prefix "${prefix} ${ch}:${v}" found while in book ${book}`);
      book = id;
      if (id === '4ne') seqIndex = sequential.findIndex((b) => b.id === 'morm') - 1; // next "1:1" is Mormon
    } else if (ch === 1 && v === 1) {
      seqIndex++;
      book = sequential[seqIndex]?.id ?? null;
      if (!book) throw new Error('More "1:1" markers than books');
    }
    if (!book) throw new Error(`Verse ${ch}:${v} found before the first book`);

    const from = m.index! + m[0].length;
    const to = i + 1 < matches.length ? matches[i + 1].index! : text.length;
    const key = `${book}.${ch}.${v}`;
    if (verses[key] !== undefined) throw new Error(`Duplicate verse ${key}`);
    verses[key] = text.slice(from, to).trim();
    order.push({ book, ch, v });
    openKey = key;
  });
}

// ---- validate structure ----
const problems: string[] = [];
const chapters: Record<string, number> = {};
for (const b of BOOKS) {
  const own = order.filter((o) => o.book === b.id);
  const chNums = [...new Set(own.map((o) => o.ch))];
  if (chNums.length !== b.chapters || chNums.some((c, i) => c !== i + 1)) {
    problems.push(`${b.name}: expected chapters 1–${b.chapters}, found ${chNums.join(',')}`);
  }
  for (const c of chNums) {
    const vs = own.filter((o) => o.ch === c).map((o) => o.v);
    vs.forEach((v, i) => {
      if (v !== i + 1) problems.push(`${b.name} ${c}: verse ${v} out of sequence (expected ${i + 1})`);
    });
    chapters[`${b.id}.${c}`] = vs.length;
  }
}
const empty = Object.entries(verses).filter(([, t]) => t.length < 3).map(([k]) => k);
if (empty.length) problems.push(`Empty verses: ${empty.join(', ')}`);

if (problems.length) {
  console.error(`Scripture parse failed:\n  - ${problems.slice(0, 40).join('\n  - ')}`);
  process.exit(1);
}

mkdirSync('content/scripture', { recursive: true });
writeFileSync('content/scripture/verses.json', JSON.stringify(verses, null, 0));
writeFileSync('content/scripture/chapters.json', JSON.stringify(chapters, null, 2));
console.log(`Parsed ${order.length} verses in ${Object.keys(chapters).length} chapters across ${BOOKS.length} books.`);
