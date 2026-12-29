const buckets = new Map();

export function takeRateLimit(key, { limit = 10, windowMs = 15 * 60 * 1000, now = Date.now() } = {}) {
    const current = buckets.get(key);
    if (!current || now - current.start >= windowMs) {
        buckets.set(key, { start: now, count: 1 });
        return { ok: true, remaining: limit - 1 };
    }
    if (current.count >= limit) {
        return { ok: false, remaining: 0, retryAfterMs: windowMs - (now - current.start) };
    }
    current.count += 1;
    return { ok: true, remaining: limit - current.count };
}

export function resetRateLimit() {
    buckets.clear();
}
