import { API_DOCS_URL } from "@/lib/config.js";

export const metadata = {
    title: "Dados abertos",
    description: "Como descarregar os contratos públicos pela API Aberta.",
};

export default function OpenDataPage() {
    return (
        <div className="shell space-y-8 py-10">
            <header>
                <h1 className="text-3xl font-black tracking-tight">Dados abertos</h1>
                <p className="muted mt-3 max-w-3xl">
                    Podes ler e descarregar os mesmos contratos que este portal usa. A documentação completa está no portal de developers.
                </p>
            </header>

            <section className="card space-y-3 p-5">
                <h2 className="text-xl font-semibold">Documentação</h2>
                <p>
                    <a className="text-primary-dark underline" href={API_DOCS_URL}>
                        {API_DOCS_URL}
                    </a>
                </p>
                <p className="muted">Os endpoints públicos do BASE funcionam sem chave. A API pede um ritmo moderado de pedidos.</p>
            </section>

            <section className="card space-y-4 p-5">
                <h2 className="text-xl font-semibold">Como descarregar</h2>
                <ol className="list-decimal space-y-3 pl-5">
                    <li>
                        Vê o estado e a data da última sincronização em{" "}
                        <code>https://api.apiaberta.pt/v1/base/meta</code>.
                    </li>
                    <li>
                        Percorre a lista paginada:{" "}
                        <code>https://api.apiaberta.pt/v1/base/contracts?page=1&amp;limit=100</code>. O limite máximo observado é 100.
                    </li>
                    <li>
                        Filtra por NIF, ano ou tipo de procedimento, por exemplo{" "}
                        <code>?nif=501206639&amp;year=2026</code>. O filtro de tipo precisa do nome exacto e do ano.
                    </li>
                    <li>
                        Pesquisa texto ou NIF em{" "}
                        <code>https://api.apiaberta.pt/v1/base/contracts/search?q=...</code>.
                    </li>
                    <li>
                        Para a ficha oficial de um contrato, usa{" "}
                        <code>https://api.apiaberta.pt/v1/base/contracts/lookup/ID</code> ou o link do BASE em cada página deste portal.
                    </li>
                    <li>
                        Os fundos europeus estão em{" "}
                        <code>https://api.apiaberta.pt/v1/fundos-eu/stats</code>,{" "}
                        <code>/beneficiarios</code>, <code>/projetos</code> e{" "}
                        <code>/agregados/resumo</code>.
                    </li>
                </ol>
            </section>

            <section className="card space-y-3 p-5">
                <h2 className="text-xl font-semibold">O que este portal não faz</h2>
                <p>
                    Não alteramos os dados do BASE e não escrevemos numa base de dados. Se encontrares um erro, a fonte a corrigir é o registo oficial. A metodologia explica o que cada indicador consegue e não consegue ver.
                </p>
            </section>
        </div>
    );
}
