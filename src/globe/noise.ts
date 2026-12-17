// Deterministic 3D gradient noise (Perlin's improved noise), used to add terrain detail finer than the
// data maps hold. Pure and seedless, so every tile, the camera and the tests agree on the same ground.

const P = new Uint8Array(512);
{
  // A fixed shuffle (xorshift), so the world is the same on every run.
  const p = Array.from({ length: 256 }, (_, i) => i);
  let s = 0x9e3779b9;
  for (let i = 255; i > 0; i--) {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    const j = (s >>> 0) % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function grad(h: number, x: number, y: number, z: number) {
  const g = h & 15;
  const u = g < 8 ? x : y;
  const v = g < 4 ? y : g === 12 || g === 14 ? x : z;
  return ((g & 1) === 0 ? u : -u) + ((g & 2) === 0 ? v : -v);
}

/** Gradient noise in about -1..1. */
export function noise3(x: number, y: number, z: number): number {
  const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
  const X = fx & 255, Y = fy & 255, Z = fz & 255;
  x -= fx;
  y -= fy;
  z -= fz;
  const u = fade(x), v = fade(y), w = fade(z);
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  return lerp(
    lerp(lerp(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u), lerp(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v),
    lerp(lerp(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u), lerp(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v),
    w,
  );
}

/**
 * Band-limited fractal noise at a point in km: octaves from `maxKm` down to (but not under) `minKm`
 * wavelength, each with amplitude `slope × wavelength`, so every scale has hills of the same steepness.
 * Coarse tiles pass a larger `minKm`, so they never alias detail they can't show.
 */
export function fbm(x: number, y: number, z: number, maxKm: number, minKm: number, slope = 1): number {
  let sum = 0;
  let k = 0;
  for (let l = maxKm; l >= minKm; l *= 0.5, k++) {
    // Offset each octave so their lattices don't line up.
    sum += noise3(x / l + k * 17.13, y / l - k * 9.71, z / l + k * 3.37) * l * slope;
  }
  return sum;
}

/** A 0..1 hash of three numbers, for per-facet jitter and scattering. */
export function hash3(x: number, y: number, z: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}
