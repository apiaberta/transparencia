import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";
import {
    assertReferenceOnly,
    castVote,
    createMcpToken,
    createSubmission,
    reviewSubmission,
    userFromMcpToken,
} from "../lib/community.js";
import { getDb, isDatabaseConfigured } from "../lib/db.js";

const officialUrl = "https://www.base.gov.pt/Base4/pt/detalhe/?type=contratos&id=16204808";

async function makeUser(db, overrides = {}) {
    const inserted = await db.collection("users").insertOne({
        email: overrides.email,
        emailVerified: true,
        publicName: overrides.publicName || "Voluntário",
        reputationPoints: overrides.reputationPoints ?? 0,
        tier: "observador",
        passkeyRegistered: true,
        createdAt: new Date(),
    });
    return db.collection("users").findOne({ _id: inserted.insertedId });
}

describe("comunidade", () => {
    let mongod;
    let client;
    let db;

    before(async () => {
        mongod = await MongoMemoryServer.create();
        client = new MongoClient(mongod.getUri());
        await client.connect();
        db = client.db("transparencia-test");
    });

    after(async () => {
        await client.close();
        await mongod.stop();
    });

    it("continua só de leitura quando MONGODB_URI não está definido", async () => {
        const previous = process.env.MONGODB_URI;
        delete process.env.MONGODB_URI;
        assert.equal(isDatabaseConfigured(), false);
        assert.equal(await getDb(), null);
        if (previous) {
            process.env.MONGODB_URI = previous;
        }
    });

    it("guarda só referências, sem copiar o contrato", async () => {
        const author = await makeUser(db, { email: "autor@example.pt" });
        const result = await createSubmission(db, author, {
            type: "analise",
            title: "Sinal a verificar no contrato",
            content: "O valor e o procedimento devem ser confirmados na ficha oficial do BASE antes de qualquer conclusão.",
            officialUrl,
            contractId: "16204808",
            targetNif: "501206639",
        }, {
            lookupContract: async () => ({ ok: true }),
        });
        assert.equal(result.ok, true);
        assert.equal(assertReferenceOnly(result.document), true);
        assert.equal(result.document.description, undefined);
        assert.equal(result.document.value, undefined);
    });

    it("rejeita voto negativo sem justificação suficiente", async () => {
        const author = await makeUser(db, { email: "autor2@example.pt" });
        const voter = await makeUser(db, { email: "voto@example.pt" });
        const created = await createSubmission(db, author, {
            type: "sinal",
            title: "Sinal a verificar na entidade",
            content: "Há concentração de ajustes diretos que deve ser confirmada na fonte oficial do Portal BASE.",
            officialUrl,
            targetNif: "501206639",
        });
        const missing = await castVote(db, voter, { submissionId: created.id, value: -1, justification: "curto" });
        assert.equal(missing.ok, false);
        const accepted = await castVote(db, voter, {
            submissionId: created.id,
            value: -1,
            justification: "A ficha oficial não mostra o mesmo procedimento descrito, por isso o sinal deve ser revisto.",
        });
        assert.equal(accepted.ok, true);
    });

    it("exige reputação e quorum para aprovar uma conclusão", async () => {
        const author = await makeUser(db, { email: "autor3@example.pt" });
        const low = await makeUser(db, { email: "baixo@example.pt", reputationPoints: 10 });
        const created = await createSubmission(db, author, {
            type: "dados",
            title: "Dado novo a confirmar",
            content: "Este dado complementar deve ser confrontado com a ficha oficial antes de ser aceite como conclusão.",
            officialUrl,
            contractId: "16204808",
        }, { lookupContract: async () => ({ ok: true }) });

        const denied = await reviewSubmission(db, low, { submissionId: created.id, decision: "aprovar" });
        assert.equal(denied.ok, false);

        const reviewers = [];
        for (const email of ["r1@example.pt", "r2@example.pt", "r3@example.pt"]) {
            reviewers.push(await makeUser(db, { email, reputationPoints: 80, publicName: email }));
        }
        const own = await reviewSubmission(db, author, { submissionId: created.id, decision: "aprovar" });
        assert.equal(own.ok, false);

        await reviewSubmission(db, reviewers[0], { submissionId: created.id, decision: "aprovar" });
        await reviewSubmission(db, reviewers[1], { submissionId: created.id, decision: "aprovar" });
        const final = await reviewSubmission(db, reviewers[2], { submissionId: created.id, decision: "aprovar" });
        assert.equal(final.status, "conclusao");
    });

    it("aceita escrita MCP só com token válido", async () => {
        const user = await makeUser(db, { email: "mcp@example.pt" });
        const created = await createMcpToken(db, user, "teste");
        assert.equal(created.ok, true);
        const found = await userFromMcpToken(db, created.token);
        assert.equal(String(found._id), String(user._id));
        assert.equal(await userFromMcpToken(db, "tr_invalido"), null);
        assert.equal(ObjectId.isValid(created.token), false);
    });
});
