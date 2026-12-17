// Years are stored as authors write them: negative = BC, positive = AD, no year 0.
// (-600 = "600 BC", 34 = "AD 34"). Spans that cross 1 BC → AD 1 are off by one year, which is fine here.
export type Year = number;

export interface TimeRange {
  from: Year;
  to: Year;
  approx?: boolean;
  textDate?: string;
}

export function isActive(range: TimeRange | undefined, year: Year): boolean {
  if (!range) return true;
  return year >= range.from && year <= range.to;
}

/** 0..1 visibility that ramps in/out over `fade` years around a range's edges. */
export function activeOpacity(range: TimeRange | undefined, year: Year, fade = 1): number {
  if (!range) return 1;
  if (fade <= 0) return isActive(range, year) ? 1 : 0;
  const fadeIn = (year - (range.from - fade)) / fade;
  const fadeOut = (range.to + fade - year) / fade;
  return Math.max(0, Math.min(1, fadeIn, fadeOut));
}

export function formatYear(year: Year, approx = false): string {
  const prefix = approx ? 'c. ' : '';
  return year < 0 ? `${prefix}${-year} BC` : `${prefix}AD ${year}`;
}
