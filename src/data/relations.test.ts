import { describe, expect, it } from 'vitest';
import { buildFamilyGraph, familyProblems } from './relations';

const p = (id: string, parents: string[] = [], spouses: string[] = []) => ({ id, parents, spouses });

// Lehi's household (1 Ne 2:5; 7:6; 16:7; 18:7).
const people = [
  p('lehi', [], ['sariah']),
  p('sariah'),
  p('laman', ['lehi', 'sariah']),
  p('nephi', ['lehi', 'sariah']),
  p('jacob', ['lehi', 'sariah']),
  p('ishmael'),
  p('nephis-wife', ['ishmael'], ['nephi']),
  p('enos', ['jacob']),
];

describe('buildFamilyGraph', () => {
  const g = buildFamilyGraph(people);

  it('derives children and siblings from parents', () => {
    expect(g.children('lehi').sort()).toEqual(['jacob', 'laman', 'nephi']);
    expect(g.siblings('nephi').sort()).toEqual(['jacob', 'laman']);
  });

  it('makes spouses symmetric', () => {
    expect(g.spouses('sariah')).toEqual(['lehi']);
    expect(g.spouses('nephi')).toEqual(['nephis-wife']);
  });

  it('walks ancestors and descendants by generation', () => {
    expect(g.ancestors('enos')).toEqual(['jacob', 'lehi', 'sariah']);
    expect(g.descendants('lehi')).toContain('enos');
  });
});

describe('familyProblems', () => {
  it('accepts a sound tree', () => {
    expect(familyProblems(people)).toEqual([]);
  });
  it('rejects unknown ids and cycles', () => {
    expect(familyProblems([p('a', ['b']), p('b', ['a'])]).join()).toMatch(/own ancestor/);
    expect(familyProblems([p('a', ['ghost'])])).toEqual(['a: no character "ghost"']);
  });
});
