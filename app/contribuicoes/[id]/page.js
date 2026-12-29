import { ObjectId } from "mongodb";
import { connection } from "next/server";
import { Suspense } from "react";
import ReviseForm from "@/components/ReviseForm.js";
import VotePanel from "@/components/VotePanel.js";
import { canReview } from "@/lib/community.js";
import { getDb, isDatabaseConfigured } from "@/lib/db.js";
import { currentSession } from "@/lib/session.js";

export const metadata = { title: "Contribuição" };

async function ContributionDetail({ params }) {
    const { id } = await params;
    await connection();
    if (!isDatabaseConfigured()) {
        return <p className="coverage">A comunidade está desligada: falta MONGODB_URI.</p>;
    }
    if (!ObjectId.isValid(id)) {
        return <p className="card p-4">Identificador inválido.</p>;
    }
    const db = await getDb();
    const item = await db.collection("submissions").findOne({ _id: new ObjectId(id) });
    if (!item || item.hidden) {
        return <p className="card p-4">Esta contribuição não está pública.</p>;
    }
    const author = await db.collection("users").findOne({ _id: item.userId });
    const versions = await db.collection("submissionVersions").find({ submissionId: item._id }).sort({ versionNumber: 1 }).toArray();
    const votes = await db.collection("votes").find({ submissionId: item._id, value: -1 }).toArray();
    const reviews = await db.collection("reviews").find({ submissionId: item._id }).toArray();
    const { user } = await currentSession();

    return (
        <article className="space-y-5">
            <header>
                <p className="muted text-sm">{item.type} · {item.status} · versão {item.version}</p>
                <h1 className="text-3xl font-semibold">{item.title}</h1>
                <p className="muted mt-2 text-sm">Por {author?.publicName || "autor"} · pontuação {item.score}</p>
            </header>
            <p className="whitespace-pre-wrap">{item.content}</p>
            <p className="text-sm">
                Fonte: <a className="underline" href={item.officialUrl} target="_blank" rel="noreferrer">{item.officialUrl}</a>
            </p>
            <p className="muted text-sm">
                {item.contractId ? <a className="underline" href={`/contrato/${item.contractId}`}>Contrato {item.contractId}</a> : null}
                {item.targetNif ? <> · <a className="underline" href={`/entidade/${item.targetNif}`}>NIF {item.targetNif}</a></> : null}
                {item.relatedNif ? <> · <a className="underline" href={`/empresa/${item.relatedNif}`}>NIF {item.relatedNif}</a></> : null}
            </p>
            <section className="card p-5">
                <h2 className="mb-3 text-lg font-semibold">Votos e revisão</h2>
                <VotePanel submissionId={id} canReview={canReview(user)} />
            </section>
            {votes.length ? (
                <section className="card space-y-3 p-5">
                    <h2 className="text-lg font-semibold">Justificações dos votos negativos</h2>
                    {votes.map((vote) => (
                        <p key={String(vote._id)} className="text-sm">{vote.justification}</p>
                    ))}
                </section>
            ) : null}
            <section className="card space-y-2 p-5">
                <h2 className="text-lg font-semibold">Histórico de versões</h2>
                {versions.map((version) => (
                    <p key={String(version._id)} className="text-sm">Versão {version.versionNumber}: {version.changelog}</p>
                ))}
                <p className="muted text-sm">Revisões registadas: {reviews.length}. A conclusão exige quorum de 3 revisores.</p>
            </section>
            {user && String(user._id) === String(item.userId) ? (
                <section className="card p-5">
                    <ReviseForm submissionId={id} title={item.title} content={item.content} officialUrl={item.officialUrl} />
                </section>
            ) : null}
        </article>
    );
}

export default function ContributionPage({ params }) {
    return (
        <div className="shell py-8">
            <Suspense fallback={<p className="muted">A ler a contribuição…</p>}>
                <ContributionDetail params={params} />
            </Suspense>
        </div>
    );
}
