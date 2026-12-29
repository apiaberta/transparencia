import Link from "next/link";

export default function SiteFooter() {
    return (
        <footer className="mt-auto border-t border-line">
            <div className="shell flex flex-col gap-3 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
                <p>dados via API Aberta</p>
                <p className="flex flex-wrap gap-4">
                    <Link href="/metodologia" className="underline">Metodologia</Link>
                    <Link href="/para-ias" className="underline">Para IAs</Link>
                    <Link href="/contacto" className="underline">Correção</Link>
                    <a href="https://github.com/apiaberta/transparencia" className="underline">Código aberto</a>
                </p>
            </div>
        </footer>
    );
}
