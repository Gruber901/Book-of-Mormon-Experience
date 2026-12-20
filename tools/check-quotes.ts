// Checks that every quotation in content summaries ("...") appears word for word in the scripture text.
// Ellipses inside a quote split it into parts that are checked separately. A beat's caption must also come from
// that beat's own verses (its refs), so the words shown match the scene. Run: npx tsx tools/check-quotes.ts
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { expandRef } from '../src/data/refs';

const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const verses: Record<string, string> = JSON.parse(readFileSync('content/scripture/verses.json', 'utf8'));
const text = norm(Object.values(verses).join(' '));
const counts: Record<string, number> = JSON.parse(readFileSync('content/scripture/chapters.json', 'utf8'));
const quotes = (s: string) => [...s.matchAll(/"([^"]+)"/g)].flatMap((m) => m[1].split(/\.\.\.|…/)).filter((p) => norm(p).split(' ').length >= 3);
const files: string[] = [];
const walk = (d: string) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.yaml')) files.push(p); });
walk('content');
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
let bad = 0;
for (const f of files) {
  for (const s of strings(parse(readFileSync(f, 'utf8')))) {
    for (const m of s.matchAll(/"([^"]+)"/g)) {
      for (const part of m[1].split(/\.\.\.|…/)) {
        const q = norm(part);
        if (q.split(' ').length >= 3 && !text.includes(q)) { bad++; console.log(`${f}: "${part.trim()}"`); }
      }
    }
  }
}
// Beat captions come from the beat's own verses.
for (const f of files.filter((f) => /moments|portals/.test(f))) {
  const doc = parse(readFileSync(f, 'utf8')) as { beats?: { id: string; refs?: string[]; caption?: string }[] };
  for (const b of doc.beats ?? []) {
    if (!b.caption || !b.refs) continue;
    let own: string;
    try {
      own = norm(b.refs.flatMap((r) => expandRef(r, counts)).map((k) => verses[k]).join(' '));
    } catch {
      continue; // a bad ref is reported by the content build
    }
    for (const part of quotes(b.caption)) {
      if (text.includes(norm(part)) && !own.includes(norm(part))) { bad++; console.log(`${f}: beat ${b.id}: "${part.trim()}" is not in the beat's own verses`); }
    }
  }
}
console.log(bad ? `${bad} quotation(s) not found in the text` : 'All quotations found in the text.');
process.exit(bad ? 1 : 0);
