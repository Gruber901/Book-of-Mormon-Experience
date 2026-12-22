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
  /** Painted poses to show, in order, when the character's sheet lacks this one (before their standing one). */
  alt?: string[];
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
  walk: { code: 'stand', alt: ['carry', 'carry-tools'] },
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
  listen: { code: 'clasped', alt: ['murmur', 'clasped', 'ponder'] },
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
  // Batch 3 (N1, N2, N5, N9, N11).
  quake: { code: 'raised', alt: ['far-look', 'astonished', 'pray'] }, // Lehi before the pillar of fire (1 Ne 1:6)
  overcome: { code: 'stand', lying: true }, // Lehi on his bed (1 Ne 1:7)
  exhort: { code: 'open-arms', alt: ['speak', 'rejoice'] }, // "with all the feeling of a tender parent" (1 Ne 8:37)
  offer: { code: 'raised', alt: ['pray', 'rejoice'] }, // at the altar of stones (1 Ne 2:7)
  lead: { code: 'stand', holds: 'staff', alt: ['walk'] },
  tell: { code: 'open-arms', alt: ['speak'] }, // Lehi telling his dream (1 Ne 8:2)
  ponder: { code: 'clasped', alt: ['listen', 'clasped'] }, // "as I sat pondering in mine heart" (1 Ne 11:1)
  'stretch-hand': { code: 'raised', alt: ['speak', 'point', 'garments-command'] }, // 1 Ne 17:54
  smith: { code: 'clasped' }, // the bellows (1 Ne 17:11)
  build: { code: 'clasped' }, // working the timbers (1 Ne 18:1)
  engrave: { code: 'stand', holds: 'plates', alt: ['read-plates', 'carry-plates'] }, // Nephi's own plates (1 Ne 19:1)
  'carry-tools': { code: 'stand', alt: ['walk'] },
  mock: { code: 'hands-hips', alt: ['complain', 'murmur', 'hands-hips', 'arms-crossed'] },
  shaken: { code: 'raised', alt: ['astonished', 'kneel-wonder'] }, // "the Lord did shake them" (1 Ne 17:54)
  humble: { code: 'clasped', alt: ['kneel-wonder', 'pray', 'hide'] }, // 1 Ne 18:4
  'carry-timber': { code: 'stand', alt: ['walk', 'carry'] },
  plant: { code: 'clasped', alt: ['hide', 'pray'] }, // 1 Ne 18:24
  // Batch 4: Lehi's dream (1 Ne 8).
  'walk-dark': { code: 'clasped', alt: ['pray', 'walk'] }, // "I traveled for the space of many hours in darkness" (8:8)
  partake: { code: 'open-arms', alt: ['rejoice'] }, // "I did go forth and partake of the fruit" (8:11)
  lost: { code: 'clasped', alt: ['creep', 'astonished'] }, // "they knew not whither they should go" (8:21)
  'hold-rod': { code: 'stand', alt: ['walk'] }, // "clinging to the rod of iron" (8:24)
  'turn-away': { code: 'arms-crossed', alt: ['arms-crossed', 'murmur'] }, // "they would not come" (8:18)
  'look-back': { code: 'stand', alt: ['walk', 'flee'] },
  // Batch 6: Ishmael's family joins (1 Ne 7).
  'bound-pray': { code: 'clasped', alt: ['pray'] }, // "I prayed unto the Lord" (7:17)
  loosed: { code: 'open-arms', alt: ['stand'] }, // "the bands were loosed" (7:18)
  plead: { code: 'open-arms', alt: ['listen'] }, // "did plead with my brethren" (7:19)
  forgive: { code: 'open-arms', alt: ['speak'] }, // "I did frankly forgive them" (7:21)
  // Batch 7: the crossing (1 Ne 18). Until its paintings arrive, `alt` shows the nearest one there is.
  unbound: { code: 'open-arms', alt: ['loosed', 'forgive', 'stand'] }, // "they loosed me" (18:20)
  compass: { code: 'raised', alt: ['pray'] }, // "I took the compass" and prayed (18:21)
  guide: { code: 'raised', alt: ['stretch-hand', 'speak'] }, // "I, Nephi, did guide the ship" (18:22)
  merry: { code: 'raised', alt: ['mock'] }, // "to dance, and to sing" (18:9)
  unbind: { code: 'clasped', alt: ['humble'] }, // loosing Nephi (18:20)
  child: { code: 'stand', alt: ['stand'] }, // Jacob and Joseph, born in the wilderness (18:7)
  grieved: { code: 'clasped', alt: ['clasped', 'stand'] }, // "grieved because of the afflictions of their mother" (18:19)
  'sick-bed': { code: 'stand', lying: true, alt: ['overcome'] }, // "brought down ... upon their sick-beds" (18:17)
  // Nephi in Laban's garments (1 Ne 4:19–21).
  'garments-command': { code: 'raised', holds: 'sword', dress: 'laban' },
  'garments-beckon': { code: 'open-arms', holds: 'sword', dress: 'laban' },
  'garments-carry-plates': { code: 'stand', holds: 'plates', dress: 'laban' },
} satisfies Record<string, PoseDef>;

export type Pose = keyof typeof POSES;
export const isPose = (s: string): s is Pose => s in POSES;
export const poseDef = (s: string | undefined): PoseDef | undefined => (s && isPose(s) ? POSES[s] : undefined);
