import { LoginForm } from "@/components/AuthForms.js";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
    return (
        <div className="shell max-w-xl space-y-4 py-8">
            <h1 className="text-4xl font-semibold" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>Entrar</h1>
            <p className="muted">A entrada usa o email confirmado e a passkey da conta.</p>
            <LoginForm />
            <p className="text-sm"><a className="underline" href="/registo">Ainda não tens conta</a></p>
        </div>
    );
}
