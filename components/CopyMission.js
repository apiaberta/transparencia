"use client";

import Link from "next/link";
import { useState } from "react";

export default function CopyMission({ text, id = "missao-ia" }) {
    const [copied, setCopied] = useState(false);

    async function copy() {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    }

    return (
        <div className="space-y-3">
            <label className="block text-sm font-medium" htmlFor={id}>
                Missão pronta a copiar
            </label>
            <textarea
                id={id}
                readOnly
                value={text}
                rows={16}
                className="field min-h-64 font-mono text-xs leading-5"
            />
            <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn btn-primary" onClick={copy}>
                    {copied ? "Missão copiada" : "Copiar missão"}
                </button>
                <Link className="text-sm underline" href="/contribuicoes">Submeter análise</Link>
            </div>
        </div>
    );
}
