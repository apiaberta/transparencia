import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
    decodeHtmlEntities,
    extractNifFromQuery,
    isNif,
    parseContract,
    parseLocal,
    parseParty,
} from "../lib/parse.js";

describe("NIF e campos", () => {
    it("reconhece um NIF com 9 dígitos", () => {
        assert.equal(isNif("501206639"), true);
        assert.equal(isNif("50120663"), false);
        assert.equal(isNif("501206639 "), true);
    });

    it("separa NIF e nome da entidade", () => {
        const party = parseParty("501206639 - Município de Mourão");
        assert.equal(party.nif, "501206639");
        assert.equal(party.name, "Município de Mourão");
        assert.equal(party.hasNif, true);
    });

    it("trata adjudicatários sem NIF, muitas vezes pessoas singulares", () => {
        const party = parseParty("- - António Carlos Pinto dos Santos Mascarenhas");
        assert.equal(party.nif, null);
        assert.equal(party.name, "António Carlos Pinto dos Santos Mascarenhas");
        assert.equal(party.hasNif, false);
        assert.equal(party.isIndividual, true);
    });

    it("marca o local quando só vem Portugal", () => {
        const local = parseLocal("Portugal");
        assert.equal(local.hasMunicipality, false);
        assert.equal(local.label, "Portugal, sem concelho");
    });

    it("lê distrito e concelho quando existem", () => {
        const local = parseLocal("Portugal, Évora, Mourão");
        assert.equal(local.district, "Évora");
        assert.equal(local.municipality, "Mourão");
        assert.equal(local.hasMunicipality, true);
    });

    it("normaliza um contrato da API", () => {
        const contract = parseContract({
            id: "16145538",
            description: "Produção artística",
            contractingEntity: "501206639 - Município de Mourão",
            awarded: "507046030 - L.J.AUDIO, - Produções Audiovisuais Unipessoal,Lda.",
            value: 57565,
            date: "2026-12-21",
            type: "Ajuste Direto Regime Geral",
            local: "Portugal, Évora, Mourão",
        });
        assert.equal(contract.entity.nif, "501206639");
        assert.equal(contract.awarded.nif, "507046030");
        assert.equal(contract.value, 57565);
        assert.equal(contract.year, 2026);
    });

    it("extrai um NIF da pesquisa", () => {
        assert.equal(extractNifFromQuery("501206639"), "501206639");
        assert.equal(extractNifFromQuery("Município de Mourão"), null);
    });

    it("descodifica entidades HTML em nomes e descrições da API", () => {
        assert.equal(decodeHtmlEntities("Construções J.J.R. &amp; Filhos S.A."), "Construções J.J.R. & Filhos S.A.");
        assert.equal(decodeHtmlEntities("diz &quot;olá&quot; e &#39;adeus&#39;"), "diz \"olá\" e 'adeus'");
        assert.equal(decodeHtmlEntities("a &lt; b &gt; c"), "a < b > c");
        assert.equal(decodeHtmlEntities("Henrique Costa &amp;amp; Filhos, Lda."), "Henrique Costa & Filhos, Lda.");
        assert.equal(decodeHtmlEntities("traço &#x2013; fim"), "traço – fim");

        const party = parseParty("502197714 - Construções J.J.R. &amp; Filhos S.A.");
        assert.equal(party.name, "Construções J.J.R. & Filhos S.A.");

        const contract = parseContract({
            id: "14716280",
            description: "Reparação &amp; manutenção",
            contractingEntity: "501206639 - Município de Mourão",
            awarded: "502197714 - Construções J.J.R. &amp; Filhos S.A.",
            value: 1000,
            date: "2026-01-01",
            type: "Concurso público",
            local: "Portugal, Évora, Mourão",
        });
        assert.equal(contract.description, "Reparação & manutenção");
        assert.equal(contract.awarded.name, "Construções J.J.R. & Filhos S.A.");
    });
});
