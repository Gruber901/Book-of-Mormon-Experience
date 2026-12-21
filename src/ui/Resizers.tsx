import { useEffect, useState } from 'react';

/** A remembered number or flag, kept in localStorage. */
export function useSaved<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => {
    const s = localStorage.getItem(key);
    return s === null ? initial : (JSON.parse(s) as T);
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(v)), [key, v]);
  return [v, setV] as const;
}

/** Drags from a pointer-down, calling move with the pointer's position until release. */
export function drag(e: React.PointerEvent, move: (x: number, y: number) => void) {
  e.preventDefault();
  const onMove = (ev: PointerEvent) => move(ev.clientX, ev.clientY);
  const onUp = () => (window.removeEventListener('pointermove', onMove), window.removeEventListener('pointerup', onUp));
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}

/**
 * Handles to resize or collapse the side panel and the timeline. Sizes live in CSS variables on the root
 * (`--panel-w`, `--timeline-h`), and a collapsed one is hidden by a data attribute (src/index.css).
 */
export function Resizers() {
  const [panelW, setPanelW] = useSaved('ui.panelW', 380);
  const [timelineH, setTimelineH] = useSaved('ui.timelineH', 88);
  const [panelOpen, setPanelOpen] = useSaved('ui.panelOpen', true);
  const [timelineOpen, setTimelineOpen] = useSaved('ui.timelineOpen', true);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--panel-w', `${panelW}px`);
    root.style.setProperty('--timeline-h', `${timelineH}px`);
    root.style.setProperty('--timeline-space', timelineOpen ? `${timelineH + 24}px` : '12px');
    root.dataset.panel = panelOpen ? 'open' : 'closed';
    root.dataset.timeline = timelineOpen ? 'open' : 'closed';
  }, [panelW, timelineH, panelOpen, timelineOpen]);

  // The panel handle is only as tall as the cards it sits beside (`--panel-content-h`).
  useEffect(() => {
    const root = document.documentElement;
    let panel: Element | null = null;
    const ro = new ResizeObserver(() => {
      const last = panel?.lastElementChild as HTMLElement | null;
      root.style.setProperty('--panel-content-h', last ? `${last.offsetTop + last.offsetHeight}px` : '0px');
    });
    const watch = () => {
      panel = document.querySelector('.panel');
      ro.disconnect();
      if (panel) { ro.observe(panel); [...panel.children].forEach((c) => ro.observe(c)); }
    };
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => (ro.disconnect(), mo.disconnect());
  }, []);

  return (
    <>
      {panelOpen && (
        <div className="resize-panel" title="Drag to resize the panel" onPointerDown={(e) => drag(e, (x) => setPanelW(Math.round(Math.min(Math.max(x - 12, 240), window.innerWidth * 0.6))))} />
      )}
      <button className="collapse collapse-panel" onClick={() => setPanelOpen(!panelOpen)} title={panelOpen ? 'Hide the panel' : 'Show the panel'} aria-label={panelOpen ? 'Hide the panel' : 'Show the panel'}>
        {panelOpen ? '‹' : '›'}
      </button>
      {timelineOpen && (
        <div className="resize-timeline" title="Drag to resize the timeline" onPointerDown={(e) => drag(e, (_, y) => setTimelineH(Math.round(Math.min(Math.max(window.innerHeight - y - 12, 64), window.innerHeight * 0.4))))} />
      )}
      <button className="collapse collapse-timeline" onClick={() => setTimelineOpen(!timelineOpen)} title={timelineOpen ? 'Hide the timeline' : 'Show the timeline'} aria-label={timelineOpen ? 'Hide the timeline' : 'Show the timeline'}>
        {timelineOpen ? '⌄' : '⌃'}
      </button>
    </>
  );
}
