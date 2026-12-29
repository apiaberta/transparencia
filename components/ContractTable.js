import Link from "next/link";
import PartyLink from "./PartyLink.js";
import { officialContractUrl } from "@/lib/config.js";
import { formatDateShort, formatEuro } from "@/lib/format.js";

export default function ContractTable({ contracts, showEntity = true, showAwarded = true }) {
    if (!contracts?.length) {
        return null;
    }

    return (
        <div className="table-wrap">
            <table className="data">
                <thead>
                    <tr>
                        <th>Data</th>
                        <th>Objeto</th>
                        {showEntity ? <th>Entidade</th> : null}
                        {showAwarded ? <th>Adjudicatário</th> : null}
                        <th>Procedimento</th>
                        <th>Valor</th>
                        <th>BASE</th>
                    </tr>
                </thead>
                <tbody>
                    {contracts.map((contract) => (
                        <tr key={contract.id}>
                            <td className="whitespace-nowrap">{formatDateShort(contract.date)}</td>
                            <td>
                                <Link href={`/contrato/${contract.id}`} className="font-medium hover:underline">
                                    {contract.description}
                                </Link>
                                <div className="muted text-xs">{contract.local.label}</div>
                            </td>
                            {showEntity ? (
                                <td>
                                    <PartyLink party={contract.entity} role="entity" />
                                </td>
                            ) : null}
                            {showAwarded ? (
                                <td>
                                    <PartyLink party={contract.awarded} role="company" />
                                </td>
                            ) : null}
                            <td>{contract.type}</td>
                            <td className="whitespace-nowrap font-medium">{formatEuro(contract.value)}</td>
                            <td>
                                <a
                                    href={officialContractUrl(contract.id)}
                                    className="text-sm text-primary-dark underline"
                                    rel="noreferrer"
                                    target="_blank"
                                >
                                    Ficha oficial
                                </a>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
