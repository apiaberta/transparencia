"use client";

import { useEffect, useState } from "react";

export default function VotePanel({ submissionId, canReview }) {
    const [session, setSession] = useState(null);
    const [justification, setJustification] = useState("");
    const [reason, setReason] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetch("/api/auth/session").then((response) => response.json()).then(setSession).catch(() => setSession(null));
    }, []);

    async function send(url, body) {
        const response = await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json", "x-csrf-token": session?.csrf || "" },
            body: JSON.stringify(body),
        });
        const data = await response.json();
        setMessage(response.ok ? "Registado." : data.error);
        if (response.ok) {
            window.location.reload();
        }
    }

    if (!session?.user) {
        return <p className="text-sm"><a className="underline" href="/entrar">Entra</a> para votar.</p>;
    }

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
                <button className="btn" type="button" onClick={() => send(`/api/submissions/${submissionId}/vote`, { value: 1 })}>Voto positivo</button>
                <button className="btn" type="button" onClick={() => send(`/api/submissions/${submissionId}/vote`, { value: -1, justification })}>Voto negativo</button>
            </div>
            <label className="block text-sm">Justificação do voto negativo, mínimo 50 caracteres
                <textarea className="field mt-1 min-h-24" value={justification} onChange={(event) => setJustification(event.target.value)} />
            </label>
            {canReview ? (
                <div className="flex flex-wrap gap-2">
                    <button className="btn" type="button" onClick={() => send(`/api/submissions/${submissionId}/review`, { decision: "aprovar" })}>Aprovar</button>
                    <button className="btn" type="button" onClick={() => send(`/api/submissions/${submissionId}/review`, { decision: "rejeitar" })}>Rejeitar</button>
                    <button className="btn" type="button" onClick={() => send(`/api/submissions/${submissionId}/review`, { ocultar: true })}>Ocultar</button>
                </div>
            ) : null}
            <label className="block text-sm">Denúncia
                <textarea className="field mt-1 min-h-20" value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
            <button className="btn" type="button" onClick={() => send(`/api/submissions/${submissionId}/flag`, { reason })}>Denunciar</button>
            {message ? <p className="text-sm">{message}</p> : null}
        </div>
    );
}
