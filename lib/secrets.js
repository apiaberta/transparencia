import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function randomToken(bytes = 32) {
    return randomBytes(bytes).toString("base64url");
}

export function hashSecret(value) {
    return createHash("sha256").update(String(value)).digest("hex");
}

export function safeEqual(left, right) {
    const a = Buffer.from(String(left));
    const b = Buffer.from(String(right));
    if (a.length !== b.length) {
        return false;
    }
    return timingSafeEqual(a, b);
}

export function sixDigitCode() {
    const value = randomBytes(4).readUInt32BE(0) % 1000000;
    return String(value).padStart(6, "0");
}
