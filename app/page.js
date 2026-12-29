import { Suspense } from "react";
import Link from "next/link";
import EuFundsDashboard from "@/components/EuFundsDashboard.js";
import ObservatoryDashboard from "@/components/ObservatoryDashboard.js";
import SearchForm from "@/components/SearchForm.js";
import { DISTRICTS, PROCEDURE_TYPES } from "@/lib/config.js";
import { parseObservatoryFilters } from "@/lib/observatory.js";

export const metadata = {
    title: "Observatório",
    description: "KPIs, evolução e cruzamentos dos contratos públicos e dos fundos europeus em Portugal.",
};

function Filters({ filters }) {
    return (
        <form className="grid gap-3 md:grid-cols-4" method="get">
            <label className="text-sm">
                Ano
                <select className="field mt-1" name="ano" defaultValue={String(filters.year)}>
                    <option value="2026">2026</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                </select>
            </label>
            <label className="text-sm">
                Distrito
                <select className="field mt-1" name="distrito" defaultValue={filters.district}>
                    <option value="">Todos</option>
                    {DISTRICTS.map((district) => (
                        <option key={district} value={district}>{district}</option>
                    ))}
                </select>
            </label>
            <label className="text-sm">
                Procedimento
                <select className="field mt-1" name="procedimento" defaultValue={filters.procedure}>
                    <option value="">Todos</option>
                    {PROCEDURE_TYPES.map((type) => (
                        <option key={type} value={type}>{type}</option>
                    ))}
                </select>
            </label>
            <div className="flex items-end">
                <button className="btn btn-primary w-full" type="submit">Aplicar filtros</button>
            </div>
        </form>
    );
}

async function ObservatoryShell({ searchParams }) {
    const filters = parseObservatoryFilters(await searchParams);
    return (
        <div className="shell space-y-6 py-8">
            <section className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="muted text-sm">Fundos europeus</p>
                        <h2 className="text-2xl font-semibold" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>
                            Para onde vão os fundos europeus em Portugal?
                        </h2>
                    </div>
                    <Link className="btn btn-secondary" href="/fundos-eu">Ver fundos europeus</Link>
                </div>
                <EuFundsDashboard compact />
            </section>
            <Filters filters={filters} />
            <ObservatoryDashboard filters={filters} />
        </div>
    );
}

export default function HomePage({ searchParams }) {
    return (
        <>
            <section className="hero">
                <div className="shell grid gap-8 py-10 lg:grid-cols-2">
                    <div>
                        <p className="text-sm text-white/70">Contratos públicos</p>
                        <h1 className="mt-2 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>
                            Para onde vai o dinheiro público
                        </h1>
                        <p className="mt-3 max-w-xl text-white/80">
                            Cruza entidades, fornecedores e procedimentos. Cada número diz de onde vem e que período cobre.
                        </p>
                    </div>
                    <div>
                        <p className="text-sm text-white/70">Fundos europeus</p>
                        <h2 className="mt-2 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>
                            Para onde vão os fundos europeus em Portugal?
                        </h2>
                        <p className="mt-3 max-w-xl text-white/80">
                            PT2020, REACT-EU, MAR 2020, PT2030 e PRR, cruzados com os contratos do mesmo NIF.
                        </p>
                    </div>
                    <div className="lg:col-span-2">
                        <SearchForm large id="pesquisa-observatorio" />
                    </div>
                </div>
            </section>
            <Suspense fallback={<div className="shell py-8 muted">A carregar</div>}>
                <ObservatoryShell searchParams={searchParams} />
            </Suspense>
        </>
    );
}
