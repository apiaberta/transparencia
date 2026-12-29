import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
    loadUniverseDashboard,
    mapRankingRows,
    overviewReady,
} from "../lib/aggregations.js";

const overview = {
    last_sync: "2026-12-29T03:00:00.000Z",
    coverage: { contracts: 3, from: "2026-01-01", to: "2026-12-31", source: "precomputed" },
    total_contracts: 3,
    total_value: 61529.65,
    distinct_entities: 3,
    distinct_suppliers: 3,
    ajuste_direto: { count: 3, count_share: 1 },
    by_procedure: [{ type: "Ajuste Direto Regime Geral", count: 3, value: 61529.65 }],
};

describe("agregações do universo", () => {
    it("só aceita overview com totais e cobertura", () => {
        assert.equal(overviewReady(overview), true);
        assert.equal(overviewReady({ error: "Not Found", statusCode: 404 }), false);
        assert.equal(overviewReady({ total_contracts: 3 }), false);
    });

    it("mapeia rankings com NIF e valor", () => {
        const rows = mapRankingRows([{ nif: "501206639", name: "Município de Mourão", count: 2, value: 100 }]);
        assert.equal(rows[0].nif, "501206639");
        assert.equal(rows[0].value, 100);
    });

    it("usa o universo quando o overview responde e recua quando falha", async () => {
        const ok = await loadUniverseDashboard({ year: 2026, district: "", procedure: "" }, {
            async getAggregation(path) {
                if (path.endsWith("/overview")) {
                    return { available: true, data: overview };
                }
                if (path.endsWith("/timeline")) {
                    return { available: true, data: { data: [{ period: "2026-12", count: 3, value: 10 }] } };
                }
                if (path.endsWith("/rankings")) {
                    return { available: true, data: { by_value: [{ nif: "501206639", name: "Município de Mourão", count: 1, value: 10 }] } };
                }
                return { available: true, data: { level: "district", data: [{ district: "Lisboa", count: 2, value: 20 }] } };
            },
        });
        assert.equal(ok.mode, "universe");
        assert.equal(ok.value, 61529.65);
        assert.equal(ok.topEntities[0].nif, "501206639");
        assert.equal(ok.places[0].district, "Lisboa");

        const missing = await loadUniverseDashboard({ year: 2026, district: "", procedure: "" }, {
            async getAggregation() {
                return { available: false, data: null };
            },
        });
        assert.equal(missing, null);
    });
});
