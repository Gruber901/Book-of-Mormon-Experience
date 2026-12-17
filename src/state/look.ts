// The era look: which grade the scene wears at a given year and moment (style bible: Lighting).
import { MOODS } from '../style/palette';

export type Mood = keyof typeof MOODS;
export type MomentLighting = 'day' | 'dusk' | 'night' | 'storm' | 'darkness' | 'glory' | 'night-light';

export type Look = {
  mood: Mood;
  tint: string;
  tintStrength: number;
  /** 0..1 desaturation (the cool years). */
  desat: number;
  /** 0..1, the three days of darkness. */
  dark: number;
  /** 0..1, a golden glow in the sky around the globe (the visit of Christ and the Era of Peace). */
  glow: number;
};

/** The year the peace breaks and pride returns (4 Ne 1:24–26): the globe cools from here. */
export const COOLING_YEAR = 201;

export function lookFor(year: number, eraMood: Mood | undefined, lighting?: MomentLighting): Look {
  let mood: Mood = eraMood ?? 'neutral';
  if (year >= COOLING_YEAR && year < 1000) mood = 'cool';
  const m = MOODS[mood];
  const look: Look = { mood, tint: m.tint, tintStrength: m.strength, desat: mood === 'cool' ? 0.18 : 0, dark: 0, glow: mood === 'golden' ? 1 : 0 };
  switch (lighting) {
    case 'darkness':
      look.dark = 1;
      look.glow = 0;
      break;
    case 'night':
    case 'night-light':
      look.tint = '#8fa3c8';
      look.tintStrength = 0.22;
      look.desat = 0.12;
      break;
    case 'dusk':
      look.tint = '#f0b27a';
      look.tintStrength = 0.25;
      break;
    case 'storm':
      look.tint = '#9aa3ad';
      look.tintStrength = 0.3;
      look.desat = 0.35;
      break;
    case 'glory':
      look.glow = 1;
      look.tint = '#fff3d0';
      look.tintStrength = 0.22;
      look.desat = 0;
      break;
  }
  return look;
}
