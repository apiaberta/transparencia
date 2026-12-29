import { ObjectId } from "mongodb";
import { isNif } from "./parse.js";
import { hashSecret, randomToken, sixDigitCode } from "./secrets.js";

export const SUBMISSION_TYPES = ["analise", "ligacao", "dados", "sinal"];
export const REVIEW_QUORUM = 3;
export const REVIEW_POINTS = 50;
export const NEGATIVE_JUSTIFICATION_MIN = 50;

const BLOCKED_LANGUAGE = [
    /fraude comprovada/i,
    /\bcriminoso\b/i,
    /\bcorrupto\b/i,
    /\bladr[aã]o\b/i,
    /\bvigarista\b/i,
];

const SUBMISSION_FIELDS = [
    "userId",
    "type",
    "title",
    "content",
    "targetNif",
    "relatedNif",
    "contractId",
    "officialUrl",
    "status",
    "version",
    "hidden",
    "score",
    "createdAt",
    "updatedAt",
];

export function tierFor(points) {
    if (points >= 150) {
        return "auditor";
    }
    if (points >= REVIEW_POINTS) {
        return "revisor";
    }
    if (points >= 10) {
        return "contribuidor";
    }
    return "observador";
}

export function canReview(user) {
    return Boolean(user?.emailVerified && user?.passkeyRegistered && (user.reputationPoints || 0) >= REVIEW_POINTS);
}

export function canModerate(user) {
    return Boolean(user?.emailVerified && user?.passkeyRegistered && (user.reputationPoints || 0) >= 150);
}

export function isOfficialSourceUrl(value) {
    try {
        const url = new URL(String(value || ""));
        return url.protocol === "https:" && (url.hostname === "base.gov.pt" || url.hostname === "www.base.gov.pt");
    } catch {
        return false;
    }
}

export function validateSubmissionInput(input) {
    const type = String(input?.type || "");
    const title = String(input?.title || "").trim();
    const content = String(input?.content || "").trim();
    const officialUrl = String(input?.officialUrl || "").trim();
    const targetNif = String(input?.targetNif || "").trim();
    const relatedNif = String(input?.relatedNif || "").trim();
    const contractId = String(input?.contractId || "").trim();

    if (!SUBMISSION_TYPES.includes(type)) {
        return { ok: false, error: "Escolhe o tipo de submissão." };
    }
    if (title.length < 8 || title.length > 160) {
        return { ok: false, error: "O título precisa de 8 a 160 caracteres." };
    }
    if (content.length < 40 || content.length > 8000) {
        return { ok: false, error: "O texto precisa de 40 a 8000 caracteres." };
    }
    if (BLOCKED_LANGUAGE.some((pattern) => pattern.test(`${title}\n${content}`))) {
        return { ok: false, error: "Usa linguagem neutra: descreve um sinal a verificar, sem acusações." };
    }
    if (!isOfficialSourceUrl(officialUrl)) {
        return { ok: false, error: "A fonte oficial tem de ser um URL https do Portal BASE." };
    }
    if (!targetNif && !contractId) {
        return { ok: false, error: "Indica um NIF ou um identificador de contrato." };
    }
    if (targetNif && !isNif(targetNif)) {
        return { ok: false, error: "O NIF tem de ter 9 dígitos." };
    }
    if (relatedNif && !isNif(relatedNif)) {
        return { ok: false, error: "O NIF relacionado tem de ter 9 dígitos." };
    }
    if (type === "ligacao" && (!targetNif || !relatedNif)) {
        return { ok: false, error: "Uma ligação precisa dos dois NIFs." };
    }
    if (contractId && !/^\d+$/.test(contractId)) {
        return { ok: false, error: "O identificador do contrato tem de ser numérico." };
    }
    return {
        ok: true,
        value: { type, title, content, officialUrl, targetNif, relatedNif, contractId },
    };
}

export function submissionDocument(userId, value, now = new Date()) {
    return {
        userId,
        type: value.type,
        title: value.title,
        content: value.content,
        targetNif: value.targetNif || null,
        relatedNif: value.relatedNif || null,
        contractId: value.contractId || null,
        officialUrl: value.officialUrl,
        status: "pendente",
        version: 1,
        hidden: false,
        score: 0,
        createdAt: now,
        updatedAt: now,
    };
}

export function assertReferenceOnly(document) {
    return Object.keys(document).every((key) => key === "_id" || SUBMISSION_FIELDS.includes(key));
}

function oid(id) {
    return id instanceof ObjectId ? id : new ObjectId(String(id));
}

async function audit(db, entry) {
    await db.collection("auditLog").insertOne({ ...entry, createdAt: new Date() });
}

async function addPoints(db, userId, delta) {
    const users = db.collection("users");
    const user = await users.findOne({ _id: oid(userId) });
    if (!user) {
        return null;
    }
    const reputationPoints = Math.max(0, (user.reputationPoints || 0) + delta);
    const tier = tierFor(reputationPoints);
    await users.updateOne({ _id: user._id }, { $set: { reputationPoints, tier } });
    return { ...user, reputationPoints, tier };
}

export async function startEmailChallenge(db, { email, publicName, purpose }) {
    const normalized = String(email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
        return { ok: false, error: "Indica um email válido." };
    }
    const users = db.collection("users");
    let user = await users.findOne({ email: normalized });
    if (purpose === "registo") {
        const name = String(publicName || "").trim();
        if (name.length < 2 || name.length > 40) {
            return { ok: false, error: "O nome público precisa de 2 a 40 caracteres." };
        }
        if (!user) {
            const inserted = await users.insertOne({
                email: normalized,
                emailVerified: false,
                publicName: name,
                reputationPoints: 0,
                tier: "observador",
                passkeyRegistered: false,
                createdAt: new Date(),
            });
            user = await users.findOne({ _id: inserted.insertedId });
        }
    }
    if (!user) {
        return { ok: false, error: "Não há conta com este email." };
    }
    const code = sixDigitCode();
    await db.collection("emailTokens").insertOne({
        email: normalized,
        userId: user._id,
        purpose,
        codeHash: hashSecret(code),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        createdAt: new Date(),
    });
    return { ok: true, email: normalized, code, userId: String(user._id) };
}

export async function confirmEmailCode(db, { email, code }) {
    const normalized = String(email || "").trim().toLowerCase();
    const token = await db.collection("emailTokens").findOne({
        email: normalized,
        codeHash: hashSecret(String(code || "").trim()),
        expiresAt: { $gt: new Date() },
    });
    if (!token) {
        return { ok: false, error: "O código é inválido ou expirou." };
    }
    await db.collection("emailTokens").deleteMany({ email: normalized });
    await db.collection("users").updateOne(
        { _id: token.userId },
        { $set: { emailVerified: true } },
    );
    const user = await db.collection("users").findOne({ _id: token.userId });
    return { ok: true, user };
}

export async function createSession(db, userId) {
    const token = randomToken();
    const csrf = randomToken(16);
    await db.collection("sessions").insertOne({
        tokenHash: hashSecret(token),
        csrf,
        csrfHash: hashSecret(csrf),
        userId: oid(userId),
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    });
    return { token, csrf };
}

export async function readSession(db, token) {
    if (!token) {
        return null;
    }
    const session = await db.collection("sessions").findOne({
        tokenHash: hashSecret(token),
        expiresAt: { $gt: new Date() },
    });
    if (!session) {
        return null;
    }
    const user = await db.collection("users").findOne({ _id: session.userId });
    if (!user) {
        return null;
    }
    return { session, user };
}

export async function destroySession(db, token) {
    if (!token) {
        return;
    }
    await db.collection("sessions").deleteOne({ tokenHash: hashSecret(token) });
}

export function sessionIsComplete(user) {
    return Boolean(user?.emailVerified && user?.passkeyRegistered);
}

export async function createSubmission(db, user, input, { lookupContract } = {}) {
    if (!sessionIsComplete(user)) {
        return { ok: false, error: "Confirma o email e regista uma passkey antes de submeter." };
    }
    const checked = validateSubmissionInput(input);
    if (!checked.ok) {
        return checked;
    }
    if (checked.value.contractId && lookupContract) {
        const found = await lookupContract(checked.value.contractId);
        if (!found?.ok) {
            return { ok: false, error: "O contrato indicado não foi encontrado na API Aberta." };
        }
    }
    const document = submissionDocument(user._id, checked.value);
    const inserted = await db.collection("submissions").insertOne(document);
    await db.collection("submissionVersions").insertOne({
        submissionId: inserted.insertedId,
        versionNumber: 1,
        title: document.title,
        content: document.content,
        officialUrl: document.officialUrl,
        changelog: "Versão inicial",
        createdAt: document.createdAt,
    });
    await addPoints(db, user._id, 1);
    await audit(db, { action: "submeter", actorId: user._id, targetId: inserted.insertedId });
    return { ok: true, id: String(inserted.insertedId), document: { ...document, _id: inserted.insertedId } };
}

export async function reviseSubmission(db, user, submissionId, input) {
    if (!sessionIsComplete(user)) {
        return { ok: false, error: "Sessão incompleta." };
    }
    const submission = await db.collection("submissions").findOne({ _id: oid(submissionId) });
    if (!submission || String(submission.userId) !== String(user._id)) {
        return { ok: false, error: "Só o autor pode corrigir esta submissão." };
    }
    const checked = validateSubmissionInput({
        type: submission.type,
        title: input.title || submission.title,
        content: input.content,
        officialUrl: input.officialUrl || submission.officialUrl,
        targetNif: submission.targetNif,
        relatedNif: submission.relatedNif,
        contractId: submission.contractId,
    });
    if (!checked.ok) {
        return checked;
    }
    const changelog = String(input.changelog || "").trim();
    if (changelog.length < 10) {
        return { ok: false, error: "Explica a correção em pelo menos 10 caracteres." };
    }
    const version = submission.version + 1;
    await db.collection("submissions").updateOne(
        { _id: submission._id },
        {
            $set: {
                title: checked.value.title,
                content: checked.value.content,
                officialUrl: checked.value.officialUrl,
                version,
                status: "pendente",
                updatedAt: new Date(),
            },
        },
    );
    await db.collection("submissionVersions").insertOne({
        submissionId: submission._id,
        versionNumber: version,
        title: checked.value.title,
        content: checked.value.content,
        officialUrl: checked.value.officialUrl,
        changelog,
        createdAt: new Date(),
    });
    await db.collection("votes").deleteMany({ submissionId: submission._id });
    await db.collection("reviews").deleteMany({ submissionId: submission._id });
    await audit(db, { action: "corrigir", actorId: user._id, targetId: submission._id, detail: { version } });
    return { ok: true, version };
}

export async function castVote(db, user, { submissionId, value, justification }) {
    if (!sessionIsComplete(user)) {
        return { ok: false, error: "Confirma o email e a passkey antes de votar." };
    }
    const vote = Number(value);
    if (vote !== 1 && vote !== -1) {
        return { ok: false, error: "O voto tem de ser positivo ou negativo." };
    }
    const reason = String(justification || "").trim();
    if (vote === -1 && reason.length < NEGATIVE_JUSTIFICATION_MIN) {
        return { ok: false, error: "Um voto negativo precisa de uma justificação com pelo menos 50 caracteres." };
    }
    const submission = await db.collection("submissions").findOne({ _id: oid(submissionId), hidden: { $ne: true } });
    if (!submission) {
        return { ok: false, error: "Submissão não encontrada." };
    }
    if (String(submission.userId) === String(user._id)) {
        return { ok: false, error: "Não podes votar na tua própria submissão." };
    }
    const previous = await db.collection("votes").findOne({ submissionId: submission._id, userId: user._id });
    await db.collection("votes").updateOne(
        { submissionId: submission._id, userId: user._id },
        {
            $set: {
                submissionId: submission._id,
                versionNumber: submission.version,
                userId: user._id,
                value: vote,
                justification: vote === -1 ? reason : "",
                createdAt: new Date(),
            },
        },
        { upsert: true },
    );
    const votes = await db.collection("votes").find({ submissionId: submission._id }).toArray();
    const score = votes.reduce((sum, item) => sum + item.value, 0);
    await db.collection("submissions").updateOne({ _id: submission._id }, { $set: { score } });
    if (!previous) {
        await addPoints(db, submission.userId, vote === 1 ? 2 : -1);
    } else if (previous.value !== vote) {
        await addPoints(db, submission.userId, vote === 1 ? 3 : -3);
    }
    await audit(db, { action: "votar", actorId: user._id, targetId: submission._id, detail: { value: vote } });
    return { ok: true, score };
}

export async function reviewSubmission(db, user, { submissionId, decision }) {
    if (!canReview(user)) {
        return { ok: false, error: "A revisão exige reputação de revisor." };
    }
    if (decision !== "aprovar" && decision !== "rejeitar") {
        return { ok: false, error: "A decisão tem de ser aprovar ou rejeitar." };
    }
    const submission = await db.collection("submissions").findOne({ _id: oid(submissionId), hidden: { $ne: true } });
    if (!submission) {
        return { ok: false, error: "Submissão não encontrada." };
    }
    if (String(submission.userId) === String(user._id)) {
        return { ok: false, error: "O autor não pode rever a própria submissão." };
    }
    await db.collection("reviews").updateOne(
        { submissionId: submission._id, userId: user._id },
        {
            $set: {
                submissionId: submission._id,
                userId: user._id,
                decision,
                versionNumber: submission.version,
                createdAt: new Date(),
            },
        },
        { upsert: true },
    );
    const reviews = await db.collection("reviews").find({ submissionId: submission._id }).toArray();
    let status = submission.status;
    if (reviews.length >= REVIEW_QUORUM) {
        const approvals = reviews.filter((item) => item.decision === "aprovar").length;
        const rejections = reviews.length - approvals;
        if (approvals > rejections) {
            status = "conclusao";
            await addPoints(db, submission.userId, 10);
        } else if (rejections > approvals) {
            status = "rejeitada";
            await addPoints(db, submission.userId, -2);
        }
        await db.collection("submissions").updateOne({ _id: submission._id }, { $set: { status, updatedAt: new Date() } });
    } else {
        await db.collection("submissions").updateOne({ _id: submission._id }, { $set: { status: "em_revisao", updatedAt: new Date() } });
        status = "em_revisao";
    }
    await audit(db, { action: "rever", actorId: user._id, targetId: submission._id, detail: { decision, status } });
    return { ok: true, status, reviews: reviews.length };
}

export async function flagSubmission(db, user, { submissionId, reason }) {
    if (!sessionIsComplete(user)) {
        return { ok: false, error: "Inicia sessão para denunciar." };
    }
    const text = String(reason || "").trim();
    if (text.length < 20) {
        return { ok: false, error: "A denúncia precisa de pelo menos 20 caracteres." };
    }
    await db.collection("flags").insertOne({
        submissionId: oid(submissionId),
        userId: user._id,
        reason: text,
        createdAt: new Date(),
    });
    await audit(db, { action: "denunciar", actorId: user._id, targetId: oid(submissionId) });
    return { ok: true };
}

export async function hideSubmission(db, user, submissionId) {
    if (!canModerate(user)) {
        return { ok: false, error: "Ocultar conteúdo exige reputação de auditor." };
    }
    await db.collection("submissions").updateOne(
        { _id: oid(submissionId) },
        { $set: { hidden: true, status: "oculta", updatedAt: new Date() } },
    );
    await audit(db, { action: "ocultar", actorId: user._id, targetId: oid(submissionId) });
    return { ok: true };
}

export async function requestCorrection(db, input) {
    const email = String(input?.email || "").trim().toLowerCase();
    const message = String(input?.message || "").trim();
    const nif = String(input?.nif || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, error: "Indica um email de contacto." };
    }
    if (message.length < 30) {
        return { ok: false, error: "Descreve o pedido em pelo menos 30 caracteres." };
    }
    if (nif && !isNif(nif)) {
        return { ok: false, error: "O NIF tem de ter 9 dígitos." };
    }
    await db.collection("correctionRequests").insertOne({
        email,
        nif: nif || null,
        message,
        createdAt: new Date(),
        status: "recebido",
    });
    return { ok: true };
}

export async function createMcpToken(db, user, label) {
    if (!sessionIsComplete(user)) {
        return { ok: false, error: "A conta precisa de email confirmado e passkey." };
    }
    const token = `tr_${randomToken(24)}`;
    await db.collection("mcpTokens").insertOne({
        userId: user._id,
        tokenHash: hashSecret(token),
        label: String(label || "MCP").slice(0, 40),
        createdAt: new Date(),
        revokedAt: null,
    });
    return { ok: true, token };
}

export async function revokeMcpToken(db, user, tokenId) {
    await db.collection("mcpTokens").updateOne(
        { _id: oid(tokenId), userId: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } },
    );
    return { ok: true };
}

export async function userFromMcpToken(db, token) {
    if (!token) {
        return null;
    }
    const record = await db.collection("mcpTokens").findOne({ tokenHash: hashSecret(token), revokedAt: null });
    if (!record) {
        return null;
    }
    return db.collection("users").findOne({ _id: record.userId });
}

export async function listPublicSubmissions(db, { nif, contractId, limit = 30 } = {}) {
    const query = { hidden: { $ne: true } };
    if (nif) {
        query.$or = [{ targetNif: nif }, { relatedNif: nif }];
    }
    if (contractId) {
        query.contractId = String(contractId);
    }
    return db.collection("submissions").find(query).sort({ createdAt: -1 }).limit(limit).toArray();
}
