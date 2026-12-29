import { IBM_Plex_Sans, Newsreader } from "next/font/google";
import SiteFooter from "@/components/SiteFooter.js";
import SiteHeader from "@/components/SiteHeader.js";
import { SITE_NAME, SITE_URL } from "@/lib/config.js";
import "./globals.css";

const sans = IBM_Plex_Sans({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-sans",
    display: "swap",
});

const display = Newsreader({
    subsets: ["latin"],
    weight: ["500", "600", "700"],
    variable: "--font-display",
    display: "swap",
});

export const metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: `${SITE_NAME} · Observatório dos contratos públicos`,
        template: `%s · ${SITE_NAME}`,
    },
        description: "Dashboard dos contratos públicos e dos fundos europeus em Portugal: quem gasta, quem recebe e que cruzamentos merecem verificação.",
    openGraph: {
        type: "website",
        locale: "pt_PT",
        siteName: SITE_NAME,
        title: `${SITE_NAME} · Observatório dos contratos públicos`,
        description: "Cruzamento de contratos do Portal BASE, com fonte e período em cada número.",
        url: SITE_URL,
    },
    icons: {
        icon: "/favicon.svg",
    },
};

export default function RootLayout({ children }) {
    return (
        <html lang="pt-PT" data-theme="dark" className={`${sans.variable} ${display.variable} h-full`}>
            <head>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `try{var t=localStorage.getItem("transparencia-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}`,
                    }}
                />
            </head>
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
