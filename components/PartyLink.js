import Link from "next/link";

export default function PartyLink({ party, role }) {
    if (!party) {
        return <span>Sem nome</span>;
    }

    if (!party.nif) {
        return (
            <span>
                {party.name}
                <span className="muted"> · sem NIF</span>
            </span>
        );
    }

    const href = role === "entity" ? `/entidade/${party.nif}` : `/empresa/${party.nif}`;
    return (
        <Link href={href} className="font-medium text-primary-dark underline-offset-2 hover:underline">
            {party.name}
        </Link>
    );
}
