// Types and loaders for the bundles written by tools/build-content.ts (public/data/).
import type * as S from './schema';
import type { LatLon } from '../globe/geo';

export type StageSummary = Omit<S.StageT, 'elements' | 'anchor'> & { anchor: LatLon; elementCount: number };
type StepExtras = { elementCount: number; teachings: string[]; banner?: string };
export type MomentStep = Omit<S.MomentT, 'elements'> & StepExtras;
export type CardStep = S.ChronicleCardT & StepExtras;
export type Step = MomentStep | CardStep;

export type ContentIndex = {
  generated: string;
  eras: S.EraT[];
  regions: S.RegionT[];
  locations: S.LocationT[];
  characters: S.CharacterT[];
  objects: S.ArtifactT[];
  records: S.RecordT[];
  journeys: S.JourneyT[];
  teachings: S.TeachingT[];
  portals: S.VisionPortalT[];
  stages: StageSummary[];
  /** Chronological (scrubber) order. */
  steps: Step[];
  readingOrder: string[];
  uncoveredChapters: string[];
};

export type StageBundle = { stage: S.StageT & { anchor: LatLon }; moments: Record<string, S.ElementT[]> };
/** Verses of one book, keyed by "book.chapter.verse". */
export type BookVerses = Record<string, string>;

let index: Promise<ContentIndex> | null = null;
export const loadIndex = (): Promise<ContentIndex> => (index ??= fetch('/data/index.json').then((r) => r.json()));

const stageCache = new Map<string, Promise<StageBundle>>();
export function loadStage(id: string): Promise<StageBundle> {
  let p = stageCache.get(id);
  if (!p) {
    p = fetch(`/data/stages/${id}.json`).then((r) => {
      if (!r.ok) throw new Error(`stage ${id}: ${r.status}`);
      return r.json();
    });
    stageCache.set(id, p);
  }
  return p;
}

const bookCache = new Map<string, Promise<BookVerses>>();
export function loadBook(book: string): Promise<BookVerses> {
  let p = bookCache.get(book);
  if (!p) bookCache.set(book, (p = fetch(`/data/scripture/${book}.json`).then((r) => r.json())));
  return p;
}
