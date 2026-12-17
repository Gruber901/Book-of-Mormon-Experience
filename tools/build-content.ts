// Validates everything under content/ and compiles it into JSON bundles the app loads:
//   public/data/index.json          eras, locations, characters, objects, events, journeys, scene summaries
//   public/data/scenes/<id>.json    full scene (elements), loaded lazily when you zoom in
// Fails with a list of every problem (file + field) instead of stopping at the first.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';
import { expandRef, type ChapterVerseCounts } from '../src/data/refs';
import * as S from '../src/data/schema';

const ROOT = process.cwd();
const CONTENT = join(ROOT, 'content');
const OUT = join(ROOT, 'public', 'data');
const COUNTS_FILE = join(CONTENT, 'scripture', 'chapters.json');

const errors: string[] = [];
const warnings: string[] = [];
const rel = (p: string) => relative(ROOT, p).replaceAll('\\', '/');

function readYaml(file: string): unknown {
  try {
    return parseYaml(readFileSync(file, 'utf8'));
  } catch (e) {
    errors.push(`${rel(file)}: YAML error: ${(e as Error).message}`);
    return undefined;
  }
}

function validate<T extends z.ZodType>(schema: T, data: unknown, file: string): z.infer<T> | undefined {
  const res = schema.safeParse(data);
  if (res.success) return res.data;
  for (const issue of res.error.issues) {
    errors.push(`${rel(file)}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }
  return undefined;
}

function loadDir<T extends z.ZodType<{ id: string }>>(dir: string, schema: T): { item: z.infer<T>; file: string }[] {
  const full = join(CONTENT, dir);
  if (!existsSync(full)) return [];
  const out: { item: z.infer<T>; file: string }[] = [];
  for (const name of readdirSync(full).sort()) {
    if (!/\.ya?ml$/.test(name)) continue;
    const file = join(full, name);
    const item = validate(schema, readYaml(file), file);
    if (!item) continue;
    const expected = name.replace(/\.ya?ml$/, '');
    if (item.id !== expected) {
      errors.push(`${rel(file)}: id "${item.id}" must match the file name "${expected}"`);
    }
    out.push({ item, file });
  }
  return out;
}

// ---- load ----
const erasFile = join(CONTENT, 'eras.yaml');
const eras = validate(S.Eras, readYaml(erasFile), erasFile) ?? [];
const locations = loadDir('locations', S.Location);
const characters = loadDir('characters', S.Character);
const objects = loadDir('objects', S.Artifact);
const events = loadDir('events', S.Event);
const journeys = loadDir('journeys', S.Journey);
const scenes = loadDir('scenes', S.Scene);

// ---- cross-reference checks ----
const ids = {
  location: new Set(locations.map((x) => x.item.id)),
  character: new Set(characters.map((x) => x.item.id)),
  object: new Set(objects.map((x) => x.item.id)),
  scene: new Set(scenes.map((x) => x.item.id)),
};

// Entity ids must be unique across locations, characters and objects so a bare id is never ambiguous.
const seen = new Map<string, string>();
for (const { item, file } of [...locations, ...characters, ...objects]) {
  const prev = seen.get(item.id);
  if (prev) errors.push(`${rel(file)}: id "${item.id}" is already used by ${prev}`);
  else seen.set(item.id, rel(file));
}

function need(kind: keyof typeof ids, id: string, file: string, field: string) {
  if (!ids[kind].has(id)) errors.push(`${rel(file)}: ${field}: no ${kind} with id "${id}"`);
}

for (const { item, file } of characters) {
  item.relations.forEach((r, i) => need('character', r.id, file, `relations.${i}.id`));
}
for (const { item, file } of events) {
  need('location', item.locationId, file, 'locationId');
  item.participants.forEach((id, i) => need('character', id, file, `participants.${i}`));
  item.objects.forEach((id, i) => need('object', id, file, `objects.${i}`));
  if (item.sceneId) need('scene', item.sceneId, file, 'sceneId');
}
for (const { item, file } of journeys) {
  item.travelers.forEach((id, i) => need('character', id, file, `travelers.${i}`));
  if (item.vehicle) need('object', item.vehicle, file, 'vehicle');
  item.waypoints.forEach((w, i) => {
    if (typeof w.at === 'string') need('location', w.at, file, `waypoints.${i}.at`);
    if (i > 0 && w.year < item.waypoints[i - 1].year) {
      errors.push(`${rel(file)}: waypoints.${i}.year goes backwards in time`);
    }
  });
}
for (const { item, file } of scenes) {
  item.elements.forEach((el, i) => {
    if (el.target.type !== 'prop') need(el.target.type, el.target.id, file, `elements.${i}.target.id`);
  });
  const elIds = new Set<string>();
  for (const el of item.elements) {
    if (elIds.has(el.id)) errors.push(`${rel(file)}: duplicate element id "${el.id}"`);
    elIds.add(el.id);
  }
}

// ---- scripture refs resolve to real verses ----
const counts: ChapterVerseCounts | null = existsSync(COUNTS_FILE)
  ? JSON.parse(readFileSync(COUNTS_FILE, 'utf8'))
  : null;
if (!counts) warnings.push('content/scripture/chapters.json not found: refs checked for format only, not verse counts');
else {
  const all: { refs: string[]; file: string }[] = [
    ...[...locations, ...characters, ...objects, ...events, ...journeys].map(({ item, file }) => ({ refs: item.refs, file })),
    ...locations.map(({ item, file }) => ({ refs: item.states.flatMap((s) => s.refs), file })),
  ];
  for (const { refs, file } of all) {
    for (const ref of refs) {
      try {
        expandRef(ref, counts);
      } catch (e) {
        errors.push(`${rel(file)}: ${(e as Error).message}`);
      }
    }
  }
}

// ---- report / write ----
for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length) {
  console.error(`\nContent build failed with ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'scenes'), { recursive: true });

const index = {
  eras,
  locations: locations.map((x) => x.item),
  characters: characters.map((x) => x.item),
  objects: objects.map((x) => x.item),
  events: events.map((x) => x.item),
  journeys: journeys.map((x) => x.item),
  scenes: scenes.map(({ item: { elements, ...summary } }) => ({ ...summary, elementCount: elements.length })),
};
writeFileSync(join(OUT, 'index.json'), JSON.stringify(index));
for (const { item } of scenes) writeFileSync(join(OUT, 'scenes', `${item.id}.json`), JSON.stringify(item));

// Scripture: one file per book (public/data/scripture/<book>.json) so the info panel loads only what it needs.
const VERSES_FILE = join(CONTENT, 'scripture', 'verses.json');
if (existsSync(VERSES_FILE)) {
  const verses: Record<string, string> = JSON.parse(readFileSync(VERSES_FILE, 'utf8'));
  const byBook: Record<string, Record<string, string>> = {};
  for (const [key, text] of Object.entries(verses)) (byBook[key.split('.')[0]] ??= {})[key] = text;
  mkdirSync(join(OUT, 'scripture'), { recursive: true });
  for (const [book, v] of Object.entries(byBook)) writeFileSync(join(OUT, 'scripture', `${book}.json`), JSON.stringify(v));
  writeFileSync(join(OUT, 'scripture', 'chapters.json'), JSON.stringify(counts));
} else {
  warnings.push('content/scripture/verses.json not found: run "npm run parse:scripture" first');
}

console.log(
  `Content OK: ${eras.length} eras, ${locations.length} locations, ${characters.length} characters, ` +
    `${objects.length} objects, ${events.length} events, ${journeys.length} journeys, ${scenes.length} scenes → public/data/`,
);
