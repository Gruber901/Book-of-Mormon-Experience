// Validates everything under content/ and compiles it into JSON bundles the app loads:
//   public/data/index.json              everything needed at the globe tier, plus the derived step orders
//   public/data/stages/<id>.json        a stage's elements and its moments' elements, loaded when you zoom in
//   public/data/scripture/<book>.json   verse text, one file per book
// Fails with a list of every problem (file + field) instead of stopping at the first.
// Warns (without failing) about chapters no step covers.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';
import { isKitPiece } from '../src/data/kit-pieces';
import { expandRef, type ChapterVerseCounts } from '../src/data/refs';
import { familyProblems } from '../src/data/relations';
import * as S from '../src/data/schema';
import { enlargeAll } from '../src/globe/enlarge';
import { chapterLabel, chronologicalOrder, flashbackBanners, readingOrder, uncoveredChapters } from '../src/data/steps';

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
  for (const issue of res.error.issues) errors.push(`${rel(file)}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  return undefined;
}

function yamlFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) return yamlFiles(p);
      return /\.ya?ml$/.test(name) ? [p] : [];
    });
}

/** One entity per file, file name = id. Subfolders are allowed for grouping (moments/<era>/...). */
function loadDir<T extends z.ZodType<{ id: string }>>(dir: string, schema: T): { item: z.infer<T>; file: string }[] {
  const out: { item: z.infer<T>; file: string }[] = [];
  for (const file of yamlFiles(join(CONTENT, dir))) {
    const item = validate(schema, readYaml(file), file);
    if (!item) continue;
    const expected = file.split(/[\\/]/).pop()!.replace(/\.ya?ml$/, '');
    if (item.id !== expected) errors.push(`${rel(file)}: id "${item.id}" must match the file name "${expected}"`);
    out.push({ item, file });
  }
  return out;
}

function loadList<T extends z.ZodType>(name: string, schema: T): z.infer<T> | [] {
  const file = join(CONTENT, name);
  if (!existsSync(file)) {
    errors.push(`${rel(file)}: missing`);
    return [];
  }
  return validate(schema, readYaml(file), file) ?? [];
}

// ---------------------------------------------------------------- load
const eras = loadList('eras.yaml', S.Eras) as S.EraT[];
const regions = loadList('regions.yaml', S.Regions) as S.RegionT[];
const locations = loadDir('locations', S.Location);
const characters = loadDir('characters', S.Character);
const objects = loadDir('objects', S.Artifact);
const records = loadDir('records', S.Record);
const stages = loadDir('stages', S.Stage);
const moments = loadDir('moments', S.Moment);
const cards = loadDir('cards', S.ChronicleCard);
const journeys = loadDir('journeys', S.Journey);
const teachings = loadDir('teachings', S.Teaching);
const portals = loadDir('portals', S.VisionPortal);

// ---------------------------------------------------------------- cross-reference checks
const idSet = <T extends { id: string }>(xs: T[] | { item: T }[]) =>
  new Set((xs as ({ id: string } | { item: { id: string } })[]).map((x) => ('item' in x ? x.item.id : x.id)));
const ids = {
  era: idSet(eras),
  region: idSet(regions),
  location: idSet(locations),
  character: idSet(characters),
  object: idSet(objects),
  stage: idSet(stages),
  moment: idSet(moments),
  journey: idSet(journeys),
  portal: idSet(portals),
};

function need(kind: keyof typeof ids, id: string | undefined, file: string, field: string) {
  if (id !== undefined && !ids[kind].has(id)) errors.push(`${rel(file)}: ${field}: no ${kind} with id "${id}"`);
}

function unique(groups: { item: { id: string }; file: string }[][], what: string) {
  const seen = new Map<string, string>();
  for (const { item, file } of groups.flat()) {
    const prev = seen.get(item.id);
    if (prev) errors.push(`${rel(file)}: id "${item.id}" is already used by ${prev} (${what} ids must be unique)`);
    else seen.set(item.id, rel(file));
  }
}
unique([locations, characters, objects], 'entity');
unique([moments, cards], 'step');

const stepNumbers = new Map<string, string>();
for (const { item, file } of [...moments, ...cards]) {
  const prev = stepNumbers.get(item.step);
  if (prev) errors.push(`${rel(file)}: step number ${item.step} is already used by ${prev}`);
  else stepNumbers.set(item.step, rel(file));
  need('era', item.era, file, 'era');
  item.cast.forEach((id, i) => need('character', id, file, `cast.${i}`));
  item.props.forEach((id, i) => need('object', id, file, `props.${i}`));
  if (item.until !== undefined && item.until < item.year) errors.push(`${rel(file)}: until is before year`);
  const era = eras.find((e) => e.id === item.era);
  if (era && (item.year < era.range.from || item.year > era.range.to) && !item.undated) {
    warnings.push(`${rel(file)}: year ${item.year} is outside era "${era.id}" (${era.range.from}..${era.range.to})`);
  }
}

for (const { item, file } of locations) need('region', item.region, file, 'region');

for (const { item, file } of characters) {
  if (item.descendsFrom) need('character', item.descendsFrom.id, file, 'descendsFrom.id');
}
for (const problem of familyProblems(characters.map((c) => c.item))) errors.push(`content/characters: ${problem}`);

for (const { item, file } of records) {
  need('object', item.object, file, 'object');
  item.handoffs.forEach((h, i) => {
    need('character', h.to, file, `handoffs.${i}.to`);
    need('location', h.place, file, `handoffs.${i}.place`);
    if (i > 0 && h.year < item.handoffs[i - 1].year) errors.push(`${rel(file)}: handoffs.${i} goes backwards in time`);
  });
}

function checkElements(elements: S.ElementT[], file: string, field: string, taken = new Set<string>()) {
  elements.forEach((el, i) => {
    const f = `${field}.${i}`;
    if (taken.has(el.id)) errors.push(`${rel(file)}: ${f}: duplicate element id "${el.id}"`);
    taken.add(el.id);
    if (el.type === 'kit' && !isKitPiece(el.piece)) errors.push(`${rel(file)}: ${f}.piece: no kit piece "${el.piece}" (see src/data/kit-pieces.ts)`);
    if (el.type === 'cutout') need('character', el.character, file, `${f}.character`);
    if (el.type === 'object') need('object', el.object, file, `${f}.object`);
    if (el.type === 'portal') need('portal', el.portal, file, `${f}.portal`);
  });
  return taken;
}

for (const { item, file } of stages) {
  need('location', item.location, file, 'location');
  need('region', item.region, file, 'region');
  checkElements(item.elements, file, 'elements');
  item.states.forEach((s, i) => {
    if (i > 0 && s.range.from <= item.states[i - 1].range.to) errors.push(`${rel(file)}: states.${i} overlaps the state before it`);
  });
}

for (const { item, file } of moments) {
  need('stage', item.stage, file, 'stage');
  need('journey', item.journey, file, 'journey');
  if (!item.stage && !item.focus && !item.journey) errors.push(`${rel(file)}: a moment needs a stage, a focus or a journey`);
  if (item.tier === 'diorama' && !item.stage) errors.push(`${rel(file)}: a diorama moment needs a stage`);
  if (item.tier === 'card' && item.elements.length) warnings.push(`${rel(file)}: has elements but is tier "card", so they are not shown`);
  // Element ids share a namespace with the stage's own elements.
  const stage = stages.find((s) => s.item.id === item.stage)?.item;
  checkElements(item.elements, file, 'elements', new Set(stage?.elements.map((e) => e.id)));
}

for (const { item, file } of cards) {
  need('region', item.region, file, 'region');
  need('location', item.location, file, 'location');
}

for (const { item, file } of journeys) {
  need('moment', item.moment, file, 'moment');
  item.travelers.forEach((id, i) => need('character', id, file, `travelers.${i}`));
  item.waypoints.forEach((w, i) => {
    if (typeof w.at === 'string') need('location', w.at, file, `waypoints.${i}.at`);
    const prev = item.waypoints[i - 1];
    if (prev && w.year + w.t < prev.year + prev.t) errors.push(`${rel(file)}: waypoints.${i} goes backwards in time`);
  });
}

for (const { item, file } of teachings) {
  need('moment', item.moment, file, 'moment');
  item.speakers.forEach((id, i) => need('character', id, file, `speakers.${i}`));
  if (item.keyVerses.length > 6) warnings.push(`${rel(file)}: ${item.keyVerses.length} key verses; the storyboard asks for 3–5`);
}

for (const { item, file } of portals) need('moment', item.frameMoment, file, 'frameMoment');

// ---------------------------------------------------------------- scripture refs resolve to real verses
const counts: ChapterVerseCounts | null = existsSync(COUNTS_FILE) ? JSON.parse(readFileSync(COUNTS_FILE, 'utf8')) : null;
if (!counts) warnings.push('content/scripture/chapters.json not found: refs checked for format only, not verse counts');
else {
  const refsOf = (x: unknown): string[] => {
    // Every string field that parsed as a Ref is somewhere in these places.
    const out: string[] = [];
    const visit = (v: unknown, key?: string) => {
      if (Array.isArray(v)) v.forEach((x) => visit(x, key));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) visit(x, k);
      else if (typeof v === 'string' && key && /^(refs|ref|keyVerses)$/.test(key)) out.push(v);
    };
    visit(x);
    return out;
  };
  const everything = [locations, characters, objects, records, stages, moments, cards, journeys, teachings, portals].flat();
  for (const { item, file } of everything) {
    for (const ref of refsOf(item)) {
      try {
        expandRef(ref, counts);
      } catch (e) {
        errors.push(`${rel(file)}: ${(e as Error).message}`);
      }
    }
  }
}

// ---------------------------------------------------------------- derived step data
const allSteps = [...moments.map((m) => m.item), ...cards.map((c) => c.item)];
const chrono = chronologicalOrder(allSteps);
const reading = readingOrder(allSteps);
const banners = flashbackBanners(reading);
const uncovered = uncoveredChapters(allSteps);
if (uncovered.length) {
  warnings.push(`${uncovered.length} chapter(s) are not covered by any moment or card: ${uncovered.map(chapterLabel).join(', ')}`);
}

// ---------------------------------------------------------------- report / write
for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length) {
  console.error(`\nContent build failed with ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'stages'), { recursive: true });

const teachingsByMoment = new Map<string, string[]>();
for (const { item } of teachings) (teachingsByMoment.get(item.moment) ?? teachingsByMoment.set(item.moment, []).get(item.moment)!).push(item.id);

const locationPos = new Map(locations.map(({ item }) => [item.id, item.position]));

const index = {
  generated: new Date().toISOString(),
  eras,
  regions,
  locations: locations.map((x) => x.item),
  characters: characters.map((x) => x.item),
  objects: objects.map((x) => x.item),
  records: records.map((x) => x.item),
  journeys: journeys.map((x) => x.item),
  teachings: teachings.map((x) => x.item),
  portals: portals.map((x) => x.item),
  // Stage summaries: everything but the elements, with the anchor resolved.
  stages: stages.map(({ item: { elements, ...rest } }) => ({
    ...rest,
    anchor: rest.anchor ?? locationPos.get(rest.location)!,
    elementCount: elements.length,
  })),
  // Steps in chronological (scrubber) order. Moment elements live in the stage bundles.
  steps: chrono.map((s) => {
    const { elements, ...rest } = s as S.MomentT;
    return {
      ...rest,
      elementCount: elements?.length ?? 0,
      teachings: teachingsByMoment.get(s.id) ?? [],
      banner: banners.get(s.id),
    };
  }),
  readingOrder: reading.map((s) => s.id),
  uncoveredChapters: uncovered,
};
// The app sees the New World enlarged (src/globe/enlarge.ts). Copies first: objects are shared above.
const displayed = <T,>(v: T): T => enlargeAll(JSON.parse(JSON.stringify(v)) as T);
writeFileSync(join(OUT, 'index.json'), JSON.stringify(displayed(index)));

for (const { item } of stages) {
  const bundle = {
    stage: { ...item, anchor: item.anchor ?? locationPos.get(item.location)! },
    moments: Object.fromEntries(
      moments.filter((m) => m.item.stage === item.id && m.item.tier === 'diorama').map((m) => [m.item.id, m.item.elements]),
    ),
  };
  writeFileSync(join(OUT, 'stages', `${item.id}.json`), JSON.stringify(displayed(bundle)));
}

// Scripture: one file per book so the info panel loads only what it needs.
const VERSES_FILE = join(CONTENT, 'scripture', 'verses.json');
if (existsSync(VERSES_FILE)) {
  const verses: Record<string, string> = JSON.parse(readFileSync(VERSES_FILE, 'utf8'));
  const byBook: Record<string, Record<string, string>> = {};
  for (const [key, text] of Object.entries(verses)) (byBook[key.split('.')[0]] ??= {})[key] = text;
  mkdirSync(join(OUT, 'scripture'), { recursive: true });
  for (const [book, v] of Object.entries(byBook)) writeFileSync(join(OUT, 'scripture', `${book}.json`), JSON.stringify(v));
  writeFileSync(join(OUT, 'scripture', 'chapters.json'), JSON.stringify(counts));
} else {
  console.warn('warning: content/scripture/verses.json not found: run "npm run parse:scripture" first');
}

const n = (x: unknown[]) => x.length;
console.log(
  `Content OK: ${n(eras)} eras, ${n(regions)} regions, ${n(locations)} locations, ${n(characters)} characters, ` +
    `${n(objects)} objects, ${n(records)} records, ${n(stages)} stages, ${n(moments)} moments, ${n(cards)} cards, ` +
    `${n(journeys)} journeys, ${n(teachings)} teachings, ${n(portals)} portals; ` +
    `${uncovered.length} uncovered chapters → public/data/`,
);
