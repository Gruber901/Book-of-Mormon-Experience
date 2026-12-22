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
  'house-open', // a house with its front and roof cut away, a bed inside (Lehi's house, 1 Ne 1:7)
  'stream', // a river segment with banks and reeds, 40 m (the river Laman, 1 Ne 2:6)
  'sea', // the sea's edge: wet sand, foam and shallows, 120 m of shore; the water lies to the piece's south
  'forge', // a smith's hearth with a skin bellows and an anvil stone (1 Ne 17:11)
  'ore', // an outcrop of ore; variant gold or copper (1 Ne 17:16, 18:25)
  'timber', // a stack of hewn timbers (1 Ne 18:1)
  'field', // a tilled field with young shoots (1 Ne 18:24)
  'beast', // an animal; variant cow, ox, ass, horse, goat or wild-goat (1 Ne 18:25)
  'swell', // crests of foam on the open sea round a ship
  'ship-frame', // Nephi's ship being built: keel, ribs and scaffolding (1 Ne 18:1)
  'tree-fruit', // a fruit tree (Bountiful, 1 Ne 17:5)
  'bed', // a low bed with blankets
] as const;

export type KitPiece = (typeof KIT_PIECES)[number];
export const isKitPiece = (s: string): s is KitPiece => (KIT_PIECES as readonly string[]).includes(s);
