import { RegisterForm } from "@/components/AuthForms.js";

export const metadata = { title: "Criar conta" };

export default function RegisterPage() {
    return (
        <div className="shell max-w-xl space-y-4 py-8">
            <h1 className="text-4xl font-semibold" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>Criar conta</h1>
            <p className="muted">Email obrigatório, confirmação por código e passkey. Sem login social. Guardamos só o email e o nome público.</p>
            <RegisterForm />
        </div>
    );
}
