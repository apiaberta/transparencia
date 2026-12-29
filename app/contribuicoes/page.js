import Link from "next/link";
import { Suspense } from "react";
import SubmissionForm from "@/components/SubmissionForm.js";
import { connection } from "next/server";
import { listPublicSubmissions } from "@/lib/community.js";
import { getDb, isDatabaseConfigured } from "@/lib/db.js";

export const metadata = { title: "Contribuições" };

async function ContributionList() {
    await connection();
    if (!isDatabaseConfigured()) {
        return <p className="coverage">A comunidade está desligada: falta MONGODB_URI. O observatório continua a funcionar só de leitura.</p>;
    }
    const db = await getDb();
    const items = await listPublicSubmissions(db, { limit: 40 });
    if (!items.length) {
        return <p className="card p-4">Ainda não há submissões públicas.</p>;
    }
    return (
        <ul className="space-y-3">
            {items.map((item) => (
                <li key={String(item._id)} className="card p-4">
                    <p className="muted text-xs">{item.type} · {item.status} · pontuação {item.score}</p>
                    <Link className="font-medium hover:underline" href={`/contribuicoes/${item._id}`}>{item.title}</Link>
                    <p className="muted text-sm">
                        {item.contractId ? `Contrato ${item.contractId}` : null}
                        {item.targetNif ? ` · NIF ${item.targetNif}` : null}
                    </p>
                </li>
            ))}
        </ul>
    );
}

export default function ContributionsPage() {
    return (
        <div className="shell space-y-6 py-8">
            <h1 className="text-4xl font-semibold" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>Contribuições</h1>
            <p className="muted max-w-2xl">Análises, ligações e sinais a verificar. Cada submissão aponta para uma fonte oficial e refere NIFs ou contratos da API. Os contratos não são copiados para esta base.</p>
            <section className="card p-5">
                <h2 className="mb-3 text-lg font-semibold">Nova submissão</h2>
                <SubmissionForm />
            </section>
            <Suspense fallback={<p className="muted">A ler contribuições…</p>}>
                <ContributionList />
            </Suspense>
        </div>
    );
}
