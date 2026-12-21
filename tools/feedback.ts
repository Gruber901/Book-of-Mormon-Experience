// Prints the user's own messages from this project's Claude Code sessions, oldest first, for /vision-update.
//   npx tsx tools/feedback.ts [since]   since: an ISO date; default the last date in docs/vision.md's ledger
// Only typed messages: tool results, system notes and slash-command expansions are left out.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const DIR = join(homedir(), '.claude', 'projects', ROOT.replace(/[:\\/_.]/g, '-'));
const ledger = [...readFileSync(join(ROOT, 'docs', 'vision.md'), 'utf8').matchAll(/^\| (\d{4}-\d\d-\d\d(?:T[\d:.]+Z?)?) \|/gm)].map((m) => m[1]);
const since = process.argv[2] ?? ledger.at(-1) ?? '0000';

if (!existsSync(DIR)) throw new Error(`no sessions at ${DIR}`);
const out: { at: string; session: string; text: string }[] = [];
for (const f of readdirSync(DIR).filter((f) => f.endsWith('.jsonl'))) {
  for (const line of readFileSync(join(DIR, f), 'utf8').split('\n')) {
    if (!line.includes('"type":"user"')) continue;
    const e = JSON.parse(line);
    const text = typeof e.message?.content === 'string' ? e.message.content.trim() : '';
    if (!text || e.isSidechain || e.isMeta || e.isCompactSummary || text.startsWith('<') || text.startsWith('This session is being continued') || e.timestamp < since) continue;
    out.push({ at: e.timestamp, session: f.slice(0, 8), text });
  }
}
out.sort((a, b) => a.at.localeCompare(b.at));
for (const m of out) console.log(`## ${m.at.slice(0, 16)} (${m.session})\n${m.text}\n`);
console.log(`${out.length} message(s) since ${since}; newest ${out.at(-1)?.at ?? 'none'}`);
