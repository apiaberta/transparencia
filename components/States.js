export function EmptyState({ title, children }) {
    return (
        <div className="card p-6">
            <h2 className="text-lg font-semibold">{title}</h2>
            <div className="muted mt-2">{children}</div>
        </div>
    );
}

export function ErrorState({ title = "Não conseguimos ler os dados", children }) {
    return (
        <div className="card border-amber/40 p-6" role="alert">
            <h2 className="text-lg font-semibold">{title}</h2>
            <div className="muted mt-2">
                {children || "A API Aberta não respondeu. Tenta outra vez daqui a pouco."}
            </div>
        </div>
    );
}

export function CoverageNote({ children }) {
    return <p className="rounded-xl bg-paper-2 px-4 py-3 text-sm text-muted">{children}</p>;
}

export function PageSkeleton() {
    return (
        <div className="shell space-y-4 py-10" aria-busy="true" aria-live="polite">
            <div className="skeleton h-8 w-48" />
            <div className="skeleton h-24 w-full" />
            <div className="skeleton h-64 w-full" />
            <p className="muted text-sm">A carregar dados públicos…</p>
        </div>
    );
}
