import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ajusteDiretoShare, paginate, rankParties, samplePeriod } from "../lib/aggregate.js";
import { parseContract } from "../lib/parse.js";

function row(id, awarded, value, type) {
    return parseContract({
        id,
        description: "Objeto",
        contractingEntity: "501206639 - Município de Mourão",
        awarded,
        value,
        date: "2026-12-01",
        type,
        local: "Portugal",
    });
}

describe("agregações", () => {
    it("ordena fornecedores pelo valor", () => {
        const ranked = rankParties(
            [
                row("1", "507046030 - Empresa A", 10, "Concurso público"),
                row("2", "507046030 - Empresa A", 15, "Concurso público"),
                row("3", "500000000 - Empresa B", 20, "Concurso público"),
            ],
            "awarded",
        );
        assert.equal(ranked[0].nif, "507046030");
        assert.equal(ranked[0].value, 25);
    });

    it("calcula a parte de ajustes diretos", () => {
        const share = ajusteDiretoShare([
            row("1", "507046030 - Empresa A", 10, "Ajuste Direto Regime Geral"),
            row("2", "500000000 - Empresa B", 30, "Concurso público"),
        ]);
        assert.equal(share.count, 1);
        assert.equal(share.countShare, 0.5);
        assert.equal(share.valueShare, 0.25);
    });

    it("indica o período da amostra", () => {
        const period = samplePeriod([
            row("1", "507046030 - Empresa A", 10, "Concurso público"),
        ]);
        assert.equal(period.from, "2026-12-01");
        assert.equal(period.count, 1);
    });

    it("pagina uma lista", () => {
        const page = paginate([1, 2, 3, 4, 5], 2, 2);
        assert.deepEqual(page.items, [3, 4]);
        assert.equal(page.pages, 3);
    });
});
