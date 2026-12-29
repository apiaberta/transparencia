import { Inter } from "next/font/google";
import SiteFooter from "@/components/SiteFooter.js";
import SiteHeader from "@/components/SiteHeader.js";
import { SITE_NAME, SITE_URL } from "@/lib/config.js";
import "./globals.css";

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter",
    display: "swap",
});

export const metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: `${SITE_NAME} · Para onde vai o dinheiro público`,
        template: `%s · ${SITE_NAME}`,
    },
    description:
        "Consulta contratos públicos portugueses do Portal BASE: quem gasta, quem recebe e por que procedimento. Indicadores de risco com fonte oficial.",
    openGraph: {
        type: "website",
        locale: "pt_PT",
        siteName: SITE_NAME,
        title: `${SITE_NAME} · Para onde vai o dinheiro público`,
        description:
            "Contratos públicos do BASE, com pesquisa por entidade, empresa ou NIF, e indicadores explicados.",
        url: SITE_URL,
    },
    twitter: {
        card: "summary",
        title: `${SITE_NAME} · API Aberta`,
        description: "Transparência dos contratos públicos portugueses.",
    },
    icons: {
        icon: "/favicon.svg",
    },
};

export default function RootLayout({ children }) {
    return (
        <html lang="pt-PT" className={`${inter.variable} h-full`}>
            <body className="flex min-h-full flex-col antialiased">
                <a className="skip-link" href="#conteudo">
                    Saltar para o conteúdo
                </a>
                <SiteHeader />
                <div id="conteudo" className="flex-1">
                    {children}
                </div>
                <SiteFooter />
            </body>
        </html>
    );
}
