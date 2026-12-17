// The New World is drawn larger than it is authored (a user decision, docs/decisions.md): only the story's
// lands matter, and the New World carries most of the book. Authors write true distances (geography.md,
// the travel-time tests); the world and content builds pass every New World coordinate through
// enlargeNewWorld, so the app only ever sees the enlarged positions.
//
// The map is radial about the land's centre: a plain scale by NW_SCALE out to INNER_KM (beyond the whole
// landmass), then easing back to no change at OUTER_KM, so ocean waypoints and the rest of the globe
// stay where they are and nothing folds over.

/** How much larger the New World is drawn. */
export const NW_SCALE = 1.6;
/** The centre of the authored landmass. */
export const NW_CENTER = { lat: 10.85, lon: -89.9 } as const;
/** Authored distance from the centre (km) within which the scale is exact; the land reaches 1167 km. */
const INNER_KM = 1250;
/** Authored distance from the centre (km) beyond which nothing moves. */
const OUTER_KM = 3400;

const KM_PER_DEG = 111.32;
const COS = Math.cos((NW_CENTER.lat * Math.PI) / 180);

/** Distance scale at an authored distance r (km) from the centre: displayed distance = r * factor(r). */
function displayedKm(r: number) {
  if (r <= INNER_KM) return r * NW_SCALE;
  if (r >= OUTER_KM) return r;
  const a = INNER_KM * NW_SCALE;
  return a + ((r - INNER_KM) / (OUTER_KM - INNER_KM)) * (OUTER_KM - a);
}

/** Authored lat/lon to displayed lat/lon. Points far from the New World come back unchanged. */
export function enlargeNewWorld(lat: number, lon: number): [number, number] {
  let dLon = lon - NW_CENTER.lon;
  if (dLon > 180) dLon -= 360;
  if (dLon < -180) dLon += 360;
  const x = dLon * KM_PER_DEG * COS, y = (lat - NW_CENTER.lat) * KM_PER_DEG;
  const r = Math.hypot(x, y);
  if (r >= OUTER_KM || r === 0) return [lat, lon];
  const k = displayedKm(r) / r;
  return [NW_CENTER.lat + (y * k) / KM_PER_DEG, NW_CENTER.lon + (x * k) / (KM_PER_DEG * COS)];
}

/**
 * Enlarges every {lat, lon} object found anywhere inside a JSON-like value, in place, and scales the
 * framing distance (`viewKm`) of New World regions. Used by the content build on its output.
 */
export function enlargeAll<T>(value: T): T {
  const visit = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(visit);
    if (!v || typeof v !== 'object') return;
    const o = v as Record<string, unknown>;
    if (typeof o.lat === 'number' && typeof o.lon === 'number') [o.lat, o.lon] = enlargeNewWorld(o.lat, o.lon);
    if (o.world === 'new' && typeof o.viewKm === 'number') o.viewKm *= NW_SCALE;
    for (const k of Object.keys(o)) if (k !== 'lat' && k !== 'lon') visit(o[k]);
  };
  visit(value);
  return value;
}
