// Content schemas. Every YAML file under content/ is validated against one of these at build time.
// Objects are strict so a typo in a field name fails the build instead of being silently ignored.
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

export const TimeRange = z
  .strictObject({
    from: z.number().int(),
    to: z.number().int(),
    approx: z.boolean().optional(),
    textDate: z.string().optional(),
  })
  .refine((r) => r.to >= r.from, 'range "to" is before "from"');

export const LatLon = z.strictObject({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

const common = {
  id: Id,
  name: z.string().min(1),
  aliases: z.array(z.string()).default([]),
  summary: z.string().default(''),
  refs: z.array(Ref).default([]),
};

export const Era = z.strictObject({
  id: Id,
  name: z.string(),
  range: TimeRange,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  scrubberWeight: z.number().positive(),
  lane: z.enum(['main', 'jaredite', 'coda']).default('main'),
});
export const Eras = z.array(Era).min(1);

export const LocationKind = z.enum([
  'city', 'land', 'wilderness', 'river', 'hill', 'sea', 'valley', 'waters', 'tower', 'building', 'region',
]);

export const Appearance = z.enum([
  'tents', 'camp', 'village', 'city', 'fortified', 'temple', 'ruins', 'sunk', 'burned', 'buried', 'natural',
]);

export const Location = z.strictObject({
  ...common,
  kind: LocationKind,
  position: LatLon,
  region: Id.optional(),
  states: z
    .array(z.strictObject({ range: TimeRange, appearance: Appearance, refs: z.array(Ref).default([]) }))
    .default([]),
});

export const Group = z.enum([
  'israelite', 'nephite', 'lamanite', 'jaredite', 'mulekite', 'zoramite', 'anti-nephi-lehi', 'gadianton', 'other',
]);

export const Character = z.strictObject({
  ...common,
  group: Group,
  lifespan: TimeRange.optional(),
  portrait: z.string().optional(),
  relations: z
    .array(z.strictObject({ type: z.enum(['father', 'mother', 'son', 'daughter', 'brother', 'sister', 'wife', 'husband', 'servant', 'companion', 'descendant']), id: Id }))
    .default([]),
});

export const ObjectKind = z.enum(['plates', 'sword', 'liahona', 'ship', 'barge', 'stones', 'interpreters', 'banner', 'weapon', 'artifact']);

export const Artifact = z.strictObject({
  ...common,
  kind: ObjectKind,
  sprite: z.string().optional(),
  model: z.string().optional(),
});

export const EventKind = z.enum([
  'journey', 'battle', 'sermon', 'vision', 'founding', 'destruction', 'miracle', 'conversion', 'record', 'political', 'other',
]);

export const Event = z.strictObject({
  id: Id,
  title: z.string(),
  kind: EventKind,
  range: TimeRange,
  locationId: Id,
  participants: z.array(Id).default([]),
  objects: z.array(Id).default([]),
  sceneId: Id.optional(),
  summary: z.string().default(''),
  refs: z.array(Ref).min(1, 'events need at least one scripture ref'),
});

export const Journey = z.strictObject({
  ...common,
  travelers: z.array(Id).min(1),
  vehicle: Id.optional(),
  path: z.enum(['greatCircle', 'spline']).default('spline'),
  waypoints: z
    .array(
      z.strictObject({
        at: z.union([Id, LatLon]),
        year: z.number().int(),
        ref: Ref.optional(),
      }),
    )
    .min(2),
});

export const ElementTarget = z.strictObject({
  type: z.enum(['location', 'character', 'object', 'prop']),
  id: z.string(), // for type "prop", a kit-piece id (e.g. "kit/tent"); otherwise an entity id
});

export const Scene = z.strictObject({
  id: Id,
  title: z.string(),
  anchor: LatLon,
  radiusKm: z.number().positive(),
  range: TimeRange,
  camera: z.strictObject({
    distance: z.number().positive(),
    tilt: z.number().min(0).max(90).default(45),
    heading: z.number().default(0),
  }),
  terrainPatch: z.string().optional(),
  elements: z.array(
    z.strictObject({
      id: Id,
      target: ElementTarget,
      offset: z.tuple([z.number(), z.number()]), // meters east, north of anchor
      rotation: z.number().default(0),
      scale: z.number().positive().default(1),
      pose: z.string().optional(),
      range: TimeRange.optional(),
      appearance: Appearance.optional(),
      count: z.number().int().positive().optional(), // >1 = instanced crowd/army
    }),
  ),
});

export type EraT = z.infer<typeof Era>;
export type LocationT = z.infer<typeof Location>;
export type CharacterT = z.infer<typeof Character>;
export type ArtifactT = z.infer<typeof Artifact>;
export type EventT = z.infer<typeof Event>;
export type JourneyT = z.infer<typeof Journey>;
export type SceneT = z.infer<typeof Scene>;
