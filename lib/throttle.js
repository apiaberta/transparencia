export function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createRequestGate({
    concurrency = 4,
    maxRetries = 3,
    sleepFn = sleep,
    now = () => Date.now(),
} = {}) {
    let active = 0;
    let cooldownUntil = 0;
    const waiting = [];
    let maxActive = 0;

    function release() {
        active -= 1;
        const next = waiting.shift();
        if (next) {
            next();
        }
    }

    async function acquire() {
        while (active >= concurrency || now() < cooldownUntil) {
            if (now() < cooldownUntil) {
                await sleepFn(Math.max(0, cooldownUntil - now()));
                continue;
            }
            await new Promise((resolve) => waiting.push(resolve));
        }
        active += 1;
        if (active > maxActive) {
            maxActive = active;
        }
    }

    function noteCooldown(ms) {
        const until = now() + Math.max(0, ms);
        if (until > cooldownUntil) {
            cooldownUntil = until;
        }
    }

    async function run(task) {
        let attempt = 0;
        while (true) {
            await acquire();
            try {
                const result = await task({ noteCooldown });
                release();
                return result;
            } catch (error) {
                release();
                const retryable = error?.code === "rate_limit" && attempt < maxRetries;
                if (!retryable) {
                    throw error;
                }
                const retryAfterMs = Math.max(250, Number(error.retryAfter || 1) * 1000);
                const backoff = Math.min(8000, retryAfterMs * 2 ** attempt);
                noteCooldown(backoff);
                attempt += 1;
            }
        }
    }

    return {
        run,
        noteCooldown,
        getActive: () => active,
        getMaxActive: () => maxActive,
    };
}

export async function mapPool(items, concurrency, mapper) {
    const list = [...items];
    const results = new Array(list.length);
    let next = 0;

    async function worker() {
        while (next < list.length) {
            const index = next;
            next += 1;
            results[index] = await mapper(list[index], index);
        }
    }

    const workers = Array.from({ length: Math.max(1, Math.min(concurrency, list.length || 1)) }, () => worker());
    await Promise.all(workers);
    return results;
}
