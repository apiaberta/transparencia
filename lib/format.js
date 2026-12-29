const euro = new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
});

const euroCompact = new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    notation: "compact",
    maximumFractionDigits: 1,
});

const integer = new Intl.NumberFormat("pt-PT", {
    maximumFractionDigits: 0,
});

const decimal = new Intl.NumberFormat("pt-PT", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
});

const dateLong = new Intl.DateTimeFormat("pt-PT", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
});

const dateShort = new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
});

const dateTime = new Intl.DateTimeFormat("pt-PT", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Lisbon",
});

export function formatEuro(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return "Valor não indicado";
    }
    return euro.format(Number(value));
}

export function formatEuroCompact(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return "Valor não indicado";
    }
    const amount = Number(value);
    if (Math.abs(amount) < 10000) {
        return euro.format(amount);
    }
    return euroCompact.format(amount);
}

export function formatEuroShort(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return "—";
    }
    const amount = Number(value);
    const abs = Math.abs(amount);
    const one = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    if (abs >= 1e9) {
        return `${(amount / 1e9).toLocaleString("pt-PT", one)} mil M€`;
    }
    if (abs >= 1e6) {
        return `${(amount / 1e6).toLocaleString("pt-PT", one)} M€`;
    }
    return formatEuro(amount);
}

export function formatInteger(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return "—";
    }
    return integer.format(Number(value));
}

export function formatPercent(value, digits = 1) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return "—";
    }
    return `${Number(value).toLocaleString("pt-PT", {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits,
    })} %`;
}

export function formatDecimal(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return "—";
    }
    return decimal.format(Number(value));
}

function parseIsoDate(value) {
    if (!value) {
        return null;
    }
    const text = String(value);
    const date = text.length <= 10 ? new Date(`${text}T00:00:00Z`) : new Date(text);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value) {
    const date = parseIsoDate(value);
    return date ? dateLong.format(date) : "Data não indicada";
}

export function formatDateShort(value) {
    const date = parseIsoDate(value);
    return date ? dateShort.format(date) : "—";
}

export function formatDateTime(value) {
    const date = parseIsoDate(value);
    return date ? dateTime.format(date) : "—";
}

export function formatMonthLabel(yearMonth) {
    if (yearMonth && /^\d{4}-\d{2}-\d{2}$/.test(yearMonth)) {
        const date = new Date(`${yearMonth}T00:00:00Z`);
        return new Intl.DateTimeFormat("pt-PT", {
            day: "2-digit",
            month: "2-digit",
            timeZone: "UTC",
        }).format(date);
    }
    if (!yearMonth || !/^\d{4}-\d{2}$/.test(yearMonth)) {
        return yearMonth || "—";
    }
    const date = new Date(`${yearMonth}-01T00:00:00Z`);
    return new Intl.DateTimeFormat("pt-PT", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    }).format(date);
}

export function plural(count, singular, pluralForm) {
    return Number(count) === 1 ? singular : pluralForm;
}
