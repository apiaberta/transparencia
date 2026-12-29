import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle.js";

const LINKS = [
    { href: "/", label: "Observatório" },
    { href: "/fundos-eu", label: "Fundos europeus" },
    { href: "/auditoria", label: "Auditoria" },
    { href: "/para-ias", label: "Para IAs" },
    { href: "/pesquisa", label: "Pesquisa" },
    { href: "/metodologia", label: "Metodologia" },
    { href: "/dados-abertos", label: "Dados abertos" },
    { href: "/contribuicoes", label: "Contribuições" },
    { href: "/entrar", label: "Entrar" },
];

export default function SiteHeader() {
    return (
        <header className="site-header">
            <div className="shell flex flex-wrap items-center justify-between gap-4 py-4">
                <Link href="/" className="flex items-center gap-3 no-underline">
                    <Image src="/logo.svg" alt="" width={36} height={36} />
                    <span>
                        <span className="block text-sm font-semibold tracking-tight">Transparência</span>
                        <span className="muted block text-xs">Contratos e fundos</span>
                    </span>
                </Link>
                <nav aria-label="Principal" className="flex flex-wrap items-center gap-1">
                    {LINKS.map((link) => (
                        <Link key={link.href} href={link.href} className="nav-link">
                            {link.label}
                        </Link>
                    ))}
                    <ThemeToggle />
                </nav>
            </div>
        </header>
    );
}
