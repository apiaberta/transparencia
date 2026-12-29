const NIF_FIELD = /^(\d{9})\s*[-–]\s*(.+)$/;
const NIF_ONLY = /^\d{9}$/;

export function isNif(value) {
    return NIF_ONLY.test(String(value || "").trim());
}

export function parseParty(raw) {
    const text = String(raw || "").trim();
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
    const text = String(raw || "").trim();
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
        description: String(row?.description || "").trim() || "Sem descrição",
        entity,
        awarded,
        value: Number.isFinite(value) ? value : null,
        date: date || null,
        year: date ? Number(date.slice(0, 4)) : null,
        type: String(row?.type || "").trim() || "Tipo não indicado",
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
