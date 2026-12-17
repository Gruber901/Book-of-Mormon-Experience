// Checks that every quotation in content summaries ("...") appears word for word in the scripture text.
// Ellipses inside a quote split it into parts that are checked separately. Run: npx tsx tools/check-quotes.ts
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const verses: Record<string, string> = JSON.parse(readFileSync('content/scripture/verses.json', 'utf8'));
const text = norm(Object.values(verses).join(' '));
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
console.log(bad ? `${bad} quotation(s) not found in the text` : 'All quotations found in the text.');
process.exit(bad ? 1 : 0);
