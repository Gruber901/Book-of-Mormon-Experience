// The family graph. Content stores only parents and spouses; children and siblings are derived here,
// so the tree panel (storyboard §5, layer 2) can never contradict itself.

export interface PersonLike {
  id: string;
  parents: string[];
  spouses: string[];
}

export interface FamilyGraph {
  parents(id: string): string[];
  children(id: string): string[];
  spouses(id: string): string[];
  /** Full or half siblings: anyone sharing a parent. */
  siblings(id: string): string[];
  /** All ancestors, nearest generation first. */
  ancestors(id: string): string[];
  descendants(id: string): string[];
}

export function buildFamilyGraph(people: readonly PersonLike[]): FamilyGraph {
  const byId = new Map(people.map((p) => [p.id, p]));
  const kids = new Map<string, string[]>();
  const spouseMap = new Map<string, Set<string>>();
  for (const p of people) {
    for (const par of p.parents) (kids.get(par) ?? kids.set(par, []).get(par)!).push(p.id);
    for (const s of p.spouses) {
      (spouseMap.get(p.id) ?? spouseMap.set(p.id, new Set()).get(p.id)!).add(s);
      (spouseMap.get(s) ?? spouseMap.set(s, new Set()).get(s)!).add(p.id); // spouses are symmetric
    }
  }
  const parents = (id: string) => byId.get(id)?.parents ?? [];
  const children = (id: string) => kids.get(id) ?? [];
  const walk = (start: string, next: (id: string) => string[]) => {
    const out: string[] = [];
    const seen = new Set([start]);
    let frontier = [start];
    while (frontier.length) {
      const nextFrontier: string[] = [];
      for (const id of frontier)
        for (const n of next(id))
          if (!seen.has(n)) {
            seen.add(n);
            out.push(n);
            nextFrontier.push(n);
          }
      frontier = nextFrontier;
    }
    return out;
  };
  return {
    parents,
    children,
    spouses: (id) => [...(spouseMap.get(id) ?? [])],
    siblings: (id) => {
      const set = new Set<string>();
      for (const par of parents(id)) for (const c of children(par)) if (c !== id) set.add(c);
      return [...set];
    },
    ancestors: (id) => walk(id, parents),
    descendants: (id) => walk(id, children),
  };
}

/** Problems a content build should reject: unknown ids, self-parenting, cycles. */
export function familyProblems(people: readonly PersonLike[]): string[] {
  const ids = new Set(people.map((p) => p.id));
  const problems: string[] = [];
  for (const p of people) {
    for (const r of [...p.parents, ...p.spouses]) if (!ids.has(r)) problems.push(`${p.id}: no character "${r}"`);
    if (p.parents.includes(p.id)) problems.push(`${p.id}: is their own parent`);
  }
  // Cycle check: walk up from each person; reaching them again means a loop.
  const byId = new Map(people.map((p) => [p.id, p]));
  for (const p of people) {
    const seen = new Set<string>();
    const stack = [...p.parents];
    while (stack.length) {
      const id = stack.pop()!;
      if (id === p.id) {
        problems.push(`${p.id}: is their own ancestor`);
        break;
      }
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(byId.get(id)?.parents ?? []));
    }
  }
  return [...new Set(problems)];
}
