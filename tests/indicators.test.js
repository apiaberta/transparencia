import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseContract } from "../lib/parse.js";
import {
    applicableThreshold,
    evaluateContractIndicators,
    evaluateDirectConcentration,
    evaluateNearLegalLimit,
    evaluateRecurringSupplier,
    isAjusteDireto,
    thresholdsForDate,
} from "../lib/indicators.js";

function contract(overrides) {
    return parseContract({
        id: overrides.id || "1",
        description: "Serviço",
        contractingEntity: overrides.entity || "501206639 - Município de Mourão",
        awarded: overrides.awarded || "507046030 - Empresa, Lda.",
        value: overrides.value ?? 1000,
        date: overrides.date || "2026-03-01",
        type: overrides.type || "Ajuste Direto Regime Geral",
        local: "Portugal, Évora, Mourão",
    });
}

describe("indicadores", () => {
    it("deteta ajuste direto pelo nome do procedimento", () => {
        assert.equal(isAjusteDireto("Ajuste Direto Regime Geral"), true);
        assert.equal(isAjusteDireto("Concurso público"), false);
    });

    it("aplica o limiar em vigor na data do contrato", () => {
        assert.equal(thresholdsForDate("2026-09-30").ajusteDireto, 20000);
        assert.equal(thresholdsForDate("2026-10-01").ajusteDireto, 75000);
        assert.equal(applicableThreshold("Consulta Prévia", "2026-09-01").amount, 75000);
        assert.equal(applicableThreshold("Consulta Prévia", "2026-10-02").amount, 130000);
    });

    it("assinala um ajuste direto perto do limite legal", () => {
        const flag = evaluateNearLegalLimit(contract({ value: 18500, date: "2026-04-01" }));
        assert.ok(flag);
        assert.equal(flag.id, "perto-do-limite-legal");
        assert.equal(flag.detail.threshold, 20000);
    });

    it("não assinala um valor abaixo da faixa de 10 %", () => {
        const flag = evaluateNearLegalLimit(contract({ value: 17000, date: "2026-04-01" }));
        assert.equal(flag, null);
    });

    it("usa o limiar novo depois de 1 de outubro de 2026", () => {
        const before = evaluateNearLegalLimit(contract({ value: 19000, date: "2026-09-15" }));
        const afterLow = evaluateNearLegalLimit(contract({ value: 19000, date: "2026-10-15" }));
        const afterNear = evaluateNearLegalLimit(contract({ value: 70000, date: "2026-10-15" }));
        assert.ok(before);
        assert.equal(afterLow, null);
        assert.ok(afterNear);
        assert.equal(afterNear.detail.threshold, 75000);
    });

    it("assinala concentração de ajustes diretos na janela de 3 anos", () => {
        const rows = [
            contract({ id: "a", date: "2024-02-01", value: 1000 }),
            contract({ id: "b", date: "2025-02-01", value: 1000 }),
            contract({ id: "c", date: "2026-02-01", value: 1000 }),
        ];
        const flags = evaluateDirectConcentration(rows);
        assert.equal(flags.length, 1);
        assert.equal(flags[0].detail.count, 3);
    });

    it("não assinala concentração com menos de 3 ajustes e soma abaixo do limiar", () => {
        const rows = [
            contract({ id: "a", date: "2026-01-01", value: 1000 }),
            contract({ id: "b", date: "2026-02-01", value: 1000 }),
        ];
        assert.equal(evaluateDirectConcentration(rows).length, 0);
    });

    it("ignora pares sem NIF na concentração", () => {
        const rows = [
            contract({ id: "a", awarded: "- - Pessoa Um", date: "2026-01-01" }),
            contract({ id: "b", awarded: "- - Pessoa Um", date: "2026-02-01" }),
            contract({ id: "c", awarded: "- - Pessoa Um", date: "2026-03-01" }),
        ];
        assert.equal(evaluateDirectConcentration(rows).length, 0);
    });

    it("assinala fornecedor recorrente quando o top 3 passa 70 %", () => {
        const rows = [];
        for (let i = 0; i < 10; i += 1) {
            rows.push(
                contract({
                    id: String(i),
                    awarded: i < 8 ? "507046030 - Empresa A, Lda." : "500000000 - Empresa B, Lda.",
                    value: i < 8 ? 9000 : 1000,
                    type: "Concurso público",
                    date: `2026-01-${String(i + 1).padStart(2, "0")}`,
                }),
            );
        }
        const flag = evaluateRecurringSupplier(rows);
        assert.ok(flag);
        assert.ok(flag.detail.share > 0.7);
    });

    it("não assinala fornecedor recorrente com poucos contratos", () => {
        const rows = [contract({ id: "1", type: "Concurso público" })];
        assert.equal(evaluateRecurringSupplier(rows), null);
    });

    it("junta os indicadores de um contrato", () => {
        const current = contract({ id: "x", value: 19000, date: "2026-05-01" });
        const related = [
            current,
            contract({ id: "y", value: 1000, date: "2025-05-01" }),
            contract({ id: "z", value: 1000, date: "2024-05-01" }),
        ];
        const flags = evaluateContractIndicators(current, related);
        const ids = flags.map((flag) => flag.id);
        assert.ok(ids.includes("perto-do-limite-legal"));
        assert.ok(ids.includes("concentracao-ajustes-diretos"));
    });
});
