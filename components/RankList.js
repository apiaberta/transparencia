import Link from "next/link";
import { formatEuroShort, formatInteger, plural } from "@/lib/format.js";

export default function RankList({ items, role, empty, countLabel }) {
    if (!items?.length) {
        return <p className="muted">{empty}</p>;
    }

    const max = items[0]?.value || 1;

    return (
        <ol className="space-y-3">
            {items.map((item, index) => {
                const href = item.href || (item.nif
                    ? role === "entity"
                        ? `/entidade/${item.nif}`
                        : `/empresa/${item.nif}`
                    : null);
                const width = Math.max(6, Math.round((item.value / max) * 100));
                return (
                    <li key={item.key || item.nif || item.name}>
                        <div className="mb-1 flex items-baseline justify-between gap-3">
                            <div className="min-w-0">
                                <span className="muted mr-2 text-xs">{index + 1}</span>
                                {href ? (
                                    <Link href={href} className="font-medium hover:underline">
                                        {item.name}
                                    </Link>
                                ) : (
                                    <span className="font-medium">
                                        {item.name}
                                        <span className="muted"> · sem NIF</span>
                                    </span>
                                )}
                            </div>
                            <div className="shrink-0 text-right text-sm">
                                <div className="font-semibold">{formatEuroShort(item.value)}</div>
                                <div className="muted text-xs">
                                    {formatInteger(item.count)} {countLabel || plural(item.count, "contrato", "contratos")}
                                </div>
                            </div>
                        </div>
                        <div className="bar" aria-hidden="true">
                            <span style={{ width: `${width}%` }} />
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
