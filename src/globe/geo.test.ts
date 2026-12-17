import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { distanceKm, EARTH_RADIUS, latLonToVec3, offsetToWorld, slerpLatLon, stageMatrix, tangentFrame, vec3ToLatLon, worldToOffset } from './geo';

const JERUSALEM = { lat: 31.78, lon: 35.22 };

describe('globe coordinates', () => {
  it('puts the axes where the convention says', () => {
    expect(latLonToVec3({ lat: 0, lon: 0 }, 1).toArray().map((x) => +x.toFixed(9))).toEqual([1, 0, 0]);
    expect(latLonToVec3({ lat: 90, lon: 0 }, 1).y).toBeCloseTo(1);
    expect(latLonToVec3({ lat: 0, lon: 90 }, 1).z).toBeCloseTo(-1); // east turns toward -z
    expect(latLonToVec3({ lat: 0, lon: -90 }, 1).z).toBeCloseTo(1); // the Americas face +z
  });

  it('round-trips lat/lon', () => {
    for (const p of [JERUSALEM, { lat: -33.9, lon: 151.2 }, { lat: 8.15, lon: -89.55 }, { lat: 0, lon: 179.9 }]) {
      const q = vec3ToLatLon(latLonToVec3(p));
      expect(q.lat).toBeCloseTo(p.lat, 9);
      expect(q.lon).toBeCloseTo(p.lon, 9);
    }
  });

  it('builds an orthonormal east/north/up frame', () => {
    const { east, north, up } = tangentFrame(JERUSALEM);
    expect(east.length()).toBeCloseTo(1);
    expect(north.length()).toBeCloseTo(1);
    expect(east.dot(north)).toBeCloseTo(0);
    expect(east.dot(up)).toBeCloseTo(0);
    expect(new Vector3().crossVectors(east, north).dot(up)).toBeCloseTo(1); // right-handed
    expect(up.distanceTo(latLonToVec3(JERUSALEM, 1))).toBeCloseTo(0);
    // Walking north increases latitude, walking east increases longitude.
    const p = latLonToVec3(JERUSALEM);
    expect(vec3ToLatLon(p.clone().addScaledVector(north, 10)).lat).toBeGreaterThan(JERUSALEM.lat);
    expect(vec3ToLatLon(p.clone().addScaledVector(east, 10)).lon).toBeGreaterThan(JERUSALEM.lon);
  });

  it('converts metre offsets on a stage to the globe and back', () => {
    const p = offsetToWorld(JERUSALEM, [300, 400]);
    // 500 m from the anchor, on the tangent plane.
    expect(p.distanceTo(latLonToVec3(JERUSALEM))).toBeCloseTo(0.5, 6);
    const back = worldToOffset(JERUSALEM, p);
    expect(back[0]).toBeCloseTo(300, 4);
    expect(back[1]).toBeCloseTo(400, 4);
    // 1 km north is about 1/111.2 of a degree.
    const north = vec3ToLatLon(offsetToWorld(JERUSALEM, [0, 1000]));
    expect(north.lat - JERUSALEM.lat).toBeCloseTo(1 / ((EARTH_RADIUS * Math.PI) / 180), 5);
  });

  it('lifts stage height along the local up', () => {
    const m = stageMatrix(JERUSALEM, 2);
    const origin = new Vector3().applyMatrix4(m);
    expect(origin.length()).toBeCloseTo(EARTH_RADIUS + 2, 6);
    const up = new Vector3(0, 1000, 0).applyMatrix4(m); // 1000 m up
    expect(up.length()).toBeCloseTo(EARTH_RADIUS + 3, 6);
  });

  it('measures and interpolates great circles', () => {
    expect(distanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 90 })).toBeCloseTo((EARTH_RADIUS * Math.PI) / 2, 6);
    const mid = slerpLatLon({ lat: 0, lon: 0 }, { lat: 0, lon: 90 }, 0.5);
    expect(mid.lat).toBeCloseTo(0);
    expect(mid.lon).toBeCloseTo(45);
  });
});
