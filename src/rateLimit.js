export function createRateLimiter({ limit = 3, windowMs = 10000, now = Date.now } = {}) {
  const entries = new Map();

  function check(key) {
    const t = now();

    for (const [k, entry] of entries) {
      if (entry.resetAt <= t) entries.delete(k);
    }

    let entry = entries.get(key);
    if (!entry) {
      entry = { count: 0, resetAt: t + windowMs };
      entries.set(key, entry);
    }
    entry.count += 1;

    const allowed = entry.count <= limit;
    const remaining = Math.max(0, limit - entry.count);
    const retryAfterSec = allowed ? 0 : Math.max(1, Math.ceil((entry.resetAt - t) / 1000));
    return { allowed, remaining, retryAfterSec };
  }

  return { check };
}
