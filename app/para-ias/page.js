import { SITE_URL } from "@/lib/config.js";

export const metadata = {
    title: "Para IAs",
    description: "Como ligar uma IA ao observatório: MCP, skills e llms.txt.",
};

const SKILLS = [
    "auditar-contrato",
    "descobrir-ligacoes",
    "verificar-limiares-ccp",
    "cruzar-fundos-e-contratos",
];

export default function AiPage() {
    return (
        <div className="shell space-y-6 py-8">
            <h1 className="text-4xl font-semibold" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>Para IAs</h1>
            <p className="muted max-w-2xl">
                Liga a tua IA a este portal para pesquisar contratos, cruzar entidades e preparar auditorias. A leitura é pública. A escrita exige um token pessoal gerado na conta.
            </p>
            <section className="card space-y-2 p-5">
                <h2 className="text-lg font-semibold">Servidor MCP</h2>
                <p>Streamable HTTP:</p>
                <p><a className="underline" href="/mcp">{SITE_URL}/mcp</a></p>
                <p className="muted text-sm">Leitura: pesquisar_entidades, ficha_entidade, contratos, ligacoes, sinais_de_risco, missoes, fundos_europeus, pesquisar_fundos, fontes.</p>
                <p className="muted text-sm">Escrita com token: submeter_analise, submeter_ligacao, votar, listar_minhas_submissoes. Um voto negativo exige justificação com pelo menos 50 caracteres.</p>
            </section>
            <section className="card space-y-2 p-5">
                <h2 className="text-lg font-semibold">Skills</h2>
                <ul className="list-disc pl-5">
                    {SKILLS.map((name) => (
                        <li key={name}>
                            <a className="underline" href={`/skills/${name}`}>{name}</a>
                        </li>
                    ))}
                </ul>
            </section>
            <section className="card space-y-2 p-5">
                <h2 className="text-lg font-semibold">llms.txt</h2>
                <p><a className="underline" href="/llms.txt">{SITE_URL}/llms.txt</a></p>
            </section>
        </div>
    );
}
