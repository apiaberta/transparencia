import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { mailgunBaseUrl, mailProvider, sendMail } from "../lib/mail.js";

const ORIGINAL_FETCH = globalThis.fetch;
const KEYS = [
    "MAILGUN_API_KEY",
    "MAILGUN_DOMAIN",
    "MAILGUN_REGION",
    "MAILGUN_FROM",
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASS",
    "SMTP_FROM",
];
const ORIGINAL_ENV = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));

function restoreEnv() {
    for (const key of KEYS) {
        if (ORIGINAL_ENV[key] === undefined) {
            delete process.env[key];
        } else {
            process.env[key] = ORIGINAL_ENV[key];
        }
    }
}

afterEach(() => {
    restoreEnv();
    globalThis.fetch = ORIGINAL_FETCH;
});

describe("envio de email", () => {
    it("escolhe Mailgun quando MAILGUN_API_KEY existe", () => {
        process.env.MAILGUN_API_KEY = "key-test";
        process.env.SMTP_HOST = "smtp.example";
        assert.equal(mailProvider(), "mailgun");
    });

    it("usa o endpoint EU por omissão e o US quando MAILGUN_REGION=us", () => {
        assert.equal(mailgunBaseUrl("eu"), "https://api.eu.mailgun.net");
        assert.equal(mailgunBaseUrl("us"), "https://api.mailgun.net");
        assert.equal(mailgunBaseUrl(""), "https://api.eu.mailgun.net");
    });

    it("envia pelo Mailgun com fetch mockado e não chama a rede", async () => {
        process.env.MAILGUN_API_KEY = "key-test";
        process.env.MAILGUN_DOMAIN = "apiaberta.pt";
        process.env.MAILGUN_REGION = "eu";
        process.env.MAILGUN_FROM = "Transparência <nao-responder@apiaberta.pt>";
        delete process.env.SMTP_HOST;

        const calls = [];
        globalThis.fetch = async (url, options) => {
            calls.push({ url, options });
            return {
                ok: true,
                status: 200,
                async json() {
                    return { id: "<msg@apiaberta.pt>" };
                },
            };
        };

        const result = await sendMail({
            to: "ana@example.com",
            subject: "Código",
            text: "O teu código é 123456.",
        });

        assert.equal(result.delivered, true);
        assert.equal(result.provider, "mailgun");
        assert.equal(calls.length, 1);
        assert.equal(calls[0].url, "https://api.eu.mailgun.net/v3/apiaberta.pt/messages");
        assert.equal(calls[0].options.method, "POST");
        assert.equal(
            calls[0].options.headers.Authorization,
            `Basic ${Buffer.from("api:key-test").toString("base64")}`,
        );
        const body = String(calls[0].options.body);
        assert.match(body, /nao-responder%40apiaberta.pt/);
        assert.match(body, /ana%40example.com/);
        assert.match(body, /123456/);
    });

    it("escreve no log quando não há Mailgun nem SMTP", async () => {
        delete process.env.MAILGUN_API_KEY;
        delete process.env.SMTP_HOST;
        const result = await sendMail({
            to: "ana@example.com",
            subject: "Código",
            text: "123456",
        });
        assert.equal(result.logged, true);
        assert.equal(result.provider, "log");
    });
});
