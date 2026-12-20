// The app's one store (zustand). Everything the renderer and the UI share lives here; derived values
// (the current year, the era, the look) are computed from the step, never stored twice.
import { create } from 'zustand';
import type { LatLon } from '../globe/geo';
import type { MomentLighting } from './look';

export type Quality = 'high' | 'low';
export type Mode = 'tour' | 'explore' | 'portal';
export type Order = 'reading' | 'chronological';

/** Where the camera should go: a point, a distance from the surface (km), tilt and heading (degrees). */
export type CameraTarget = {
  at: LatLon;
  distanceKm: number;
  tilt?: number;
  heading?: number;
  instant?: boolean;
  /** Travel along this stretch of a journey on the way (src/state/travel.ts); `holdTime` is the story time once there. */
  route?: { points: LatLon[]; times: number[]; holdTime: number };
  /** Once there, wait for this stage's scene to finish appearing, then fly on to `target` (a big stage's overview first). */
  then?: { stage: string; target: CameraTarget };
};

/** Story time while the camera travels a journey: it overrides the step's time for drawing journeys. */
export type Travel = { time: number; moving: boolean } | null;

export type Selection = { kind: 'step' | 'teaching' | 'location' | 'stage' | 'hotspot'; id: string; title?: string; text?: string; refs?: string[] } | null;

/** What placement mode last picked: a point on the globe and, inside an open stage, its offset in metres. */
export type PlacementHit = { lat: number; lon: number; stage?: string; offset?: [number, number] } | null;

type State = {
  /** The current step id (moment or card). */
  stepId: string | null;
  /** The current beat of the step (0 when it has none). */
  beat: number;
  /** The year shown when no step pins it (scrubbing between steps). */
  year: number;
  mode: Mode;
  order: Order;
  playing: boolean;
  selection: Selection;
  cameraTarget: CameraTarget | null;
  /** Lighting preset from the current moment, if any. */
  lighting: MomentLighting | undefined;
  /** 0..1, the X1 morph to the real Americas. Driven by the coda, or by hand in dev. */
  morph: number;
  quality: Quality;
  /** Show every standee's name (otherwise names show on hover or click). */
  showNames: boolean;
  placement: boolean;
  placementHit: PlacementHit;
  /** The stage currently open as a diorama. */
  openStage: string | null;
  travel: Travel;
  /** The vision world open in place of the globe (src/state/portal.ts); `beat` is then its beat. */
  portal: string | null;
  /** The white fade while passing into or out of a vision. */
  veil: boolean;

  setStep(id: string | null, year?: number, lighting?: MomentLighting, beat?: number): void;
  setBeat(beat: number, lighting?: MomentLighting): void;
  setYear(year: number): void;
  setMode(mode: Mode): void;
  setOrder(order: Order): void;
  setPlaying(playing: boolean): void;
  select(selection: Selection): void;
  flyTo(target: CameraTarget): void;
  setMorph(morph: number): void;
  setQuality(q: Quality): void;
  setShowNames(on: boolean): void;
  setPlacement(on: boolean): void;
  setPlacementHit(hit: PlacementHit): void;
  setOpenStage(id: string | null): void;
  setTravel(travel: Travel): void;
  setPortal(portal: string | null): void;
  setVeil(veil: boolean): void;
};

const savedQuality = (typeof localStorage !== 'undefined' && (localStorage.getItem('quality') as Quality | null)) || 'high';

export const useStore = create<State>((set) => ({
  stepId: null,
  beat: 0,
  year: -600,
  mode: 'tour',
  order: 'reading',
  playing: false,
  selection: null,
  cameraTarget: null,
  lighting: undefined,
  morph: 0,
  quality: savedQuality,
  showNames: false,
  placement: false,
  placementHit: null,
  openStage: null,
  travel: null,
  portal: null,
  veil: false,

  setStep: (stepId, year, lighting, beat = 0) => set((s) => ({ stepId, year: year ?? s.year, lighting, beat, travel: null })),
  setBeat: (beat, lighting) => set({ beat, lighting }),
  setYear: (year) => set({ year }),
  setMode: (mode) => set({ mode }),
  setOrder: (order) => set({ order }),
  setPlaying: (playing) => set({ playing }),
  select: (selection) => set({ selection }),
  flyTo: (cameraTarget) => set({ cameraTarget }),
  setMorph: (morph) => set({ morph: Math.max(0, Math.min(1, morph)) }),
  setShowNames: (showNames) => set({ showNames }),
  setQuality: (quality) => {
    if (typeof localStorage !== 'undefined') localStorage.setItem('quality', quality);
    set({ quality });
  },
  setPlacement: (placement) => set({ placement, placementHit: null }),
  setPlacementHit: (placementHit) => set({ placementHit }),
  setOpenStage: (openStage) => set({ openStage }),
  setPortal: (portal) => set({ portal }),
  setVeil: (veil) => set({ veil }),
  setTravel: (travel) => set({ travel }),
}));
