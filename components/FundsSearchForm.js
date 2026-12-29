import { FUND_SOURCES } from "@/lib/fundos.js";

export default function FundsSearchForm({ filters = {} }) {
    return (
        <form className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" method="get" action="/fundos-eu">
            <label className="text-sm">
                Nome ou NIF
                <input className="field mt-1" name="q" defaultValue={filters.q || filters.nif || ""} placeholder="Empresa, entidade ou NIF" />
            </label>
            <label className="text-sm">
                Fonte
                <select className="field mt-1" name="fonte" defaultValue={filters.fonte || ""}>
                    <option value="">Todas</option>
                    {FUND_SOURCES.map((source) => (
                        <option key={source.id} value={source.id}>{source.label}</option>
                    ))}
                </select>
            </label>
            <label className="text-sm">
                Programa
                <input className="field mt-1" name="programa" defaultValue={filters.programa || ""} placeholder="PRR, Norte, ..." />
            </label>
            <label className="text-sm">
                Concelho
                <input className="field mt-1" name="concelho" defaultValue={filters.concelho || ""} placeholder="Concelho, sobretudo no PRR" />
            </label>
            <div className="flex items-end">
                <button className="btn btn-primary w-full" type="submit">Pesquisar fundos</button>
            </div>
        </form>
    );
}
