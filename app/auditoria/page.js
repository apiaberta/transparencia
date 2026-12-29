import Link from "next/link";
import CopyMission from "@/components/CopyMission.js";
import InfoTip from "@/components/InfoTip.js";
import { parseObservatoryFilters, buildAnomalyFeed } from "@/lib/observatory.js";
import { buildSignalMission } from "@/lib/missions.js";
import { loadCrossingSignals, loadObservatorySample } from "@/lib/queries.js";
import { buildCrossingMission } from "@/lib/cruzamento.js";
import { formatEuroShort } from "@/lib/format.js";

export const metadata = {
    title: "Auditoria",
    description: "Missões curtas a partir de sinais reais.",
};

function shortTitle(title) {
    const text = String(title || "");
    return text.length > 90 ? `${text.slice(0, 87)}…` : text;
}

function MissionCard({ signal, text }) {
    return (
        <article className="card space-y-3 p-4">
            <span className="badge">{signal.kind}</span>
            <h2 className="text-lg font-semibold">
                {signal.href ? <Link href={signal.href} className="hover:underline">{shortTitle(signal.title)}</Link> : shortTitle(signal.title)}
            </h2>
            <p className="text-2xl font-semibold">{formatEuroShort(signal.value)}</p>
            <CopyMission text={text} id={`missao-${signal.id}`} />
        </article>
    );
}

export default async function AuditPage() {
    const filters = parseObservatoryFilters({});
    let signals = [];
    let crossing = [];
    let error = null;
    try {
        const sample = await loadObservatorySample(filters);
        signals = buildAnomalyFeed(sample.contracts, 8);
        const crossed = await loadCrossingSignals(sample.contracts, 8);
        crossing = crossed.signals;
    } catch (err) {
        error = err.message;
    }

    const cards = [
        ...crossing.map((signal) => ({ signal, text: buildCrossingMission(signal) })),
        ...signals.map((signal) => ({ signal, text: buildSignalMission(signal) })),
    ];

    return (
        <div className="shell space-y-6 py-8">
            <header>
                <h1 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>
                    Que casos vale a pena verificar?
                    <InfoTip text="Cada cartão é um sinal a verificar, não uma acusação. A missão completa copia-se para a tua IA." />
                </h1>
                <p className="muted mt-2">{cards.length} casos</p>
            </header>
            {error ? <p className="card p-4">{error}</p> : null}
            {!error && !cards.length ? <p className="card p-4">Nenhum caso nesta janela.</p> : null}
            <div className="grid gap-4 md:grid-cols-2">
                {cards.map(({ signal, text }) => (
                    <MissionCard key={signal.id} signal={signal} text={text} />
                ))}
            </div>
        </div>
    );
}
