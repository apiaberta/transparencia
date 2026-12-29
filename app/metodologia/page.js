import { INDICATOR_RULES, THRESHOLD_CHANGE_DATE } from "@/lib/indicators.js";
import { formatEuro } from "@/lib/format.js";

export const metadata = {
    title: "Metodologia",
    description: "Como calculamos os indicadores de risco e quais são os seus limites.",
};

export default function MethodologyPage() {
    const concentration = INDICATOR_RULES.directConcentration;
    const recurring = INDICATOR_RULES.recurringSupplier;
    const near = INDICATOR_RULES.nearLegalLimit;

    return (
        <div className="shell space-y-8 py-10">
            <header>
                <h1 className="text-3xl font-black tracking-tight">Indicadores e metodologia</h1>
                <p className="muted mt-3 max-w-3xl">
                    Mostramos sinais objetivos, com a regra à vista e ligação à fonte oficial. Um indicador não é uma acusação: pode haver uma razão legal, como um fornecedor exclusivo ou um mercado com poucas empresas.
                </p>
            </header>

            <section className="card space-y-3 p-5">
                <h2 className="text-xl font-semibold">Fonte e atualização</h2>
                <p>
                    Os contratos vêm do Portal BASE, através da API Aberta. A sincronização corre todos os dias às 03:00, hora de Lisboa. Este protótipo não guarda uma base de dados própria: lê a API, guarda a resposta em cache durante uma hora e calcula os indicadores no servidor.
                </p>
                <p>
                    Não há endpoints de agregação. Os totais nacionais de 2026 usam os filtros de ano e de tipo da API. Os rankings da página inicial usam uma amostra dos contratos mais recentes, e o período dessa amostra aparece no ecrã. As fichas de entidade e de empresa pedem os contratos desse NIF. Se o NIF tiver mais de 1 000 contratos, a ficha usa os mais recentes e diz isso.
                </p>
            </section>

            <section className="card space-y-3 p-5">
                <h2 className="text-xl font-semibold">{concentration.name}</h2>
                <p>
                    Regra atual: a mesma entidade e o mesmo adjudicatário, ambos com NIF, têm {concentration.minContracts} ou mais ajustes diretos numa janela de {concentration.windowYears} anos, ou a soma desses ajustes diretos atinge o limiar de ajuste direto de bens e serviços em vigor na data do contrato mais recente do grupo.
                </p>
                <p className="muted">
                    Limite: contratos sem NIF, frequentes em pessoas singulares, ficam de fora deste indicador. A regra é configurável no código, em `INDICATOR_RULES`.
                </p>
            </section>

            <section className="card space-y-3 p-5">
                <h2 className="text-xl font-semibold">{recurring.name}</h2>
                <p>
                    Regra atual: numa entidade com pelo menos {recurring.minContracts} contratos analisados, os {recurring.topCount} maiores fornecedores recebem mais de {Math.round(recurring.shareThreshold * 100)} % do valor.
                </p>
                <p className="muted">
                    Limite: entidades pequenas ou muito especializadas podem ter poucos fornecedores por natureza. O cálculo usa só os contratos carregados na ficha.
                </p>
            </section>

            <section className="card space-y-3 p-5">
                <h2 className="text-xl font-semibold">{near.name}</h2>
                <p>
                    Um ajuste direto ou uma consulta prévia dispara este indicador quando o preço contratual está nos {Math.round(near.band * 100)} % imediatamente abaixo do limiar legal, sem o atingir. O limiar usado é o que estava em vigor na data do contrato. A mudança do Decreto-Lei n.º 177/2026 aplica-se a partir de {THRESHOLD_CHANGE_DATE}.
                </p>
                <div className="table-wrap">
                    <table className="data">
                        <thead>
                            <tr>
                                <th>Procedimento</th>
                                <th>Até 30 set 2026</th>
                                <th>Desde 1 out 2026</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Ajuste direto, bens e serviços</td>
                                <td>{formatEuro(20000)}</td>
                                <td>{formatEuro(75000)}</td>
                            </tr>
                            <tr>
                                <td>Consulta prévia, bens e serviços</td>
                                <td>{formatEuro(75000)}</td>
                                <td>{formatEuro(130000)}</td>
                            </tr>
                            <tr>
                                <td>Ajuste direto, empreitadas</td>
                                <td>{formatEuro(30000)}</td>
                                <td>{formatEuro(150000)}</td>
                            </tr>
                            <tr>
                                <td>Consulta prévia, empreitadas</td>
                                <td>{formatEuro(150000)}</td>
                                <td>{formatEuro(1000000)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p className="muted">
                    Limite importante: a lista local do BASE não traz o tipo de contrato. Aplicamos os limiares de bens e serviços a todos os contratos. Um contrato de empreitada pode por isso ser assinalado, ou deixar de o ser, de forma incorreta. O limiar legal mede-se pelo valor estimado do procedimento; aqui usamos o preço contratual, que é o campo disponível.
                </p>
            </section>

            <section className="card space-y-3 p-5">
                <h2 className="text-xl font-semibold">Cruzamento com fundos europeus</h2>
                <p>
                    Os fundos vêm das listas oficiais de PT2020, REACT-EU, MAR 2020, PT2030 e PRR, através de `/v1/fundos-eu`. Um sinal de cruzamento descreve um facto a verificar: por exemplo, um NIF com fundo europeu elevado e vários ajustes diretos da mesma entidade na janela recente.
                </p>
                <p className="muted">
                    Os totais nacionais vêm de `/v1/fundos-eu/agregados`. A API classifica como empresa um NIF válido começado por 5; alguns institutos públicos, como o IEFP, aparecem assim e o portal não os mostra como empresa. O concelho aparece sobretudo no PRR. A entidade gestora do apoio não vem identificada; quando cruzamos um beneficiário com contratos, usamos o NIF da entidade adjudicante e dizemos esse limite.
                </p>
            </section>

            <section className="card space-y-3 p-5">
                <h2 className="text-xl font-semibold">Indicadores em breve</h2>
                <ul className="list-disc space-y-2 pl-5">
                    <li>
                        <strong>Aumento de preço durante o contrato.</strong> Precisa do preço total efetivo face ao preço contratual. Esse campo só existe em contratos fechados e ainda não entra no cálculo da fase 1.
                    </li>
                    <li>
                        <strong>Empresa criada pouco antes de ganhar.</strong> Precisa da data de constituição da empresa, que não está nas fontes atuais.
                    </li>
                </ul>
            </section>

            <section className="card space-y-3 p-5">
                <h2 className="text-xl font-semibold">Dados em falta</h2>
                <p>
                    Quando o adjudicatário não tem NIF, mostramos o nome e a nota «sem NIF». Muitas vezes trata-se de uma pessoa singular. Quando o local vem só como «Portugal», dizemos que falta o concelho. Não inventamos valores, nomes nem totais.
                </p>
            </section>
        </div>
    );
}
