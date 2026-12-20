// The side panel: the current moment card, its teachings (three levels, storyboard §4), and whatever
// was clicked (a hotspot or a place).
import { Suspense, use, useState } from 'react';
import { loadIndex, type ContentIndex } from '../data/content';
import type { TeachingT } from '../data/schema';
import type { BeatSummary } from '../data/content';
import { formatYear } from '../data/time';
import { useStore } from '../state/store';
import { goToBeat } from '../state/actions';
import { goToPortalBeat, leavePortal, portalOf } from '../state/portal';
import { RefList, Span, Verses } from './Verses';

const OPENED_KEY = 'teachings-opened';
const opened = (): Set<string> => new Set(JSON.parse(localStorage.getItem(OPENED_KEY) ?? '[]'));
function markOpened(id: string) {
  const s = opened();
  s.add(id);
  localStorage.setItem(OPENED_KEY, JSON.stringify([...s]));
}

function names(index: ContentIndex, ids: string[]) {
  return ids.map((id) => index.characters.find((c) => c.id === id)?.name ?? id).join(', ');
}

function TeachingCard({ teaching, index }: { teaching: TeachingT; index: ContentIndex }) {
  const [level, setLevel] = useState(1);
  const [done, setDone] = useState(() => opened().has(teaching.id));
  const open = (l: number) => {
    setLevel(l);
    markOpened(teaching.id);
    setDone(true);
  };
  return (
    <section className="teaching" data-testid="teaching-card">
      <header>
        <span className="scroll-icon" aria-hidden>
          <ScrollIcon />
        </span>
        <h3>
          {teaching.title} {done && <span className="check" title="Opened">✓</span>}
        </h3>
      </header>
      <p className="meta">
        {names(index, teaching.speakers)} · to {teaching.audience} · <RefList refs={teaching.refs} />
      </p>
      <p>{teaching.summary}</p>
      {teaching.testifiesOfChrist && <p className="christ-note">This teaching testifies of Jesus Christ.</p>}
      <div className="levels">
        {level < 2 && teaching.keyVerses.length > 0 && <button onClick={() => open(2)}>Key verses</button>}
        {level < 3 && <button onClick={() => open(3)}>Full text</button>}
        {level > 1 && <button onClick={() => setLevel(1)}>Close</button>}
      </div>
      <Suspense fallback={<p className="loading">Loading the text…</p>}>
        {level === 2 && <Verses refs={teaching.keyVerses} />}
        {level === 3 && <Verses refs={teaching.refs} highlight={teaching.keyVerses} />}
      </Suspense>
    </section>
  );
}

export function ScrollIcon() {
  return (
    <svg viewBox="0 0 16 12" width="16" height="12">
      <rect x="3" y="2" width="10" height="8" rx="1" fill="#f3e9d2" stroke="#7a5b45" />
      <circle cx="3" cy="6" r="2.4" fill="#d9a441" stroke="#7a5b45" />
      <circle cx="13" cy="6" r="2.4" fill="#d9a441" stroke="#7a5b45" />
    </svg>
  );
}

/** A beat's title and its key verses in full (the record's own words); paraphrase only where there are none. */
function BeatText({ beat }: { beat: BeatSummary | undefined }) {
  if (!beat) return null;
  return (
    <>
      <p className="beat-title">{beat.title}</p>
      {beat.keyVerses.length > 0 ? (
        <Suspense fallback={<p className="loading">Loading the text…</p>}>
          <div className="key-verses" data-testid="beat-verses">
            <Verses refs={beat.keyVerses} />
          </div>
        </Suspense>
      ) : (
        beat.text && <p>{beat.text}</p>
      )}
      <p className="meta">
        <RefList refs={beat.refs} />
      </p>
    </>
  );
}

function Selection() {
  const selection = useStore((s) => s.selection);
  const select = useStore((s) => s.select);
  if (!selection || selection.kind === 'step') return null;
  return (
    <section className="selection" data-testid="selection-card">
      <button className="close" onClick={() => select(null)} aria-label="Close">
        ×
      </button>
      <h3>{selection.title}</h3>
      {selection.refs && (
        <p className="meta">
          <RefList refs={selection.refs} />
        </p>
      )}
      {selection.text && <p>{selection.text}</p>}
      {selection.refs && (
        <Suspense fallback={<p className="loading">Loading the text…</p>}>
          <Verses refs={selection.refs} />
        </Suspense>
      )}
    </section>
  );
}

/** An open vision's card in place of the moment's: its scenes, the beat's verses, and its symbols. */
function PortalCard({ index, id, beatNo }: { index: ContentIndex; id: string; beatNo: number }) {
  const p = portalOf(index, id);
  const select = useStore((s) => s.select);
  if (!p) return null;
  const from = (f?: string) => (f ? p.beats.findIndex((b) => b.id === f) : 0);
  const symbols = p.symbols.filter((x) => from(x.from) <= beatNo);
  return (
    <section className="moment" data-testid="portal-card">
      <p className="kicker">A vision · {p.summary}</p>
      <h2>{p.title}</h2>
      <div className="beat" data-testid="beat-card">
        <div className="beats" role="group" aria-label="Scenes">
          {p.beats.map((b, i) => (
            <button key={b.id} className={`dot${i === beatNo ? ' on' : ''}`} title={b.title} aria-label={`Scene ${i + 1}: ${b.title}`} aria-pressed={i === beatNo} onClick={() => goToPortalBeat(index, i)} />
          ))}
          <span>
            Scene {beatNo + 1} of {p.beats.length}
          </span>
        </div>
        <BeatText beat={p.beats[beatNo]} />
      </div>
      {symbols.length > 0 && (
        <p className="meta symbols">
          {symbols.map((x) => (
            <button key={x.label} className="link" onClick={() => select({ kind: 'hotspot', id: `symbol-${x.id ?? x.label}`, title: x.label, text: x.meaning ?? '', refs: x.refs })}>
              {x.label}
            </button>
          ))}
        </p>
      )}
      <div className="levels">
        <button onClick={() => leavePortal(index)}>Leave the dream</button>
      </div>
    </section>
  );
}

export function InfoPanel() {
  const index = use(loadIndex());
  const portal = useStore((s) => s.portal);
  const stepId = useStore((s) => s.stepId);
  const beatNo = useStore((s) => s.beat);
  const [reading, setReading] = useState<string | null>(null);
  const step = stepId ? index.steps.find((s) => s.id === stepId) : undefined;
  const era = step && index.eras.find((e) => e.id === step.era);
  const teachings = step ? index.teachings.filter((t) => t.moment === step.id) : [];

  return (
    <aside className="panel" data-testid="info-panel">
      <Selection />
      {portal && <PortalCard index={index} id={portal} beatNo={beatNo} />}
      {!step && !portal && (
        <section className="welcome">
          <h2>The Book of Mormon</h2>
          <p>Another Testament of Jesus Christ, told as a journey across the lands of the record.</p>
          <p className="hint">Press Next to begin, or drag the timeline.</p>
        </section>
      )}
      {step && !portal && (
        <section className="moment" key={step.id} data-testid="moment-card">
          <p className="kicker">
            <span className="era-chip" style={{ background: era?.color }} />
            {step.step} · {era?.name} · {step.undated ? 'undated' : formatYear(step.year, step.approx)}
            {step.until ? `–${formatYear(step.until)}` : ''}
          </p>
          {step.chapterTitle && <p className="chapter-title">{step.chapterTitle}</p>}
          <h2>{step.title}</h2>
          {step.kind === 'card' && step.placeholder && <p className="placeholder-note">This card is a placeholder and will be written later.</p>}
          <p className="chapters" data-testid="step-chapters">
            <Suspense fallback={<RefList refs={step.refs} />}>
              <Span refs={step.refs} />
            </Suspense>
          </p>
          {step.summary && <p>{step.summary}</p>}
          {step.kind === 'moment' && step.beats.length > 1 && (
            <div className="beat" data-testid="beat-card">
              <div className="beats" role="group" aria-label="Scenes">
                {step.beats.map((b, i) => (
                  <button key={b.id} className={`dot${i === beatNo ? ' on' : ''}`} title={b.title} aria-label={`Scene ${i + 1}: ${b.title}`} aria-pressed={i === beatNo} onClick={() => goToBeat(index, i)} />
                ))}
                <span>
                  Scene {beatNo + 1} of {step.beats.length}
                </span>
              </div>
              <BeatText beat={step.beats[beatNo]} />
            </div>
          )}
          {step.kind === 'moment' && step.beats.length === 1 && <BeatText beat={step.beats[0]} />}
          <div className="levels">
            {reading !== step.id ? <button onClick={() => setReading(step.id)}>Read the chapters</button> : <button onClick={() => setReading(null)}>Hide the text</button>}
          </div>
          {reading === step.id && (
            <Suspense fallback={<p className="loading">Loading the text…</p>}>
              <Verses refs={step.refs} />
            </Suspense>
          )}
        </section>
      )}
      {!portal && teachings.map((t) => (
        <TeachingCard key={t.id} teaching={t} index={index} />
      ))}
    </aside>
  );
}
