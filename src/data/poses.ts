// The poses a beat may give a character (`pose:` on a cutout element). A pose is first looked up in the
// painted art (public/art/manifest.json, cut from the user's pose sheets by tools/cut-art.ts); when a
// character has no painting for it, the code-painted standee (src/stage/figures.ts) approximates it with
// one of its six arm poses and, where it helps, a held item.
import type { LookT } from './schema';

type CodePose = NonNullable<LookT['pose']>;
type Holds = NonNullable<LookT['holds']>;

export type PoseDef = {
  /** The code-painted standee's nearest arm pose. */
  code: CodePose;
  /** A held item the code-painted standee adds. */
  holds?: Holds;
  /** The figure lies on its side (Laban fallen, 1 Ne 4:7). */
  lying?: boolean;
  /** Wears another character's clothes (Nephi in Laban's garments, 1 Ne 4:19). */
  dress?: string;
};

export const POSES = {
  // Plain stances.
  stand: { code: 'stand' },
  'arms-crossed': { code: 'arms-crossed' },
  'hands-hips': { code: 'hands-hips' },
  'open-arms': { code: 'open-arms' },
  clasped: { code: 'clasped' },
  raised: { code: 'raised' },
  // Moving.
  walk: { code: 'stand' },
  follow: { code: 'clasped' },
  flee: { code: 'raised' },
  creep: { code: 'clasped' },
  hide: { code: 'clasped' },
  tremble: { code: 'clasped' },
  // Speaking and feeling.
  speak: { code: 'open-arms' },
  point: { code: 'raised' },
  ask: { code: 'open-arms' },
  command: { code: 'raised' },
  beckon: { code: 'open-arms' },
  complain: { code: 'open-arms' },
  murmur: { code: 'arms-crossed' },
  angry: { code: 'raised' },
  greedy: { code: 'open-arms' },
  astonished: { code: 'raised' },
  listen: { code: 'clasped' },
  rejoice: { code: 'open-arms' },
  mourn: { code: 'clasped' },
  oath: { code: 'raised' },
  'far-look': { code: 'stand' },
  // Worship.
  pray: { code: 'raised' },
  'kneel-wonder': { code: 'raised' },
  // Sitting and lying.
  seated: { code: 'stand' },
  lying: { code: 'stand', lying: true },
  // Holding something.
  'carry-plates': { code: 'stand', holds: 'plates' },
  'read-plates': { code: 'stand', holds: 'plates' },
  'bowed-sword': { code: 'stand', holds: 'sword' },
  keys: { code: 'stand', holds: 'keys' },
  unlock: { code: 'stand', holds: 'keys' },
  carry: { code: 'stand' },
  'carry-jar': { code: 'stand', holds: 'jar' },
  // Nephi in Laban's garments (1 Ne 4:19–21).
  'garments-command': { code: 'raised', holds: 'sword', dress: 'laban' },
  'garments-beckon': { code: 'open-arms', holds: 'sword', dress: 'laban' },
  'garments-carry-plates': { code: 'stand', holds: 'plates', dress: 'laban' },
} satisfies Record<string, PoseDef>;

export type Pose = keyof typeof POSES;
export const isPose = (s: string): s is Pose => s in POSES;
export const poseDef = (s: string | undefined): PoseDef | undefined => (s && isPose(s) ? POSES[s] : undefined);
