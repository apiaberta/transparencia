import AccountPanel from "@/components/AccountPanel.js";

export const metadata = { title: "Conta" };

export default function AccountPage() {
    return (
        <div className="shell max-w-2xl space-y-4 py-8">
            <h1 className="text-4xl font-semibold" style={{ fontFamily: "var(--font-display), Newsreader, serif" }}>Conta</h1>
            <AccountPanel />
        </div>
    );
}
