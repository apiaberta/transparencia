"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useState } from "react";

async function post(url, body, csrf) {
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            ...(csrf ? { "x-csrf-token": csrf } : {}),
        },
        body: JSON.stringify(body || {}),
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || "O pedido falhou.");
    }
    return data;
}

export function RegisterForm() {
    const router = useRouter();
    const [step, setStep] = useState("dados");
    const [email, setEmail] = useState("");
    const [publicName, setPublicName] = useState("");
    const [code, setCode] = useState("");
    const [csrf, setCsrf] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function submitAccount(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            await post("/api/auth/register", { email, publicName });
            setStep("codigo");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function submitCode(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            const result = await post("/api/auth/confirm", { email, code });
            setCsrf(result.csrf);
            setStep("passkey");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function registerPasskey() {
        setBusy(true);
        setError("");
        try {
            const options = await post("/api/auth/passkey/register-options", {}, csrf);
            const attestation = await startRegistration({ optionsJSON: options });
            await post("/api/auth/passkey/register-verify", attestation, csrf);
            router.push("/conta");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="card space-y-4 p-5">
            {step === "dados" ? (
                <form className="space-y-3" onSubmit={submitAccount}>
                    <label className="block text-sm">Nome público
                        <input className="field mt-1" value={publicName} onChange={(event) => setPublicName(event.target.value)} required />
                    </label>
                    <label className="block text-sm">Email
                        <input className="field mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                    </label>
                    <button className="btn btn-primary" disabled={busy} type="submit">Enviar código</button>
                </form>
            ) : null}
            {step === "codigo" ? (
                <form className="space-y-3" onSubmit={submitCode}>
                    <p className="muted text-sm">Introduz o código enviado para {email}. Em desenvolvimento o código aparece no log do servidor.</p>
                    <input className="field" value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" required />
                    <button className="btn btn-primary" disabled={busy} type="submit">Confirmar email</button>
                </form>
            ) : null}
            {step === "passkey" ? (
                <div className="space-y-3">
                    <p>O email está confirmado. Regista uma passkey para concluir a conta.</p>
                    <button className="btn btn-primary" disabled={busy} type="button" onClick={registerPasskey}>Registar passkey</button>
                </div>
            ) : null}
            {error ? <p className="text-sm">{error}</p> : null}
        </div>
    );
}

export function LoginForm() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [code, setCode] = useState("");
    const [csrf, setCsrf] = useState("");
    const [step, setStep] = useState("email");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function start(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            const result = await post("/api/auth/login", { email });
            if (result.precisaCodigo) {
                setStep("codigo");
                return;
            }
            const options = await post("/api/auth/passkey/login-options", { email });
            const assertion = await startAuthentication({ optionsJSON: options });
            await post("/api/auth/passkey/login-verify", { email, response: assertion });
            router.push("/conta");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function confirm(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            const result = await post("/api/auth/confirm", { email, code });
            setCsrf(result.csrf);
            setStep("passkey");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function registerPasskey() {
        setBusy(true);
        setError("");
        try {
            const options = await post("/api/auth/passkey/register-options", {}, csrf);
            const attestation = await startRegistration({ optionsJSON: options });
            await post("/api/auth/passkey/register-verify", attestation, csrf);
            router.push("/conta");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="card space-y-4 p-5">
            {step === "email" ? (
                <form className="space-y-3" onSubmit={start}>
                    <label className="block text-sm">Email
                        <input className="field mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
                    </label>
                    <button className="btn btn-primary" disabled={busy} type="submit">Entrar com passkey</button>
                </form>
            ) : null}
            {step === "codigo" ? (
                <form className="space-y-3" onSubmit={confirm}>
                    <input className="field" value={code} onChange={(event) => setCode(event.target.value)} required />
                    <button className="btn btn-primary" disabled={busy} type="submit">Confirmar código</button>
                </form>
            ) : null}
            {step === "passkey" ? (
                <button className="btn btn-primary" disabled={busy} type="button" onClick={registerPasskey}>Registar passkey</button>
            ) : null}
            {error ? <p className="text-sm">{error}</p> : null}
        </div>
    );
}
