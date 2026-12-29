import { Suspense } from "react";
import ObservatoryDashboard from "@/components/ObservatoryDashboard.js";
import SearchForm from "@/components/SearchForm.js";
import { DISTRICTS, PROCEDURE_TYPES } from "@/lib/config.js";
import { parseObservatoryFilters } from "@/lib/observatory.js";

export const metadata = {
    title: "Observatório",
    description: "KPIs, evolução e cruzamentos dos contratos públicos portugueses.",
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
            <Filters filters={filters} />
            <ObservatoryDashboard filters={filters} />
        </div>
    );
}

export default function HomePage({ searchParams }) {
    return (
        <>
            <section className="hero">
                <div className="shell grid gap-6 py-10">
                    <div>
                        <p className="text-sm text-white/70">Observatório</p>
                        <h1 className="mt-2 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>
                            Para onde vai o dinheiro público
                        </h1>
                        <p className="mt-3 max-w-xl text-white/80">
                            Cruza entidades, fornecedores e procedimentos. Cada número diz de onde vem e que período cobre.
                        </p>
                    </div>
                    <SearchForm large id="pesquisa-observatorio" />
                </div>
            </section>
            <Suspense fallback={<div className="shell py-8 muted">A carregar</div>}>
                <ObservatoryShell searchParams={searchParams} />
            </Suspense>
        </>
    );
}
