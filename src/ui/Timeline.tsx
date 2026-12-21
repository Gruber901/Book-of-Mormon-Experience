// The bottom bar: the scrubber (true chronology, one equal slot per step, storyboard §3) and the tour
// controls (Previous, Play, Next; reading or chronological order), plus the flashback banner.
import { Suspense, use, useEffect, useMemo, useRef, useState } from 'react';
import { loadIndex } from '../data/content';
import { formatYear } from '../data/time';
import { useStore } from '../state/store';
import { goToStep, tourStep } from '../state/actions';
import { beatDwell, scrubberLayout } from '../state/timeline';
import { portalOf } from '../state/portal';
import { ScrollIcon } from './InfoPanel';
import { Verses } from './Verses';

function Star() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>
      <path d="M10 1 L12.2 7.6 L19 7.8 L13.6 11.9 L15.6 18.6 L10 14.6 L4.4 18.6 L6.4 11.9 L1 7.8 L7.8 7.6 Z" fill="#fff6dc" stroke="#d8b04a" strokeWidth="1.2" />
    </svg>
  );
}

export function Scrubber() {
  const index = use(loadIndex());
  const stepId = useStore((s) => s.stepId);
  const mode = useStore((s) => s.mode);
  const layout = useMemo(() => scrubberLayout(index.steps, index.eras), [index]);
  const bar = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const current = stepId ? index.steps.findIndex((s) => s.id === stepId) : -1;
  const shown = drag ?? current;
  const visitIndex = index.steps.findIndex((s) => s.year === 34 && s.era === 'christ');
  // While the camera travels a journey, the year counts along with it.
  const travelYear = useStore((s) => (s.travel?.moving ? Math.floor(s.travel.time) || 1 : null));

  const posToIndex = (clientX: number) => {
    const r = bar.current!.getBoundingClientRect();
    return layout.indexAt((clientX - r.left) / r.width);
  };
  const commit = (i: number) => goToStep(index, index.steps[i].id, { fly: mode === 'tour' });

  return (
    <div
      className="scrubber"
      ref={bar}
      role="slider"
      tabIndex={0}
      aria-label="Timeline"
      aria-valuemin={0}
      aria-valuemax={index.steps.length - 1}
      aria-valuenow={Math.max(0, shown)}
      aria-valuetext={shown >= 0 ? `${index.steps[shown].title}, ${formatYear(index.steps[shown].year, index.steps[shown].approx)}` : 'Not started'}
      data-testid="scrubber"
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        const i = posToIndex(e.clientX);
        setDrag(i);
        // While dragging, time follows the thumb; the camera flies on release.
        goToStep(index, index.steps[i].id, { fly: false });
      }}
      onPointerMove={(e) => {
        const i = posToIndex(e.clientX);
        setHover(i);
        if (drag !== null && i !== drag) {
          setDrag(i);
          goToStep(index, index.steps[i].id, { fly: false });
        }
      }}
      onPointerUp={() => {
        if (drag !== null) commit(drag);
        setDrag(null);
      }}
      onPointerLeave={() => setHover(null)}
      onKeyDown={(e) => {
        // Arrow keys step through time (chronological), whatever the tour order.
        const i = Math.max(0, current);
        const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? index.steps.length - 1 : null;
        if (to === null) return;
        e.preventDefault();
        e.stopPropagation();
        if (to >= 0 && to < index.steps.length) commit(to);
      }}
    >
      {layout.bands.map((b) => (
        <div
          key={b.era.id + b.from}
          className={`band${b.era.mood === 'golden' ? ' golden' : ''}`}
          style={{ left: `${b.from * 100}%`, width: `${(b.to - b.from) * 100}%`, background: b.era.color }}
          title={b.era.name}
        />
      ))}
      {index.steps.map((s, i) => (
        <div key={s.id} className={`tick ${s.kind}${i === current ? ' current' : ''}`} style={{ left: `${(layout.x(i) + layout.slot / 2) * 100}%` }}>
          {s.teachings.length > 0 && (
            <span className="tick-scroll" title={`Teaching: ${s.title}`}>
              <ScrollIcon />
            </span>
          )}
        </div>
      ))}
      {visitIndex >= 0 && (
        <span className="visit-star" style={{ left: `${(layout.x(visitIndex) + layout.slot / 2) * 100}%` }} title="The visit of Jesus Christ, AD 34">
          <Star />
        </span>
      )}
      {shown >= 0 && (
        <div className="thumb" style={{ left: `${(layout.x(shown) + layout.slot / 2) * 100}%` }}>
          <span className="year-label" data-testid="year-label">
            {travelYear !== null && drag === null ? formatYear(travelYear) : formatYear(index.steps[shown].year, index.steps[shown].approx)}
          </span>
        </div>
      )}
      {hover !== null && drag === null && (
        <div className="hover-label" style={{ left: `${(layout.x(hover) + layout.slot / 2) * 100}%` }}>
          {index.steps[hover].step} · {index.steps[hover].title}
        </div>
      )}
    </div>
  );
}

export function TourControls() {
  const index = use(loadIndex());
  const { playing, order, mode, stepId, beat } = useStore();
  const { setPlaying, setOrder, setMode } = useStore.getState();

  // Play: advance after the beat's (or the step's) dwell time, counted from the end of any journey travel.
  const travelling = useStore((s) => !!s.travel?.moving);
  useEffect(() => {
    if (!playing || travelling) return;
    const step = stepId ? index.steps.find((s) => s.id === stepId) : undefined;
    const t = setTimeout(() => tourStep(index, 1), (step ? beatDwell(step, beat) : 0.5) * 1000);
    return () => clearTimeout(t);
  }, [playing, travelling, stepId, beat, index]);

  return (
    <div className="tour">
      <button onClick={() => tourStep(index, -1)} aria-label="Previous" title="Previous (←)">
        ‹
      </button>
      <button className="play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'} title="Play (space)">
        {playing ? '❚❚' : '▶'}
      </button>
      <button onClick={() => tourStep(index, 1)} aria-label="Next" title="Next (→)">
        ›
      </button>
      <label className="toggle" title="Reading order follows the book; chronological follows time.">
        <select value={order} onChange={(e) => setOrder(e.target.value as typeof order)} aria-label="Tour order">
          <option value="reading">Reading order</option>
          <option value="chronological">Chronological</option>
        </select>
      </label>
      <label className="toggle" title="Tour flies the camera to each step; explore leaves the camera to you.">
        <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Mode">
          <option value="tour">Tour</option>
          <option value="explore">Explore</option>
        </select>
      </label>
    </div>
  );
}

/** Names a jump in time when the tour (in reading order) moves back or far forward. */
/** The current beat's verse, as a storybook caption strip over the scene. */
export function BeatCaption() {
  const index = use(loadIndex());
  const stepId = useStore((s) => s.stepId);
  const beat = useStore((s) => s.beat);
  const portal = useStore((s) => s.portal);
  const step = stepId ? index.steps.find((s) => s.id === stepId) : undefined;
  const caption = portal ? portalOf(index, portal)?.beats[beat]?.caption : step?.kind === 'moment' ? step.beats[beat]?.caption : undefined;
  if (!caption) return null;
  return (
    <div className="beat-caption" role="status" data-testid="beat-caption" key={`${portal ?? stepId}:${beat}`}>
      {caption}
    </div>
  );
}

/** A step told without a scene: its painted card rises over the place with one verse, then fades. */
export function StoryPopup() {
  const index = use(loadIndex());
  const stepId = useStore((s) => s.stepId);
  const portal = useStore((s) => s.portal);
  const [missing, setMissing] = useState('');
  const step = stepId ? index.steps.find((s) => s.id === stepId) : undefined;
  const popup = !portal && step?.kind === 'moment' ? step.popup : undefined;
  if (!popup) return null;
  return (
    <figure className="story-popup" data-testid="story-popup" key={stepId}>
      {missing === popup.art ? <div className="story-popup-blank">{step!.title}</div> : <img src={`/art/objects/${popup.art}.webp`} alt={step!.title} onError={() => setMissing(popup.art)} />}
      <figcaption>
        <Suspense fallback={null}>
          <Verses refs={[popup.verse]} />
        </Suspense>
      </figcaption>
    </figure>
  );
}

export function FlashbackBanner() {
  const index = use(loadIndex());
  const stepId = useStore((s) => s.stepId);
  const order = useStore((s) => s.order);
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const step = stepId ? index.steps.find((s) => s.id === stepId) : undefined;
    if (!step?.banner || order !== 'reading') return setText(null);
    setText(step.banner);
    const t = setTimeout(() => setText(null), 6000);
    return () => clearTimeout(t);
  }, [stepId, order, index]);
  if (!text) return null;
  return (
    <div className="flashback" role="status" data-testid="flashback-banner">
      {text}
    </div>
  );
}

/** Global keys: ← → for the tour, space for Play. */
export function useTourKeys() {
  const index = use(loadIndex());
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t.closest('.scrubber')) return;
      if (e.key === 'ArrowRight') tourStep(index, 1);
      else if (e.key === 'ArrowLeft') tourStep(index, -1);
      else if (e.key === ' ') {
        e.preventDefault();
        useStore.getState().setPlaying(!useStore.getState().playing);
      } else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index]);
}
