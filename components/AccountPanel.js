"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function AccountPanel() {
    const router = useRouter();
    const [session, setSession] = useState(null);
    const [tokens, setTokens] = useState([]);
    const [fresh, setFresh] = useState("");
    const [label, setLabel] = useState("MCP");

    async function load() {
        const current = await fetch("/api/auth/session").then((response) => response.json());
        setSession(current);
        if (current.user) {
            const list = await fetch("/api/tokens").then((response) => response.json());
            setTokens(list.items || []);
        }
    }

    useEffect(() => {
        let cancelled = false;
        fetch("/api/auth/session")
            .then((response) => response.json())
            .then(async (current) => {
                if (cancelled) {
                    return;
                }
                setSession(current);
                if (current.user) {
                    const list = await fetch("/api/tokens").then((response) => response.json());
                    if (!cancelled) {
                        setTokens(list.items || []);
                    }
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setSession({ disponivel: false });
                }
            });
        return () => {
            cancelled = true;
        };
    }, []);

    async function createToken(event) {
        event.preventDefault();
        const response = await fetch("/api/tokens", {
            method: "POST",
            headers: { "content-type": "application/json", "x-csrf-token": session.csrf },
            body: JSON.stringify({ label }),
        });
        const data = await response.json();
        if (data.token) {
            setFresh(data.token);
        }
        await load();
    }

    async function revoke(id) {
        await fetch("/api/tokens", {
            method: "POST",
            headers: { "content-type": "application/json", "x-csrf-token": session.csrf },
            body: JSON.stringify({ revoke: id }),
        });
        await load();
    }

    async function logout() {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
    }

    if (!session) {
        return <p className="muted">A carregar a conta…</p>;
    }
    if (!session.disponivel) {
        return <p className="coverage">A comunidade está desligada porque MONGODB_URI não está definido.</p>;
    }
    if (!session.user) {
        return <p><a className="underline" href="/entrar">Entra</a> ou <a className="underline" href="/registo">cria conta</a>.</p>;
    }

    return (
        <div className="space-y-4">
            <section className="card space-y-2 p-5">
                <h2 className="text-lg font-semibold">{session.user.publicName}</h2>
                <p className="muted text-sm">Reputação {session.user.reputationPoints} · nível {session.user.tier}</p>
                <p className="text-sm">Email confirmado: {session.user.emailVerified ? "sim" : "não"} · Passkey: {session.user.passkeyRegistered ? "sim" : "não"}</p>
                <button className="btn" type="button" onClick={logout}>Sair</button>
            </section>
            <section className="card space-y-3 p-5">
                <h2 className="text-lg font-semibold">Tokens MCP</h2>
                <p className="muted text-sm">O token aparece uma vez. Guarda-o e revoga-o quando deixares de o usar.</p>
                <form className="flex flex-wrap gap-2" onSubmit={createToken}>
                    <input className="field max-w-xs" value={label} onChange={(event) => setLabel(event.target.value)} />
                    <button className="btn btn-primary" type="submit">Gerar token</button>
                </form>
                {fresh ? <p className="break-all text-sm">Token novo: {fresh}</p> : null}
                <ul className="space-y-2 text-sm">
                    {tokens.map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-3">
                            <span>{item.label}{item.revokedAt ? " · revogado" : ""}</span>
                            {!item.revokedAt ? <button className="btn" type="button" onClick={() => revoke(item.id)}>Revogar</button> : null}
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
