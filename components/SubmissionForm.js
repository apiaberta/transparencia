"use client";

import { useEffect, useState } from "react";

export default function SubmissionForm({ defaults = {} }) {
    const [session, setSession] = useState(null);
    const [error, setError] = useState("");
    const [done, setDone] = useState("");
    const [form, setForm] = useState({
        type: defaults.type || "analise",
        title: defaults.title || "",
        content: defaults.content || "",
        officialUrl: defaults.officialUrl || "",
        targetNif: defaults.targetNif || "",
        relatedNif: defaults.relatedNif || "",
        contractId: defaults.contractId || "",
    });

    useEffect(() => {
        fetch("/api/auth/session").then((response) => response.json()).then(setSession).catch(() => setSession({ disponivel: false }));
    }, []);

    function update(key, value) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    async function submit(event) {
        event.preventDefault();
        setError("");
        const response = await fetch("/api/submissions", {
            method: "POST",
            headers: { "content-type": "application/json", "x-csrf-token": session?.csrf || "" },
            body: JSON.stringify(form),
        });
        const data = await response.json();
        if (!response.ok) {
            setError(data.error || "Não foi possível submeter.");
            return;
        }
        setDone(data.id);
    }

    if (!session) {
        return <p className="muted text-sm">A verificar a sessão…</p>;
    }
    if (!session.disponivel) {
        return <p className="coverage">A comunidade fica disponível quando MONGODB_URI estiver definido. O observatório continua só de leitura.</p>;
    }
    if (!session.user?.passkeyRegistered) {
        return <p className="text-sm"><a className="underline" href="/entrar">Entra com email confirmado e passkey</a> para submeter um sinal a verificar.</p>;
    }

    return (
        <form className="space-y-3" onSubmit={submit}>
            <label className="block text-sm">Tipo
                <select className="field mt-1" value={form.type} onChange={(event) => update("type", event.target.value)}>
                    <option value="analise">Análise de missão</option>
                    <option value="ligacao">Ligação descoberta</option>
                    <option value="dados">Dados novos</option>
                    <option value="sinal">Sinal a verificar</option>
                </select>
            </label>
            <label className="block text-sm">Título
                <input className="field mt-1" value={form.title} onChange={(event) => update("title", event.target.value)} required />
            </label>
            <label className="block text-sm">Texto
                <textarea className="field mt-1 min-h-40" value={form.content} onChange={(event) => update("content", event.target.value)} required />
            </label>
            <label className="block text-sm">Fonte oficial no BASE
                <input className="field mt-1" value={form.officialUrl} onChange={(event) => update("officialUrl", event.target.value)} required />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-sm">NIF
                    <input className="field mt-1" value={form.targetNif} onChange={(event) => update("targetNif", event.target.value)} />
                </label>
                <label className="block text-sm">NIF relacionado
                    <input className="field mt-1" value={form.relatedNif} onChange={(event) => update("relatedNif", event.target.value)} />
                </label>
                <label className="block text-sm">ID do contrato
                    <input className="field mt-1" value={form.contractId} onChange={(event) => update("contractId", event.target.value)} />
                </label>
            </div>
            <p className="muted text-sm">Descreve um sinal a verificar. Não uses acusações. A base guarda só a referência, não o contrato.</p>
            <button className="btn btn-primary" type="submit">Submeter</button>
            {error ? <p className="text-sm">{error}</p> : null}
            {done ? <p className="text-sm"><a className="underline" href={`/contribuicoes/${done}`}>Submissão registada</a></p> : null}
        </form>
    );
}
