import { formatEuro, formatMonthLabel } from "@/lib/format.js";

export default function TimelineChart({ points }) {
    if (!points?.length) {
        return <p className="muted">Não há datas suficientes para desenhar a evolução.</p>;
    }

    const max = Math.max(...points.map((point) => point.value), 1);

    return (
        <div>
            <div className="flex h-40 items-end gap-px overflow-x-auto" role="img" aria-label="Valor dos contratos por mês">
                {points.map((point) => {
                    const height = Math.max(6, Math.round((point.value / max) * 152));
                    return (
                        <div key={point.month} className="flex h-full min-w-[3px] flex-1 flex-col items-center justify-end">
                            <div
                                className="w-full rounded-t"
                                style={{ height: `${height}px`, background: "var(--accent-2)" }}
                                title={`${formatMonthLabel(point.month)}: ${formatEuro(point.value)}`}
                            />
                        </div>
                    );
                })}
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted">
                <span>{formatMonthLabel(points[0].month)}</span>
                <span>{formatMonthLabel(points[points.length - 1].month)}</span>
            </div>
            <table className="sr-only">
                <caption>Valor e número de contratos por mês</caption>
                <thead>
                    <tr>
                        <th>Mês</th>
                        <th>Contratos</th>
                        <th>Valor</th>
                    </tr>
                </thead>
                <tbody>
                    {points.map((point) => (
                        <tr key={point.month}>
                            <td>{formatMonthLabel(point.month)}</td>
                            <td>{point.count}</td>
                            <td>{formatEuro(point.value)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
