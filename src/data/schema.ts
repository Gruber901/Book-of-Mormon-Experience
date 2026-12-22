// Content schemas (data model v2). Every YAML file under content/ is validated against one of these at build time.
// Objects are strict so a typo in a field name fails the build instead of being silently ignored.
//
// The building blocks (see docs/storyboard.md §1):
//   Stage         a place's diorama base; persists across time and changes appearance state
//   Moment        a time-bounded beat on a stage (a scrubber step)
//   ChronicleCard a summary period with no diorama (also a scrubber step)
//   Journey       a route over time with a moving token
//   Teaching      a sermon, letter or prophecy attached to a moment
//   VisionPortal  a symbolic world entered through a frame in a moment's diorama
//   Record        a set of plates and the chain of hands that kept it ("Follow the Plates")
import { z } from 'zod';
import { parseRef } from './refs';

export const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'ids are lowercase-kebab-case');

export const Ref = z.string().superRefine((val, ctx) => {
  try {
    parseRef(val);
  } catch (e) {
    ctx.addIssue({ code: 'custom', message: (e as Error).message });
  }
});

/** Years as written: negative = BC, positive = AD, no year 0 (see src/data/time.ts). */
export const Year = z
  .number()
  .int()
  .refine((y) => y !== 0, 'there is no year 0: 1 BC is -1, AD 1 is 1');

export const TimeRange = z
  .strictObject({
    from: Year,
    to: Year,
    approx: z.boolean().optional(),
    textDate: z.string().optional(),
  })
  .refine((r) => r.to >= r.from, 'range "to" is before "from"');

export const LatLon = z.strictObject({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

/** Meters east, north of a stage's anchor (local tangent frame). */
export const Offset = z.tuple([z.number(), z.number()]);

const HexColor = z.string().regex(/^#[0-9a-f]{6}$/i, 'colors are #rrggbb');

const named = {
  id: Id,
  name: z.string().min(1),
  aliases: z.array(z.string()).default([]),
  summary: z.string().default(''),
  refs: z.array(Ref).default([]),
};

// ---------------------------------------------------------------- eras, regions, places

export const Era = z.strictObject({
  id: Id,
  name: z.string(),
  range: TimeRange,
  color: HexColor,
  /** Era lighting hook: "golden" warms the world, "cool" cools it, "dark" is the three days. */
  mood: z.enum(['neutral', 'golden', 'cool']).default('neutral'),
});
export const Eras = z.array(Era).min(1);

export const Region = z.strictObject({
  id: Id,
  name: z.string(),
  world: z.enum(['old', 'new']),
  center: LatLon,
  /** Camera distance above the surface when this region is framed, in km. */
  viewKm: z.number().positive(),
  summary: z.string().default(''),
});
export const Regions = z.array(Region).min(1);

export const LocationKind = z.enum([
  'city', 'land', 'wilderness', 'river', 'hill', 'mountain', 'sea', 'valley', 'waters', 'tower', 'building', 'region',
  'camp', 'forest', 'coast', 'pass',
]);

/** A named place on the map: a label, a journey waypoint, a stage's site. */
export const Location = z.strictObject({
  ...named,
  kind: LocationKind,
  position: LatLon,
  region: Id.optional(),
  /** Label priority: 1 shows from the globe tier, 2 from the region tier, 3 only near the ground. */
  labelRank: z.number().int().min(1).max(3).default(2),
  /** True for places whose position is an artistic interpretation (all New World places). */
  interpreted: z.boolean().default(false),
});

// ---------------------------------------------------------------- people, objects, records

export const Group = z.enum([
  'israelite', 'nephite', 'lamanite', 'jaredite', 'mulekite', 'zoramite', 'anti-nephi-lehi', 'gadianton', 'ishmaelite',
  'divine', 'other',
]);

/**
 * How a character's standee is painted (src/stage/figures.ts), after the style board's character sheet.
 * Everything is optional; missing parts are chosen from the character's group and roles.
 */
export const Look = z.strictObject({
  build: z.enum(['man', 'woman', 'youth', 'child', 'elder']).optional(),
  skin: HexColor.optional(),
  robe: HexColor.optional(),
  tunic: HexColor.optional(),
  mantle: HexColor.optional(),
  sash: HexColor.optional(),
  hair: HexColor.optional(),
  beard: z.enum(['none', 'short', 'full', 'long']).optional(),
  head: z.enum(['bare', 'scarf', 'band', 'turban', 'helmet', 'crown']).optional(),
  headColor: HexColor.optional(),
  pose: z.enum(['stand', 'arms-crossed', 'hands-hips', 'open-arms', 'clasped', 'raised']).optional(),
  holds: z.enum(['none', 'staff', 'plates', 'jar', 'sword', 'spear-shield', 'scroll', 'keys', 'bow', 'satchel']).optional(),
  mood: z.enum(['gentle', 'neutral', 'stern', 'sullen', 'joyful']).optional(),
});

/**
 * Family relations are stored one way: parents and spouses. Children and siblings are derived
 * (src/data/relations.ts), so a family tree can never contradict itself.
 */
export const Character = z.strictObject({
  ...named,
  group: Group,
  lifespan: TimeRange.optional(),
  portrait: z.string().optional(),
  parents: z.array(Id).max(2).default([]),
  spouses: z.array(Id).default([]),
  /** Ancestor further back than a parent, e.g. Ether descends from Jared (Ether 1:6–32). */
  descendsFrom: z.strictObject({ id: Id, generations: z.number().int().min(2).optional(), refs: z.array(Ref).default([]) }).optional(),
  /** Free-text facts that are not people, e.g. "descendant of Joseph of Egypt (1 Ne 5:14)". */
  lineageNote: z.string().optional(),
  /** Unnamed relatives the text mentions (e.g. Ishmael's daughters), for the tree panel. */
  unnamedChildren: z.string().optional(),
  roles: z.array(z.enum(['prophet', 'king', 'chief-judge', 'record-keeper', 'captain', 'disciple', 'missionary', 'apostate', 'angel'])).default([]),
  look: Look.optional(),
});

export const ObjectKind = z.enum(['plates', 'sword', 'liahona', 'ship', 'barge', 'stones', 'interpreters', 'banner', 'weapon', 'artifact']);

export const Artifact = z.strictObject({
  ...named,
  kind: ObjectKind,
  sprite: z.string().optional(),
  model: z.string().optional(),
});

/** A record and the hands it passed through. Handoffs are ordered in time; the thread draws through their places. */
export const Record = z.strictObject({
  ...named,
  object: Id.optional(),
  thread: z.enum(['small-plates', 'large-plates', 'brass-plates', 'jaredite-plates', 'gold-plates']),
  handoffs: z
    .array(
      z.strictObject({
        to: Id,
        year: Year,
        approx: z.boolean().optional(),
        /** Where the record was kept by this keeper (a location id). */
        place: Id,
        how: z.string().optional(),
        refs: z.array(Ref).min(1),
      }),
    )
    .min(1),
});

// ---------------------------------------------------------------- stages and their elements

export const Appearance = z.enum([
  'wild', 'tents', 'camp', 'village', 'city', 'fortified', 'temple', 'ruins', 'sunk', 'burned', 'buried', 'rebuilt',
]);

const ElementBase = {
  id: Id,
  offset: Offset,
  /** Metres above the ground: a figure on a ship's deck. A negative number sinks a piece (the ship's hull in the water). */
  up: z.number().default(0),
  /** Degrees, clockwise from north. */
  rotation: z.number().default(0),
  scale: z.number().positive().default(1),
  /** Mirrors a painted figure or flat left to right, so it faces the other way (figures: prefer `faces`). */
  flip: z.boolean().default(false),
  /** Only shown while the year is in this range (armies arrive, walls go up). */
  range: TimeRange.optional(),
  /** Only shown while the stage is in one of these appearance states. */
  states: z.array(Appearance).optional(),
  /** Clickable: opens a card with this title and these refs. */
  hotspot: z.strictObject({ title: z.string(), text: z.string().optional(), refs: z.array(Ref).min(1) }).optional(),
};

/** A piece of the architecture kit (src/stage/kit.tsx), e.g. "house", "wall", "tower". */
const KitElement = z.strictObject({
  ...ElementBase,
  type: z.literal('kit'),
  piece: z.string(),
  color: HexColor.optional(),
  /** A named variation the piece understands (a `beast` is `ox`, `goat`, `horse`...). */
  variant: z.string().optional(),
  /** `stream` and `sea` only: drawn smoothly along these stage offsets instead of as one segment (a `sea`'s water lies to the right going along). */
  path: z.array(Offset).min(2).optional(),
  /** Metres: a path `stream`'s water width (default 30) or a path `sea`'s reach out from the shore (default 400). */
  width: z.number().positive().optional(),
});
/** A character standee. */
const CutoutElement = z.strictObject({
  ...ElementBase,
  type: z.literal('cutout'),
  character: Id,
  /** A pose from src/data/poses.ts: the painted art's pose if there is one, else the code standee's nearest. */
  pose: z.string().optional(),
  /** Overrides what the code-painted standee holds (the painted art draws its own). */
  holds: Look.shape.holds,
  /** Speaker banner shown above the figure (teachings attach automatically). */
  banner: z.string().optional(),
  /** The element (in the same scene) this figure looks at: its painting turns toward it from any camera angle. */
  faces: Id.optional(),
});
/** Generic figures (crowds, armies), instanced. */
const CrowdElement = z.strictObject({
  ...ElementBase,
  type: z.literal('crowd'),
  people: z.enum(['nephite', 'lamanite', 'jaredite', 'israelite', 'stripling', 'family', 'multitude']),
  count: z.number().int().min(1).max(400),
  /** Meters; figures are spread over a disc of this radius. */
  spread: z.number().positive().default(20),
  /** [east, north] metres: string the figures along a line from the offset to here (spread is then the sideways scatter). */
  along: Offset.optional(),
  label: z.string().optional(),
  /** Up to 16 figures stand as code-painted standees in this pose (src/data/poses.ts); larger crowds are pawns. */
  pose: z.string().optional(),
  /** Painted one-off people for the standees, used in turn: scenery `<art>-1`, `<art>-2`... (e.g. townsperson). */
  art: Id.optional(),
  /** The element (in the same scene) these people look at, as a cutout's `faces`. */
  faces: Id.optional(),
});
/** An object standee, e.g. the plates of brass. `variant` picks a painting (e.g. "plates-chest"). */
const ObjectElement = z.strictObject({ ...ElementBase, type: z.literal('object'), object: Id, variant: z.string().optional() });
/**
 * A painted set-piece standing in the diorama like a pop-up book page (e.g. the cave, 1 Ne 3:27): art from
 * public/art/manifest.json "scenery", `width` metres wide before the piece scale, facing `rotation`.
 * Until its painting exists, the kit piece of the same name stands in (if there is one).
 */
const SceneryElement = z.strictObject({
  ...ElementBase,
  type: z.literal('scenery'),
  /** The painting (public/art/manifest.json scenery). Without one, the kit piece of the same name, or of the
   * name's first part (`tent-lehi` falls back to `tent`). */
  art: Id,
  /** The painting's width in metres before the piece scale; the element's `scale` doesn't change it (it
   * sizes the kit fallback). */
  width: z.number().positive().default(30),
  /** Lies flat on the ground (a painted ground mat) instead of standing like a pop-up page. */
  lie: z.boolean().default(false),
});
/** A vision portal frame. */
const PortalElement = z.strictObject({ ...ElementBase, type: z.literal('portal'), portal: Id });
/** A floating caption. */
const CaptionElement = z.strictObject({ ...ElementBase, type: z.literal('caption'), text: z.string() });

export const Element = z.discriminatedUnion('type', [KitElement, CutoutElement, CrowdElement, ObjectElement, PortalElement, CaptionElement, SceneryElement]);

export const Stage = z.strictObject({
  id: Id,
  name: z.string(),
  /** The location this stage stands on. */
  location: Id,
  /** Defaults to the location's position. */
  anchor: LatLon.optional(),
  /** Meters: the diorama footprint (terrain patch and load radius). */
  radius: z.number().positive().default(600),
  region: Id,
  /** `sea` is open water: no land is raised under the stage, and its pieces stand at sea level. */
  terrain: z.enum(['desert', 'hills', 'jungle', 'mountain', 'valley', 'coast', 'fields', 'forest', 'sea']).default('hills'),
  /** Appearance over time. Gaps between ranges mean "not shown". */
  states: z
    .array(z.strictObject({ range: TimeRange, appearance: Appearance, note: z.string().optional(), refs: z.array(Ref).default([]) }))
    .min(1),
  camera: z
    .strictObject({
      distance: z.number().positive().default(900),
      tilt: z.number().min(5).max(89).default(50),
      heading: z.number().default(0),
    })
    .default({ distance: 900, tilt: 50, heading: 0 }),
  /** Persistent base elements: buildings, walls, terrain dressing. Filter by `states` per appearance. */
  elements: z.array(Element).default([]),
  summary: z.string().default(''),
});

// ---------------------------------------------------------------- steps: moments and chronicle cards

/** Fields every scrubber step has. */
const StepBase = {
  id: Id,
  /** The storyboard number, e.g. "N3", "C5a". */
  step: z.string().regex(/^(J|N|S|Z|A|H|C|P|M|X)\d+[a-z]?$/, 'storyboard numbers look like N3 or C5a'),
  title: z.string().min(1),
  era: Id,
  /** The step's year (its start, if it spans years). */
  year: Year,
  /** For steps that span years. */
  until: Year.optional(),
  approx: z.boolean().default(false),
  /** The text's own date phrase, e.g. "in the eighteenth year of the reign of the judges". */
  textDate: z.string().optional(),
  /** Tie-breaker among steps in the same year (chronological order). */
  order: z.number().default(0),
  /** The first ref also fixes the step's place in reading order. */
  refs: z.array(Ref).min(1, 'every step needs at least one scripture ref'),
  /**
   * 1–2 sentences, reverent and accurate to the verses. A moment whose beats all give `keyVerses` leaves it
   * out: the record's own words stand in its place (the build checks this).
   */
  summary: z.string().default(''),
  /** A chapter title shown by the tour (used for the visit of Christ). */
  chapterTitle: z.string().optional(),
  /** Overrides the generated flashback banner text. */
  flashback: z.string().optional(),
  /** Steps with no meaningful year (Mormon's asides) sit at the year of the text around them. */
  undated: z.boolean().default(false),
  /** Characters in this step (character ids). */
  cast: z.array(Id).default([]),
  /** Objects in this step (object ids). */
  props: z.array(Id).default([]),
};

const Lighting = z.enum(['day', 'dusk', 'night', 'storm', 'darkness', 'glory', 'night-light']);

/**
 * One beat of a moment (Phase 2 decision): a small scene within the step. Next and Play step through the
 * beats before the next step. Elements a beat lists sit on top of the moment's own; an element whose id
 * appears in consecutive beats stays and moves to its new place instead of popping up again.
 */
export const Beat = z.strictObject({
  id: Id,
  title: z.string().min(1),
  /** Paraphrase, only for a beat without `keyVerses` (the panel prefers the record's own words). */
  text: z.string().default(''),
  /** The verses this beat covers. */
  refs: z.array(Ref).min(1),
  /** The few verses the panel prints in full for this beat; each lies within `refs`. */
  keyVerses: z.array(Ref).default([]),
  /** The storybook caption over the scene: a quotation (checked word for word) and its reference, e.g. (1 Ne 3:7). */
  caption: z.string().optional(),
  /** Plays on another stage (the camera flies there); defaults to the moment's stage. */
  stage: Id.optional(),
  lighting: Lighting.optional(),
  /** Overrides the stage camera: `at` is an offset in metres from the stage anchor. */
  camera: z
    .strictObject({ at: Offset.optional(), distance: z.number().positive().optional(), tilt: z.number().min(5).max(89).optional(), heading: z.number().optional() })
    .optional(),
  elements: z.array(Element).default([]),
});

export const Moment = z.strictObject({
  ...StepBase,
  kind: z.literal('moment').default('moment'),
  /** The stage this moment plays on. Journey moments may instead give `focus`. */
  stage: Id.optional(),
  /** Where the camera goes when there is no stage (ocean crossings). */
  focus: LatLon.optional(),
  /** A journey this moment animates. */
  journey: Id.optional(),
  tier: z.enum(['diorama', 'card']).default('card'),
  /** Diorama elements for this beat, offsets from the stage anchor. */
  elements: z.array(Element).default([]),
  /** Lighting cue for the world while this moment is current (a beat may override it). */
  lighting: Lighting.default('day'),
  /** The moment's beats, in order. Without beats, a moment is one scene. */
  beats: z.array(Beat).default([]),
  /** A small painted card (public/art/objects/<art>.webp) that rises over the place with one verse, for a step told without a scene. */
  popup: z.strictObject({ art: z.string(), verse: Ref }).optional(),
});

export const ChronicleCard = z.strictObject({
  ...StepBase,
  kind: z.literal('card').default('card'),
  /** Where the camera frames the card: a region, a location, or a point. Omit for a globe-wide card. */
  region: Id.optional(),
  location: Id.optional(),
  focus: LatLon.optional(),
  /** Placeholder cards (the coda) are shown but marked as not yet written. */
  placeholder: z.boolean().default(false),
});

// ---------------------------------------------------------------- journeys, teachings, portals

export const Journey = z.strictObject({
  ...named,
  /** The step that tells this journey. */
  moment: Id.optional(),
  travelers: z.array(Id).default([]),
  /** Who travels, in words, when they are a people rather than named characters. */
  party: z.string().optional(),
  vehicle: z.enum(['foot', 'ship', 'barges', 'army']).default('foot'),
  path: z.enum(['greatCircle', 'spline']).default('spline'),
  /** The route fades out after its last waypoint (Hagoth's ships: destination unknown). */
  fadesOut: z.boolean().default(false),
  waypoints: z
    .array(
      z.strictObject({
        /** A location id or a lat/lon. */
        at: z.union([Id, LatLon]),
        year: Year,
        /** Fraction of the year, for several waypoints in one year (0..1). */
        t: z.number().min(0).max(1).default(0),
        ref: Ref.optional(),
      }),
    )
    .min(2),
});

export const Teaching = z.strictObject({
  id: Id,
  title: z.string(),
  speakers: z.array(Id).min(1),
  audience: z.string(),
  moment: Id,
  /** Level 1: one or two sentences. */
  summary: z.string().default(''),
  /** Level 2: 3–5 hand-picked verses. */
  keyVerses: z.array(Ref).default([]),
  /** Level 3: the full text. */
  refs: z.array(Ref).min(1),
  themes: z.array(z.string()).default([]),
  /** Points to Christ: shown with a small mark in the teaching library. */
  testifiesOfChrist: z.boolean().default(false),
});

export const VisionPortal = z.strictObject({
  id: Id,
  title: z.string(),
  frameMoment: Id,
  /** The portal world the loader builds (src/portal/worlds). */
  world: z.string(),
  summary: z.string().default(''),
  /**
   * The world's symbols. A symbol card prints its refs in full (the record's own words); `meaning` is a
   * paraphrase for portals not yet built. `id` names the scenery piece the world draws for it, and `from` the
   * beat it first stands in.
   */
  symbols: z
    .array(z.strictObject({ id: Id.optional(), label: z.string(), meaning: z.string().optional(), from: Id.optional(), refs: z.array(Ref).min(1) }))
    .default([]),
  refs: z.array(Ref).min(1),
  /** Next on this beat of the frame moment (its id) goes into the world; leaving returns to the beat after it. */
  enterAfter: Id.optional(),
  /** The world's stage, in metres like any stage's. */
  stage: z
    .strictObject({
      radius: z.number().positive(),
      camera: z.strictObject({ distance: z.number().positive(), tilt: z.number().min(5).max(89), heading: z.number().default(0) }),
    })
    .optional(),
  /** The world's own beats. A portal without beats is not open yet: its cloud shows a card instead. */
  beats: z.array(Beat).default([]),
});

export type EraT = z.infer<typeof Era>;
export type RegionT = z.infer<typeof Region>;
export type LocationT = z.infer<typeof Location>;
export type CharacterT = z.infer<typeof Character>;
export type LookT = z.infer<typeof Look>;
export type ArtifactT = z.infer<typeof Artifact>;
export type RecordT = z.infer<typeof Record>;
export type AppearanceT = z.infer<typeof Appearance>;
export type ElementT = z.infer<typeof Element>;
export type BeatT = z.infer<typeof Beat>;
export type StageT = z.infer<typeof Stage>;
export type MomentT = z.infer<typeof Moment>;
export type ChronicleCardT = z.infer<typeof ChronicleCard>;
export type JourneyT = z.infer<typeof Journey>;
export type TeachingT = z.infer<typeof Teaching>;
export type VisionPortalT = z.infer<typeof VisionPortal>;
