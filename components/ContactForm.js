"use client";

import { useState } from "react";

export default function ContactForm() {
    const [message, setMessage] = useState("");
    const [email, setEmail] = useState("");
    const [nif, setNif] = useState("");
    const [status, setStatus] = useState("");

    async function submit(event) {
        event.preventDefault();
        const response = await fetch("/api/contacto", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email, nif, message }),
        });
        const data = await response.json();
        setStatus(response.ok ? "Pedido recebido." : data.error);
    }

    return (
        <form className="card space-y-3 p-5" onSubmit={submit}>
            <label className="block text-sm">Email
                <input className="field mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label className="block text-sm">NIF visado, se aplicável
                <input className="field mt-1" value={nif} onChange={(event) => setNif(event.target.value)} />
            </label>
            <label className="block text-sm">Pedido de correção ou remoção
                <textarea className="field mt-1 min-h-32" value={message} onChange={(event) => setMessage(event.target.value)} required />
            </label>
            <button className="btn btn-primary" type="submit">Enviar pedido</button>
            {status ? <p className="text-sm">{status}</p> : null}
        </form>
    );
}
