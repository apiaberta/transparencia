"use client";

export default function ErrorPage({ reset }) {
    return (
        <div className="shell py-16">
            <h1 className="text-3xl font-black">Algo falhou ao abrir esta página</h1>
            <p className="muted mt-3">O problema está do nosso lado ou na leitura da API. Podes tentar outra vez.</p>
            <button type="button" className="btn btn-primary mt-6" onClick={() => reset()}>
                Tentar outra vez
            </button>
        </div>
    );
}
