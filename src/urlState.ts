// Optional URL parameters, for screenshots, tests and sharing a view:
//   ?lat=31.78&lon=35.22&d=900&tilt=50&heading=0   camera view (d = distance in km)
//   &year=-590  &step=n3-plates-of-brass  &beat=2 (1-based)  &portal=tree-of-life (opens a vision world; &beat is then its beat)  &morph=1  &quality=low  &light=darkness  &perf
import type { View } from './camera/view';
import { useStore, type Quality } from './state/store';
import type { MomentLighting } from './state/look';

export function readUrlState() {
  const q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
  const num = (k: string) => (q.has(k) ? Number(q.get(k)) : undefined);
  const view: Partial<View> = {};
  const lat = num('lat'), lon = num('lon');
  if (lat !== undefined && lon !== undefined) view.focus = { lat, lon };
  if (num('d') !== undefined) view.distanceKm = num('d');
  if (num('tilt') !== undefined) view.tilt = num('tilt');
  if (num('heading') !== undefined) view.heading = num('heading');

  const s = useStore.getState();
  if (num('year') !== undefined) s.setYear(num('year')!);
  if (num('morph') !== undefined) s.setMorph(num('morph')!);
  if (q.get('quality') === 'low' || q.get('quality') === 'high') s.setQuality(q.get('quality') as Quality);
  if (q.has('light')) s.setStep(null, undefined, q.get('light') as MomentLighting);
  return { view, step: q.get('step') ?? undefined, portal: q.get('portal') ?? undefined, beat: num('beat') !== undefined ? Math.max(0, num('beat')! - 1) : undefined, perf: q.has('perf') };
}
