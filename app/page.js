import { Suspense } from "react";
import HomeDashboard from "@/components/HomeDashboard.js";
import SearchForm from "@/components/SearchForm.js";

export const metadata = {
    title: "Observatório",
    description: "Para onde vai o dinheiro público em Portugal.",
};

export default function HomePage() {
    return (
        <>
            <section className="hero">
                <div className="shell grid gap-5 py-8">
                    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl lg:whitespace-nowrap" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>
                        Para onde vai o dinheiro público em Portugal
                    </h1>
                    <SearchForm large id="pesquisa-observatorio" />
                </div>
            </section>
            <div className="shell py-8">
                <Suspense fallback={<p className="muted">A carregar</p>}>
                    <HomeDashboard />
                </Suspense>
            </div>
        </>
    );
}
