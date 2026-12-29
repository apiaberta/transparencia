import { formatEuroShort, formatInteger, formatMonthLabel } from "@/lib/format.js";

export function MonthlyChart({ points }) {
    const data = points || [];
    if (!data.length) {
        return <p className="muted">Não há meses suficientes nesta janela.</p>;
    }
    const maxCount = Math.max(...data.map((point) => Number(point.count) || 0), 1);
    const maxValue = Math.max(...data.map((point) => Number(point.value) || 0), 1);
    return (
        <div>
            <div className="flex h-52 items-end gap-1" role="img" aria-label="Contratos e valor por mês">
                {data.map((point) => {
                    const count = Number(point.count) || 0;
                    const value = Number(point.value) || 0;
                    const countHeight = Math.max(4, Math.round((count / maxCount) * 180));
                    const valueHeight = Math.max(4, Math.round((value / maxValue) * 180));
                    return (
                        <div key={point.month} className="flex h-full min-w-0 flex-1 items-end justify-center gap-px">
                            <div
                                className="w-1/2 rounded-t"
                                style={{ height: `${countHeight}px`, background: "#7aa2c8" }}
                                title={`${formatMonthLabel(point.month)}: ${formatInteger(count)} contratos`}
                            />
                            <div
                                className="w-1/2 rounded-t"
                                style={{ height: `${valueHeight}px`, background: "#d7b56d" }}
                                title={`${formatMonthLabel(point.month)}: ${formatEuro(value)}`}
                            />
                        </div>
                    );
                })}
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted">
                <span>{formatMonthLabel(data[0].month)}</span>
                <span>{formatMonthLabel(data[data.length - 1].month)}</span>
            </div>
            <p className="muted mt-2 text-xs">Azul: número de contratos. Dourado: valor contratual, cada série na sua escala.</p>
            <table className="sr-only">
                <caption>Contratos e valor por mês</caption>
                <thead>
                    <tr>
                        <th>Mês</th>
                        <th>Contratos</th>
                        <th>Valor</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((point) => (
                        <tr key={point.month}>
                            <td>{formatMonthLabel(point.month)}</td>
                            <td>{formatInteger(point.count)}</td>
                            <td>{formatEuro(point.value)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function CountBars({ rows, labelKey, valueKey = "contracts", money = false }) {
    if (!rows?.length) {
        return <p className="muted">Sem contagens para mostrar.</p>;
    }
    const max = Math.max(...rows.map((row) => Number(row[valueKey]) || 0), 1);
    return (
        <ul className="space-y-2">
            {rows.map((row) => {
                const value = Number(row[valueKey]) || 0;
                const width = Math.max(2, Math.round((value / max) * 100));
                return (
                    <li key={String(row[labelKey])}>
                        <div className="mb-1 flex justify-between gap-3 text-sm">
                            <span>{row[labelKey]}</span>
                            <span className="muted">{money ? formatEuroShort(value) : formatInteger(value)}</span>
                        </div>
                        <div className="bar" aria-hidden="true">
                            <span style={{ width: `${width}%` }} />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
