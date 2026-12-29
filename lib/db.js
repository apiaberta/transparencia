import { MongoClient } from "mongodb";

const globalStore = globalThis;

export function isDatabaseConfigured() {
    return Boolean(process.env.MONGODB_URI);
}

export async function getDb() {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        return null;
    }
    if (!globalStore.__transparenciaMongo) {
        const client = new MongoClient(uri);
        globalStore.__transparenciaMongo = client.connect().then(() => client);
    }
    const client = await globalStore.__transparenciaMongo;
    const dbName = process.env.MONGODB_DB || "apiaberta-transparencia";
    return client.db(dbName);
}

export async function closeDb() {
    if (!globalStore.__transparenciaMongo) {
        return;
    }
    const client = await globalStore.__transparenciaMongo;
    await client.close();
    globalStore.__transparenciaMongo = null;
}

export async function ensureIndexes(db) {
    await Promise.all([
        db.collection("users").createIndex({ email: 1 }, { unique: true }),
        db.collection("sessions").createIndex({ tokenHash: 1 }, { unique: true }),
        db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        db.collection("emailTokens").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        db.collection("passkeys").createIndex({ credentialId: 1 }, { unique: true }),
        db.collection("challenges").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        db.collection("submissions").createIndex({ createdAt: -1 }),
        db.collection("votes").createIndex({ submissionId: 1, userId: 1 }, { unique: true }),
        db.collection("reviews").createIndex({ submissionId: 1, userId: 1 }, { unique: true }),
        db.collection("mcpTokens").createIndex({ tokenHash: 1 }, { unique: true }),
    ]);
}
