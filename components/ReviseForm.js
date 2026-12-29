"use client";

import { useEffect, useState } from "react";

export default function ReviseForm({ submissionId, title, content, officialUrl }) {
    const [session, setSession] = useState(null);
    const [form, setForm] = useState({ title, content, officialUrl, changelog: "" });
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetch("/api/auth/session").then((response) => response.json()).then(setSession).catch(() => setSession(null));
    }, []);

    async function submit(event) {
        event.preventDefault();
        const response = await fetch(`/api/submissions/${submissionId}/revise`, {
            method: "POST",
            headers: { "content-type": "application/json", "x-csrf-token": session?.csrf || "" },
            body: JSON.stringify(form),
        });
        const data = await response.json();
        setMessage(response.ok ? "Nova versão registada." : data.error);
        if (response.ok) {
            window.location.reload();
        }
    }

    if (!session?.user) {
        return null;
    }

    return (
        <form className="space-y-3" onSubmit={submit}>
            <h2 className="text-lg font-semibold">Corrigir</h2>
            <input className="field" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            <textarea className="field min-h-32" value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} />
            <input className="field" value={form.officialUrl} onChange={(event) => setForm({ ...form, officialUrl: event.target.value })} />
            <input className="field" placeholder="O que mudou" value={form.changelog} onChange={(event) => setForm({ ...form, changelog: event.target.value })} />
            <button className="btn" type="submit">Publicar nova versão</button>
            {message ? <p className="text-sm">{message}</p> : null}
        </form>
    );
}
