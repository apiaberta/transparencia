import Link from "next/link";

export default function SiteFooter() {
    return (
        <footer className="mt-auto border-t border-line bg-white">
            <div className="shell flex flex-col gap-3 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
                <p>
                    Dados do Portal BASE, via{" "}
                    <a className="text-primary-dark underline" href="https://api.apiaberta.pt/v1/base/meta">
                        API Aberta
                    </a>
                    . Os indicadores são sinais para verificar, não conclusões.
                </p>
                <p className="flex flex-wrap gap-4">
                    <Link href="/metodologia" className="underline">
                        Metodologia
                    </Link>
                    <a href="https://github.com/apiaberta/transparencia" className="underline">
                        Código aberto
                    </a>
                </p>
            </div>
        </footer>
    );
}
