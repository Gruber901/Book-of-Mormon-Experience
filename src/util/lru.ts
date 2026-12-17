// A small least-recently-used map: get() refreshes an entry, set() evicts the oldest beyond the limit and
// hands it to onEvict (to dispose GPU memory, for example).
export class Lru<K, V> {
  private map = new Map<K, V>();

  constructor(
    readonly limit: number,
    private onEvict?: (value: V, key: K) => void,
  ) {}

  get size() {
    return this.map.size;
  }

  has(key: K) {
    return this.map.has(key);
  }

  get(key: K): V | undefined {
    const v = this.map.get(key);
    if (v === undefined) return undefined;
    this.map.delete(key);
    this.map.set(key, v);
    return v;
  }

  set(key: K, value: V) {
    this.map.delete(key);
    this.map.set(key, value);
    while (this.map.size > this.limit) {
      const [k, v] = this.map.entries().next().value as [K, V];
      this.map.delete(k);
      this.onEvict?.(v, k);
    }
  }

  /** Keys from least to most recently used. */
  keys(): K[] {
    return [...this.map.keys()];
  }
}
