import { lazy, Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Color } from 'three';
import { Globe } from './globe/Globe';
import { Labels } from './globe/Labels';
import { CameraRig } from './camera/CameraRig';
import { LookController, PostFX, currentLook } from './render/PostFX';
import { useStore } from './state/store';
import { readUrlState } from './urlState';
import { Journeys } from './world/Journeys';
import { Markers } from './world/Markers';
import { StageLoader } from './stage/StageLoader';
import { PlacementPanel, PlacementPicker } from './dev/Placement';
import { TestHooks } from './dev/TestHooks';
import { InfoPanel } from './ui/InfoPanel';
import { Resizers } from './ui/Resizers';
import { MiniMap } from './ui/MiniMap';
import { BeatCaption, FlashbackBanner, StoryPopup, Scrubber, TourControls, useTourKeys } from './ui/Timeline';
import { loadIndex } from './data/content';
import { goToStep } from './state/actions';
import { openPortal, portalOf } from './state/portal';
import { DreamWorld } from './portal/DreamWorld';
import { PALETTE } from './style/palette';


// r3f-perf is a dev tool: in production builds this is null and the import is dropped.
const Perf = import.meta.env.DEV ? lazy(() => import('r3f-perf').then((m) => ({ default: m.Perf }))) : null;

const url = readUrlState();

/** Low quality has no post-processing, so the era grade and the darkness are a DOM overlay. */
function LookOverlay() {
  const tint = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const quality = useStore((s) => s.quality);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (tint.current) {
        tint.current.style.background = `#${currentLook.tint.getHexString()}`;
        tint.current.style.opacity = quality === 'low' ? String(currentLook.tintStrength) : '0';
      }
      if (dark.current) dark.current.style.opacity = quality === 'low' ? String(currentLook.dark * 0.97) : '0';
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [quality]);
  return (
    <>
      <div ref={tint} className="overlay" style={{ mixBlendMode: 'multiply' }} />
      <div ref={dark} className="overlay" style={{ background: '#000' }} />
    </>
  );
}

/** Marks the scene as drawn (for tests and the screenshot tool) a few frames after everything loads. */
function ReadySignal() {
  const frames = useRef(0);
  useFrame(({ gl }) => {
    if (++frames.current !== 10) return;
    const w = window as { __sceneReady?: boolean; __renderer?: unknown };
    w.__sceneReady = true;
    if (import.meta.env.DEV) w.__renderer = gl; // for performance checks in dev
  });
  return null;
}

function Background() {
  // A deep evening blue, a little warmer in the golden years.
  const base = new Color('#22344a');
  const warm = new Color('#3a3346');
  // A vision world floats in mist, brightening as the dream comes to the tree.
  const mist = new Color(PALETTE.slate).multiplyScalar(0.6);
  const bright = new Color(PALETTE.parchment);
  useFrame(({ scene }) => {
    if (!(scene.background instanceof Color)) scene.background = base.clone();
    const { portal, beat } = useStore.getState();
    if (portal) (scene.background as Color).copy(mist).lerp(bright, beat === 0 ? 0 : Math.min(1, 0.4 + currentLook.glow * 0.6));
    else (scene.background as Color).copy(base).lerp(warm, currentLook.glow);
  });
  return null;
}

/** The DOM interface around the canvas: panel, timeline, banner. */
function Chrome() {
  useTourKeys();
  // A ?step= in the URL opens that step (tests, shared links), arriving without a flight.
  useEffect(() => {
    if (url.portal)
      return void loadIndex().then((index) => {
        const p = portalOf(index, url.portal!);
        if (p?.beats.length) openPortal(index, p, url.beat);
      });
    if (!url.step) return;
    loadIndex().then((index) => {
      goToStep(index, url.step!, { fly: false, beat: url.beat });
      const s = index.steps.find((x) => x.id === url.step);
      if (s && !url.view.focus) import('./state/actions').then(({ cameraFor }) => useStore.getState().flyTo({ ...cameraFor(index, s, useStore.getState().beat), instant: true }));
    });
  }, []);
  return (
    <>
      <InfoPanel />
      <BeatCaption />
      <StoryPopup />
      <FlashbackBanner />
      <div className="timeline">
        <TourControls />
        <Scrubber />
      </div>
      <Resizers />
      <MiniMap />
    </>
  );
}

/** The globe and its stages, or in their place an open vision's world. */
function World() {
  const portal = useStore((s) => s.portal);
  if (portal) return <DreamWorld id={portal} />;
  return (
    <>
      <Globe />
      <Labels />
      <Journeys />
      <Markers />
      <StageLoader />
    </>
  );
}

function Veil() {
  const veil = useStore((s) => s.veil);
  return <div className="overlay veil" style={{ opacity: veil ? 1 : 0 }} />;
}

export function App() {
  const quality = useStore((s) => s.quality);
  const setQuality = useStore((s) => s.setQuality);
  const showNames = useStore((s) => s.showNames);
  const setShowNames = useStore((s) => s.setShowNames);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      // Dev: M toggles the coda's morph to the real Americas.
      if (e.key === 'm' && import.meta.env.DEV) useStore.getState().setMorph(useStore.getState().morph > 0.5 ? 0 : 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app">
      <Canvas
        className="scene"
        camera={{ fov: 40, near: 1, far: 50000, position: [0, 0, 20000] }}
        dpr={quality === 'high' ? [1, 2] : 1}
        gl={{ antialias: quality !== 'high', powerPreference: 'high-performance' }}
        flat={false}
      >
        <Suspense fallback={null}>
          <Background />
          <CameraRig initial={url.view} />
          <World />
          <LookController />
          <PostFX />
          <PlacementPicker />
          <TestHooks />
          <ReadySignal />
        </Suspense>
        {Perf && url.perf && (
          <Suspense fallback={null}>
            <Perf position="bottom-left" />
          </Suspense>
        )}
      </Canvas>
      <LookOverlay />
      <Veil />
      <Suspense fallback={<div className="loading-screen">Opening the record…</div>}>
        <Chrome />
      </Suspense>
      <PlacementPanel />
      <button className="quality names" aria-pressed={showNames} onClick={() => setShowNames(!showNames)} title="Show everyone's name (or hover over a figure)">
        {showNames ? 'Hide names' : 'Show names'}
      </button>
      <button className="quality" onClick={() => setQuality(quality === 'high' ? 'low' : 'high')} title="Graphics quality">
        {quality === 'high' ? 'Quality: High' : 'Quality: Low'}
      </button>
    </div>
  );
}


