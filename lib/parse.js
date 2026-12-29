const NIF_FIELD = /^(\d{9})\s*[-–]\s*(.+)$/;
const NIF_ONLY = /^\d{9}$/;

const NAMED_ENTITIES = {
    amp: "&",
    quot: '"',
    apos: "'",
    lt: "<",
    gt: ">",
    nbsp: " ",
};

function decodeEntity(match, body) {
    if (body[0] === "#") {
        const hex = body[1] === "x" || body[1] === "X";
        const code = Number.parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
        if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) {
            return match;
        }
        try {
            return String.fromCodePoint(code);
        } catch {
            return match;
        }
    }
    const named = NAMED_ENTITIES[body.toLowerCase()];
    return named === undefined ? match : named;
}

export function decodeHtmlEntities(value) {
    let text = String(value ?? "");
    for (let pass = 0; pass < 5; pass += 1) {
        const next = text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, decodeEntity);
        if (next === text) {
            break;
        }
        text = next;
    }
    return text;
}

export function decodeApiText(value) {
    return decodeHtmlEntities(value).trim();
}

export function isNif(value) {
    return NIF_ONLY.test(String(value || "").trim());
}

export function parseParty(raw) {
    const text = decodeApiText(raw);
    if (!text) {
        return {
            nif: null,
            name: "Sem nome",
            raw: "",
            hasNif: false,
            isIndividual: false,
        };
    }

    const matched = text.match(NIF_FIELD);
    if (matched) {
        return {
            nif: matched[1],
            name: matched[2].trim() || "Sem nome",
            raw: text,
            hasNif: true,
            isIndividual: false,
        };
    }

    const stripped = text.replace(/^[-–]\s*[-–]\s*/, "").trim();
    const looksIndividual = /^[-–]/.test(text) || !/\d{9}/.test(text);

    return {
        nif: null,
        name: stripped || text,
        raw: text,
        hasNif: false,
        isIndividual: looksIndividual,
    };
}

export function parseLocal(raw) {
    const text = decodeApiText(raw);
    if (!text) {
        return {
            raw: "",
            country: null,
            district: null,
            municipality: null,
            hasMunicipality: false,
            label: "Local não indicado",
        };
    }

    const parts = text.split(",").map((part) => part.trim()).filter(Boolean);
    const country = parts[0] || null;
    const district = parts[1] || null;
    const municipality = parts[2] || null;

    if (!district && !municipality) {
        return {
            raw: text,
            country,
            district: null,
            municipality: null,
            hasMunicipality: false,
            label: country === "Portugal" ? "Portugal, sem concelho" : text,
        };
    }

    return {
        raw: text,
        country,
        district,
        municipality,
        hasMunicipality: Boolean(municipality),
        label: [municipality, district].filter(Boolean).join(", ") || text,
    };
}

export function parseContract(row) {
    const entity = parseParty(row?.contractingEntity);
    const awarded = parseParty(row?.awarded);
    const local = parseLocal(row?.local);
    const value = Number(row?.value);
    const date = String(row?.date || "").slice(0, 10);

    return {
        id: String(row?.id || ""),
        description: decodeApiText(row?.description) || "Sem descrição",
        entity,
        awarded,
        value: Number.isFinite(value) ? value : null,
        date: date || null,
        year: date ? Number(date.slice(0, 4)) : null,
        type: decodeApiText(row?.type) || "Tipo não indicado",
        local,
        syncedAt: row?.synced_at || null,
        raw: row,
    };
}

export function normalizeQuery(value) {
    return String(value || "").trim().replace(/\s+/g, " ");
}

export function extractNifFromQuery(value) {
    const text = normalizeQuery(value);
    if (isNif(text)) {
        return text;
    }
    const digits = text.replace(/\s+/g, "");
    return isNif(digits) ? digits : null;
}
