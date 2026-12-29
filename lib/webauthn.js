import {
    generateAuthenticationOptions,
    generateRegistrationOptions,
    verifyAuthenticationResponse,
    verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { SITE_NAME, SITE_URL } from "./config.js";

export function getWebAuthnConfig() {
    const origin = process.env.WEBAUTHN_ORIGIN
        || (process.env.NODE_ENV === "production" ? SITE_URL : `http://localhost:${process.env.PORT || 3021}`);
    const rpID = process.env.WEBAUTHN_RP_ID || new URL(origin).hostname;
    return { origin, rpID, rpName: SITE_NAME };
}

function toBase64(bytes) {
    return Buffer.from(bytes).toString("base64url");
}

function fromBase64(value) {
    return new Uint8Array(Buffer.from(value, "base64url"));
}

export async function registrationOptions(user, passkeys) {
    const { rpID, rpName } = getWebAuthnConfig();
    return generateRegistrationOptions({
        rpName,
        rpID,
        userName: user.email,
        userDisplayName: user.publicName,
        userID: new TextEncoder().encode(String(user._id)),
        attestationType: "none",
        excludeCredentials: passkeys.map((item) => ({
            id: item.credentialId,
            transports: item.transports,
        })),
        authenticatorSelection: {
            residentKey: "preferred",
            userVerification: "preferred",
        },
    });
}

export async function verifyRegistration(response, expectedChallenge) {
    const { origin, rpID } = getWebAuthnConfig();
    return verifyRegistrationResponse({
        response,
        expectedChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
    });
}

export async function authenticationOptions(passkeys) {
    const { rpID } = getWebAuthnConfig();
    return generateAuthenticationOptions({
        rpID,
        allowCredentials: passkeys.map((item) => ({
            id: item.credentialId,
            transports: item.transports,
        })),
        userVerification: "preferred",
    });
}

export async function verifyAuthentication(response, expectedChallenge, passkey) {
    const { origin, rpID } = getWebAuthnConfig();
    return verifyAuthenticationResponse({
        response,
        expectedChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        credential: {
            id: passkey.credentialId,
            publicKey: fromBase64(passkey.publicKey),
            counter: passkey.counter,
            transports: passkey.transports,
        },
    });
}

export function storedCredential(registrationInfo, transports) {
    return {
        credentialId: registrationInfo.credential.id,
        publicKey: toBase64(registrationInfo.credential.publicKey),
        counter: registrationInfo.credential.counter,
        transports: transports || registrationInfo.credential.transports || [],
    };
}
