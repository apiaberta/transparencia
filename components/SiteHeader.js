import Image from "next/image";
import Link from "next/link";

const LINKS = [
    { href: "/", label: "Início" },
    { href: "/pesquisa", label: "Pesquisa" },
    { href: "/metodologia", label: "Metodologia" },
    { href: "/dados-abertos", label: "Dados abertos" },
];

export default function SiteHeader({ current }) {
    return (
        <header className="border-b border-white/10 bg-ink text-white">
            <div className="shell flex flex-wrap items-center justify-between gap-4 py-4">
                <Link href="/" className="flex items-center gap-3 no-underline">
                    <Image src="/favicon.svg" alt="" width={32} height={32} />
                    <span className="leading-tight">
                        <span className="block text-sm font-semibold tracking-tight">Transparência</span>
                        <span className="block text-xs text-white/70">API Aberta</span>
                    </span>
                </Link>
                <nav aria-label="Principal" className="flex flex-wrap gap-1">
                    {LINKS.map((link) => {
                        const active = current === link.href;
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                aria-current={active ? "page" : undefined}
                                className={`rounded-lg px-3 py-2 text-sm no-underline ${
                                    active ? "bg-white/12 text-white" : "text-white/80 hover:bg-white/8 hover:text-white"
                                }`}
                            >
                                {link.label}
                            </Link>
                        );
                    })}
                </nav>
            </div>
        </header>
    );
}
