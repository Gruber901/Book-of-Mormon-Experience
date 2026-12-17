// The architecture kit's piece names. Content may only use these in `type: kit` elements; the content build
// checks it, and src/stage/kit.tsx must implement every one (its PIECES record is typed by this list, so tsc checks it).
export const KIT_PIECES = [
  'house', // mud-brick house, flat roof
  'house-large', // two-storey house with courtyard wall
  'houses', // a block of 5–7 houses with alleys, about 26 × 24 m
  'wall', // stone city wall segment, 40 m
  'wall-low', // plastered courtyard wall segment, 40 m (a rich man's compound)
  'treasury', // squat stone strongroom with a bronze-banded door (Laban's treasury)
  'gate', // city gate with arch
  'tower', // stone watchtower
  'tent', // nomad fabric tent
  'temple', // stone temple on a stepped platform
  'palisade', // timber palisade segment, 30 m
  'earthwork', // earthwork ridge segment, 40 m
  'ship', // Nephi's ship
  'barge', // Jaredite barge
  'tree', // broadleaf tree
  'palm', // date palm
  'rock', // boulder or outcrop
  'cave', // cave mouth in a rock face
  'altar', // stone altar
  'well', // well or fountain
  'pillar-of-fire', // the pillar of fire (light, not flame)
  'rameumptom', // the Zoramite stand
  'road', // a flat path strip, 40 m
] as const;

export type KitPiece = (typeof KIT_PIECES)[number];
export const isKitPiece = (s: string): s is KitPiece => (KIT_PIECES as readonly string[]).includes(s);
