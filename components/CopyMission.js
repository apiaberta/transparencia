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
        <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary" onClick={copy} id={id}>
                {copied ? "Copiada" : "Copiar missão"}
            </button>
            <Link className="text-sm underline" href="/contribuicoes">Submeter</Link>
        </div>
    );
}
