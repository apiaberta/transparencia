import ContactForm from "@/components/ContactForm.js";

export const metadata = { title: "Correção ou remoção" };

export default function ContactPage() {
    return (
        <div className="shell max-w-xl space-y-4 py-8">
            <h1 className="text-4xl font-semibold" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>Pedido de correção</h1>
            <p className="muted">Se fores visado por uma submissão, pede correção ou remoção. O email fica só neste canal e não é publicado.</p>
            <ContactForm />
        </div>
    );
}
