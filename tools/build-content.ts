// Validates everything under content/ and compiles it into JSON bundles the app loads:
//   public/data/index.json              everything needed at the globe tier, plus the derived step orders
//   public/data/stages/<id>.json        a stage's elements and its moments' elements, loaded when you zoom in
//   public/data/scripture/<book>.json   verse text, one file per book
// Fails with a list of every problem (file + field) instead of stopping at the first.
// Warns (without failing) about chapters no step covers.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';
import { isKitPiece } from '../src/data/kit-pieces';
import { expandRef, type ChapterVerseCounts } from '../src/data/refs';
import { isPose, poseDef } from '../src/data/poses';
import { familyProblems } from '../src/data/relations';
import * as S from '../src/data/schema';
import { enlargeAll } from '../src/globe/enlarge';
import { chapterLabel, chronologicalOrder, flashbackBanners, readingOrder, uncoveredChapters } from '../src/data/steps';

const ROOT = process.cwd();
const CONTENT = join(ROOT, 'content');
const OUT = join(ROOT, 'public', 'data');
const COUNTS_FILE = join(CONTENT, 'scripture', 'chapters.json');

const errors: string[] = [];
// Painted art (tools/cut-art.ts), to warn when a beat asks for a pose a painted character lacks.
const ART_MANIFEST = join(ROOT, 'public', 'art', 'manifest.json');
const paintedPoses: Record<string, Record<string, unknown>> = existsSync(ART_MANIFEST) ? JSON.parse(readFileSync(ART_MANIFEST, 'utf8')).figures ?? {} : {};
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
    if (el.type === 'cutout') {
      need('character', el.character, file, `${f}.character`);
      if (el.pose && !isPose(el.pose)) errors.push(`${rel(file)}: ${f}.pose: no pose "${el.pose}" (see src/data/poses.ts)`);
      else if (el.pose && paintedPoses[el.character] && !paintedPoses[el.character][el.pose]) {
        const def = poseDef(el.pose);
        const alt = def?.alt?.find((a) => paintedPoses[el.character][a]);
        const shows = alt ? `their "${alt}" painting` : def?.lying ? 'the code-painted figure' : 'their standing painting';
        warnings.push(`${rel(file)}: ${f}: ${el.character} has no painting for pose "${el.pose}" yet (it shows ${shows})`);
      }
    }
    if (el.type === 'crowd' && el.pose && !isPose(el.pose)) errors.push(`${rel(file)}: ${f}.pose: no pose "${el.pose}" (see src/data/poses.ts)`);
    if (el.type === 'object') need('object', el.object, file, `${f}.object`);
    if (el.type === 'portal') need('portal', el.portal, file, `${f}.portal`);
  });
  elements.forEach((el, i) => {
    if ((el.type === 'cutout' || el.type === 'crowd') && el.faces && !taken.has(el.faces)) errors.push(`${rel(file)}: ${field}.${i}.faces: no element "${el.faces}" in this scene`);
    // A speaker others listen to should face them, or it shows its painting's default direction (n1 beat 3).
    const t = (el.type === 'cutout' || el.type === 'crowd') && el.faces ? elements.find((e) => e.id === el.faces) : undefined;
    if (t?.type === 'cutout' && t.pose === 'speak' && !t.faces) warnings.push(`${rel(file)}: ${field}.${i} faces ${t.id}, but ${t.id} has no \`faces\` (rule 2)`);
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
  const taken = checkElements(item.elements, file, 'elements', new Set(stage?.elements.map((e) => e.id)));
  // Beats: ids unique within the moment; each beat's elements unique among themselves and apart from the
  // stage's and the moment's (the same id in two beats is the same figure moving).
  const beatIds = new Set<string>();
  item.beats.forEach((b, i) => {
    if (beatIds.has(b.id)) errors.push(`${rel(file)}: beats.${i}: duplicate beat id "${b.id}"`);
    beatIds.add(b.id);
    need('stage', b.stage, file, `beats.${i}.stage`);
    if (b.stage && b.stage !== item.stage && item.tier !== 'diorama') errors.push(`${rel(file)}: beats.${i}: only diorama moments can play beats on another stage`);
    const beatStage = b.stage && b.stage !== item.stage ? stages.find((s) => s.item.id === b.stage)?.item : undefined;
    const base = beatStage ? new Set(beatStage.elements.map((e) => e.id)) : new Set(taken);
    checkElements(b.elements, file, `beats.${i}.elements`, base);
  });
  if (item.beats.some((b) => b.elements.length) && item.tier !== 'diorama') warnings.push(`${rel(file)}: has beats but is tier "card", so their scenes are not shown`);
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

for (const { item, file } of portals) {
  need('moment', item.frameMoment, file, 'frameMoment');
  const frame = moments.find((m) => m.item.id === item.frameMoment)?.item;
  if (item.enterAfter && frame && !frame.beats.some((b) => b.id === item.enterAfter)) errors.push(`${rel(file)}: enterAfter: ${item.frameMoment} has no beat "${item.enterAfter}"`);
  if (item.beats.length && !item.stage) errors.push(`${rel(file)}: a portal with beats needs a stage`);
  item.beats.forEach((b, i) => {
    if (b.stage) errors.push(`${rel(file)}: beats.${i}: a portal's beats play in its own world (no stage)`);
    checkElements(b.elements, file, `beats.${i}.elements`);
  });
  item.symbols.forEach((s, i) => {
    if (s.from && !item.beats.some((b) => b.id === s.from)) errors.push(`${rel(file)}: symbols.${i}.from: no beat "${s.from}"`);
  });
}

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
  // Beats speak in the record's own words: key verses lie within the beat's refs, which lie within the step's.
  const keys = (refs: readonly string[]) => {
    try {
      return new Set(refs.flatMap((r) => expandRef(r, counts)));
    } catch {
      return new Set<string>(); // already reported above
    }
  };
  for (const { item, file } of [...moments, ...portals]) {
    const stepKeys = keys(item.refs);
    item.beats.forEach((b, i) => {
      const beatKeys = keys(b.refs);
      for (const k of beatKeys) if (!stepKeys.has(k)) warnings.push(`${rel(file)}: beats.${i}: ${k} is outside the step's refs`);
      for (const k of keys(b.keyVerses)) if (!beatKeys.has(k)) errors.push(`${rel(file)}: beats.${i}.keyVerses: ${k} is outside the beat's refs`);
    });
  }
}
for (const { item, file } of [...moments, ...cards]) {
  const beats = 'beats' in item ? item.beats : [];
  if (!item.summary && !(beats.length && beats.every((b) => b.keyVerses.length)))
    errors.push(`${rel(file)}: needs a summary, or beats that all give keyVerses`);
}
for (const { item, file } of moments) {
  item.beats.forEach((b, i) => {
    if (!b.keyVerses.length && !b.text) warnings.push(`${rel(file)}: beats.${i}: no keyVerses, so the panel shows only its title`);
  });
}

// ---------------------------------------------------------------- the record speaks (docs/vision.md, rule 1)
// Names on screen (crowd labels, place tags, bare captions) come from the text; on-screen prose is paraphrase
// unless it quotes the record (check-quotes.ts holds quotations to the text word for word).
const VERSES_FILE = join(CONTENT, 'scripture', 'verses.json');
const words = (s: string) => ` ${s.toLowerCase().replace(/[’']s\b/g, '').replace(/[^a-z]+/g, ' ').trim()} `;
const book = existsSync(VERSES_FILE) ? words(Object.values(JSON.parse(readFileSync(VERSES_FILE, 'utf8')) as Record<string, string>).join(' ')) : '';
const quoted = (s: string) => /["“]/.test(s);
const paraphrased: string[] = [];
for (const { item, file } of [...stages, ...moments, ...portals]) {
  const beats = 'beats' in item ? item.beats : [];
  const els = [...('elements' in item ? item.elements : []), ...beats.flatMap((b) => b.elements)];
  const names = els.flatMap((el) => (el.type === 'crowd' && el.label ? [el.label] : el.type === 'caption' && !quoted(el.text) ? [el.text] : []));
  for (const n of new Set(names)) if (book && !book.includes(words(n).replace(/^ the /, ' '))) errors.push(`${rel(file)}: "${n}" is not in the text: name it in the record's words`);
  // Prose counts only in built scenes (the scripture-first rule's scope); cards and teachings come later.
  if (!els.length) continue;
  const prose = [...els.map((el) => el.hotspot?.text), 'summary' in item ? item.summary : '', ...beats.map((b) => b.text)];
  const n = prose.filter((t) => t && !quoted(t)).length;
  if (n) paraphrased.push(`${basename(file, '.yaml')} ${n}`);
}
if (paraphrased.length) warnings.push(`paraphrase on screen (hotspot text, beat text, summary; give key verses or quote instead): ${paraphrased.join(', ')}`);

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
    const { elements, beats, ...rest } = s as S.MomentT;
    return {
      ...rest,
      // Beat summaries for the tour and the card; their elements live in the stage bundles.
      ...(beats ? { beats: beats.map(({ elements: _e, ...b }) => b) } : {}),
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
  // Each diorama moment that plays here, even for one beat: its own elements (on its own stage only) and,
  // per beat, the beat's elements, or null when that beat plays on another stage.
  const here = moments
    .map((m) => m.item)
    .filter((m) => m.tier === 'diorama' && (m.stage === item.id || m.beats.some((b) => b.stage === item.id)));
  const bundle = {
    stage: { ...item, anchor: item.anchor ?? locationPos.get(item.location)! },
    moments: Object.fromEntries(
      here.map((m) => [
        m.id,
        {
          elements: m.stage === item.id ? m.elements : [],
          beats: m.beats.map((b) => ((b.stage ?? m.stage) === item.id ? b.elements : null)),
        },
      ]),
    ),
  };
  writeFileSync(join(OUT, 'stages', `${item.id}.json`), JSON.stringify(displayed(bundle)));
}

// Scripture: one file per book so the info panel loads only what it needs.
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
