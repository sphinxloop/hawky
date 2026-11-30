const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 12;
const MAX_KEYS = 5_000;
const hits = new Map<string, number[]>();

/** Best effort: memory is per server instance. Returns true when the call is allowed. */
export function allow(key: string, now = Date.now()): boolean {
  if (hits.size > MAX_KEYS) {
    for (const [k, times] of hits) if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    // Still full of active callers: drop the oldest entry, not everyone's count.
    const oldest = hits.keys().next().value;
    if (hits.size > MAX_KEYS && oldest !== undefined) hits.delete(oldest);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
