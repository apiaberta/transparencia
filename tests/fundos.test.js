import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCrossingSignals } from "../lib/cruzamento.js";
import {
    crossingSentence,
    parseBeneficiary,
    parseFundsStats,
    parseProject,
    parseRankingRow,
    parseResumo,
    pickBeneficiaryRow,
    projectHref,
    rankingDisplayType,
    shouldSampleFundProjects,
    sumBeneficiaryTotals,
} from "../lib/fundos.js";

describe("fundos europeus", () => {
    it("lê os totais nacionais sem inventar montantes", () => {
        const stats = parseFundsStats({
            data: {
                projetos: 627682,
                nifs_distintos: 104005,
                empresas: 102496,
                organismos_publicos: 1039,
                por_fonte: [{ fonte: "prr", projetos: 425304, nifs_distintos: 43537, empresas: 42341 }],
            },
        });
        assert.equal(stats.projetos, 627682);
        assert.equal(stats.porFonte[0].label, "PRR");
        assert.equal(stats.montantesDisponiveis, false);
    });

    it("soma o resumo agregado por fonte sem inventar totais", () => {
        const resumo = parseResumo({
            totais: { montante_aprovado: 30, montante_ue: 20, montante_pago: 10, projetos: 3 },
            data: [
                { fonte: "prr", montante_aprovado: 20, montante_ue: 15, montante_pago: 8, projetos: 2, beneficiarios: 2 },
                { fonte: "pt2020", montante_aprovado: 10, montante_ue: 5, montante_pago: 2, projetos: 1, beneficiarios: 1 },
            ],
        });
        assert.equal(resumo.projetos, 3);
        assert.equal(resumo.porFonte[0].label, "Portugal 2020");
        assert.equal(resumo.ue, 20);
    });

    it("não mostra o IEFP como empresa quando a API o classifica mal", () => {
        const row = parseRankingRow({
            nif: "501442600",
            nome: "INSTITUTO DO EMPREGO E FORMAÇÃO PROFISSIONAL, I.P.",
            tipo: "empresa",
            montante_aprovado: 3442720051.72,
        });
        assert.equal(rankingDisplayType({
            nif: "501442600",
            nome: "INSTITUTO DO EMPREGO E FORMAÇÃO PROFISSIONAL, I.P.",
            tipo: "empresa",
        }).mismatch, true);
        assert.equal(row.tipoLabel, null);
        assert.equal(row.tipoMismatch, true);
        assert.equal(row.href, "/entidade/501442600");
    });

    it("soma os montantes reais de um beneficiário e descodifica o nome", () => {
        const beneficiary = parseBeneficiary({
            nif: "500697370",
            nome: "PETROGAL &amp; SA",
            totais: {
                "prr|prr": { fonte: "prr", periodo: "prr", montante_aprovado: 10, montante_ue: 8, montante_pago: 3, participacoes: 1 },
                "pt2030|2021-2027": { fonte: "pt2030", periodo: "2021-2027", montante_aprovado: 5, montante_ue: 2, montante_pago: 0, participacoes: 1 },
            },
            projetos: 2,
        });
        assert.equal(beneficiary.nome, "PETROGAL & SA");
        assert.equal(beneficiary.somas.ue, 10);
        assert.equal(sumBeneficiaryTotals(beneficiary.totais).aprovado, 15);
        assert.equal(beneficiary.href, "/empresa/500697370");
    });

    it("monta o link da ficha de projeto com o id oficial", () => {
        const project = parseProject({
            id: "prr:02/C03-i01/2021.P1",
            fonte: "prr",
            titulo: "CRECHE",
            montante_ue: 100,
        });
        assert.equal(project.href, projectHref("prr:02/C03-i01/2021.P1"));
        assert.match(project.href, /fundos-eu\/projeto\?id=/);
    });

    it("lê os totais do beneficiário na lista por NIF quando a ficha completa falha", () => {
        const row = pickBeneficiaryRow({
            data: [{
                nif: "501442600",
                nome: "INSTITUTO DO EMPREGO E FORMAÇÃO PROFISSIONAL, I.P.",
                projetos: 139822,
                totais: {
                    "prr|prr": { fonte: "prr", periodo: "prr", montante_aprovado: 10, montante_ue: 8, montante_pago: 3, participacoes: 1 },
                },
            }],
        }, "501442600");
        const beneficiary = parseBeneficiary(row);
        assert.equal(beneficiary.somas.ue, 8);
        assert.equal(beneficiary.projetos, 139822);
        assert.equal(shouldSampleFundProjects(139822), false);
        assert.equal(shouldSampleFundProjects(8), true);
    });

    it("escreve o cruzamento com fundos e ajuste direto", () => {
        const text = crossingSentence({
            fundsUe: 1255497.39,
            fundsAvailable: true,
            contractsValue: 1000,
            ajusteShare: 0.5,
            ajusteCount: 2,
        });
        assert.match(text, /fundo europeu/);
        assert.match(text, /contratos públicos/);
        assert.match(text, /ajuste direto/);
        assert.match(text, /M€|€/);
    });
});

describe("sinais de cruzamento", () => {
    it("assinala fundos elevados e ajustes diretos repetidos como sinal a verificar", () => {
        const contracts = [1, 2, 3].map((id) => ({
            id: String(id),
            type: "Ajuste Direto Regime Geral",
            value: 1000,
            date: "2026-01-01",
            entity: { nif: "501206639", name: "Município de Mourão" },
            awarded: { nif: "500697370", name: "Petrogal" },
        }));
        const signals = buildCrossingSignals({
            contracts,
            fundsByNif: {
                500697370: {
                    available: true,
                    somas: { ue: 200000, aprovado: 200000, pago: 100000 },
                    fontesOficiais: ["https://dados.gov.pt/datasets/datasets-do-portugal-2020"],
                    projetos: [],
                },
            },
        });
        assert.ok(signals.some((item) => item.kind.includes("ajustes diretos")));
        assert.match(signals[0].detail, /Sinal a verificar/);
    });
});
