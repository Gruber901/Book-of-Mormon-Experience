import { describe, expect, it } from 'vitest';
import { cameraPose, clipPlanes, flight, tierOf, type View } from './view';
import { EARTH_RADIUS, latLonToVec3, vec3ToLatLon } from '../globe/geo';

const JERUSALEM = { lat: 31.78, lon: 35.22 };

describe('camera view', () => {
  it('looks straight down from far away', () => {
    const v: View = { focus: JERUSALEM, distanceKm: 12000, tilt: 45, heading: 0 };
    const { position } = cameraPose(v);
    const ll = vec3ToLatLon(position);
    expect(ll.lat).toBeCloseTo(JERUSALEM.lat, 6);
    expect(ll.lon).toBeCloseTo(JERUSALEM.lon, 6);
    expect(position.length()).toBeCloseTo(EARTH_RADIUS + 12000, 3);
  });

  it('tilts back toward the south when close, facing north', () => {
    const v: View = { focus: JERUSALEM, distanceKm: 2, tilt: 45, heading: 0 };
    const { position, target } = cameraPose(v);
    expect(position.distanceTo(target)).toBeCloseTo(2, 6);
    expect(vec3ToLatLon(position).lat).toBeLessThan(JERUSALEM.lat); // standing south of the target
    expect(position.length()).toBeGreaterThan(target.length()); // and above it
  });

  it('keeps near/far sensible at every altitude', () => {
    for (const alt of [0.5, 5, 150, 3000, 20000]) {
      const { near, far } = clipPlanes(latLonToVec3(JERUSALEM, EARTH_RADIUS + alt));
      expect(near).toBeLessThan(alt);
      expect(far).toBeGreaterThan(alt);
      expect(far / near).toBeLessThan(2e6);
    }
  });

  it('names zoom tiers', () => {
    expect(tierOf(9000)).toBe('globe');
    expect(tierOf(800)).toBe('region');
    expect(tierOf(2)).toBe('stage');
  });

  it('flies over long hops and lands exactly', () => {
    const from: View = { focus: JERUSALEM, distanceKm: 3, tilt: 50, heading: 0 };
    const to: View = { focus: { lat: 8.15, lon: -89.55 }, distanceKm: 3, tilt: 50, heading: 90 };
    const f = flight(from, to);
    expect(f.at(0.5).distanceKm).toBeGreaterThan(3000);
    const end = f.at(1);
    expect(end.focus.lat).toBeCloseTo(8.15, 6);
    expect(end.distanceKm).toBeCloseTo(3, 6);
    expect(end.heading).toBeCloseTo(90, 6);
  });
});
