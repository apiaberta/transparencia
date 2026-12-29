import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseContract } from "../lib/parse.js";
import { buildAnomalyFeed, filterSample, parseObservatoryFilters, summarizeSample } from "../lib/observatory.js";

function row(overrides) {
    return parseContract({
        id: overrides.id,
        description: overrides.description || "Serviço",
        contractingEntity: overrides.entity || "501206639 - Município de Mourão",
        awarded: overrides.awarded || "502197714 - Construções J.J.R. & Filhos S.A.",
        value: overrides.value ?? 19000,
        date: overrides.date || "2026-04-01",
        type: overrides.type || "Ajuste Direto Regime Geral",
        local: overrides.local || "Portugal, Évora, Mourão",
    });
}

describe("observatório", () => {
    it("lê filtros válidos e ignora valores inventados", () => {
        const filters = parseObservatoryFilters({ ano: "2025", distrito: "Évora", procedimento: "Consulta Prévia" });
        assert.deepEqual(filters, { year: 2025, district: "Évora", procedure: "Consulta Prévia" });
        const fallback = parseObservatoryFilters({ ano: "1999", distrito: "Narnia", procedimento: "Outro" });
        assert.equal(fallback.year, 2026);
        assert.equal(fallback.district, "");
        assert.equal(fallback.procedure, "");
    });

    it("filtra a janela por distrito e procedimento", () => {
        const rows = [
            row({ id: "1", local: "Portugal, Évora, Mourão" }),
            row({ id: "2", local: "Portugal, Lisboa, Oeiras", type: "Concurso público" }),
        ];
        const filtered = filterSample(rows, { district: "Évora", procedure: "Ajuste Direto Regime Geral" });
        assert.equal(filtered.length, 1);
        assert.equal(filtered[0].id, "1");
    });

    it("resume a janela sem inventar totais nacionais", () => {
        const summary = summarizeSample([
            row({ id: "1", value: 100 }),
            row({ id: "2", value: 50, awarded: "507046030 - Empresa B" }),
        ]);
        assert.equal(summary.count, 2);
        assert.equal(summary.value, 150);
        assert.equal(summary.suppliers, 2);
        assert.equal(summary.daily.length, 1);
        assert.equal(summary.daily[0].month, "2026-04-01");
    });

    it("monta um feed de sinais a partir das regras existentes", () => {
        const feed = buildAnomalyFeed([row({ id: "9", value: 19000, date: "2026-04-01" })]);
        assert.ok(feed.some((item) => item.kind === "Perto do limite legal"));
    });
});
