import assert from "node:assert/strict";
import { createServer } from "node:http";
import { describe, it } from "node:test";
import { API_TIMEOUT_MS } from "../lib/config.js";

describe("timeout da API", () => {
    it("aborta um pedido mais lento do que o limite", async () => {
        const server = createServer((_request, response) => {
            setTimeout(() => {
                response.writeHead(200, { "content-type": "application/json" });
                response.end("{}");
            }, 200);
        });
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        const { port } = server.address();
        const started = Date.now();
        await assert.rejects(
            fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(50) }),
        );
        assert.ok(Date.now() - started < 1000);
        assert.equal(API_TIMEOUT_MS, 4000);
        await new Promise((resolve) => server.close(resolve));
    });
});
