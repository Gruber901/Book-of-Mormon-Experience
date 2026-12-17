import type { EraT } from './schema';

/** The era a year falls in; where eras overlap at a boundary, the later one wins. */
export function eraOfYear(eras: EraT[], year: number): EraT | undefined {
  let found: EraT | undefined;
  for (const e of eras) if (year >= e.range.from && year <= e.range.to) found = e;
  return found;
}
