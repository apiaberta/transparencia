export default function EuFundsBlock({ nif, funds }) {
    return (
        <section className="card p-5">
            <h2 className="text-lg font-semibold">Fundos europeus</h2>
            <p className="muted mt-2 text-sm">
                Cruzamento previsto com a API de fundos europeus para o NIF {nif}. Enquanto essa API não responder, este bloco não mostra valores.
            </p>
            {funds?.available ? (
                <p className="mt-3 text-sm">A API devolveu dados para este NIF. Os valores abaixo vêm dessa resposta.</p>
            ) : (
                <p className="mt-4 text-2xl font-semibold">Em breve</p>
            )}
        </section>
    );
}
