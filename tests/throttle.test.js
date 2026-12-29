import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createRequestGate, mapPool } from "../lib/throttle.js";

function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("throttling e concorrência", () => {
    it("não ultrapassa o limite de concorrência", async () => {
        const gate = createRequestGate({ concurrency: 3 });
        let active = 0;
        let maxActive = 0;

        await Promise.all(
            Array.from({ length: 9 }, () =>
                gate.run(async () => {
                    active += 1;
                    maxActive = Math.max(maxActive, active);
                    await delay(30);
                    active -= 1;
                }),
            ),
        );

        assert.equal(maxActive, 3);
        assert.equal(gate.getMaxActive(), 3);
    });

    it("corre tarefas em paralelo em vez de as serializar", async () => {
        const gate = createRequestGate({ concurrency: 4 });
        const started = Date.now();
        await Promise.all(
            Array.from({ length: 4 }, () =>
                gate.run(async () => {
                    await delay(40);
                }),
            ),
        );
        const elapsed = Date.now() - started;
        assert.ok(elapsed < 120, `esperava paralelismo, demorou ${elapsed} ms`);
    });

    it("repete um 429 com backoff e acaba por devolver o resultado", async () => {
        const waits = [];
        let clock = 0;
        const gate = createRequestGate({
            concurrency: 1,
            maxRetries: 3,
            now: () => clock,
            sleepFn: async (ms) => {
                waits.push(ms);
                clock += ms;
            },
        });
        let calls = 0;
        const result = await gate.run(async () => {
            calls += 1;
            if (calls < 3) {
                const error = new Error("rate");
                error.code = "rate_limit";
                error.retryAfter = 1;
                throw error;
            }
            return "ok";
        });

        assert.equal(result, "ok");
        assert.equal(calls, 3);
        assert.ok(waits.length >= 2);
        assert.ok(waits[1] >= waits[0]);
    });

    it("mapPool respeita a concorrência", async () => {
        let active = 0;
        let maxActive = 0;
        const values = await mapPool([1, 2, 3, 4, 5], 2, async (value) => {
            active += 1;
            maxActive = Math.max(maxActive, active);
            await delay(20);
            active -= 1;
            return value * 2;
        });
        assert.deepEqual(values, [2, 4, 6, 8, 10]);
        assert.equal(maxActive, 2);
    });
});
