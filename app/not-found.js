import Link from "next/link";

export default function NotFound() {
    return (
        <div className="shell py-16">
            <h1 className="text-3xl font-black">Página não encontrada</h1>
            <p className="muted mt-3">Este endereço não existe neste portal.</p>
            <p className="mt-6">
                <Link href="/" className="btn btn-primary">
                    Voltar ao início
                </Link>
            </p>
        </div>
    );
}
