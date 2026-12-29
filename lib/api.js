import { cacheLife } from "next/cache";
import { API_MIN_INTERVAL_MS, LIST_PAGE_SIZE, getApiBaseUrl } from "./config.js";
import { parseContract } from "./parse.js";

let chain = Promise.resolve();
let lastCall = 0;

function waitTurn() {
    const run = chain.then(async () => {
        const now = Date.now();
        const wait = Math.max(0, API_MIN_INTERVAL_MS - (now - lastCall));
        if (wait) {
            await new Promise((resolve) => setTimeout(resolve, wait));
        }
        lastCall = Date.now();
    });
    chain = run.catch(() => {});
    return run;
}

function buildUrl(path, params = {}) {
    const url = new URL(path, `${getApiBaseUrl()}/`);
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === "") {
            continue;
        }
        url.searchParams.set(key, String(value));
    }
    return url;
}

async function requestJson(path, params) {
    await waitTurn();
    const url = buildUrl(path, params);
    const response = await fetch(url, {
        headers: {
            Accept: "application/json",
            "User-Agent": "transparencia.apiaberta.pt",
        },
        cache: "no-store",
    });

    if (response.status === 429) {
        const retry = Number(response.headers.get("retry-after") || 60);
        const error = new Error("A API pediu para esperarmos um pouco antes de voltar a consultar.");
        error.code = "rate_limit";
        error.retryAfter = retry;
        throw error;
    }

    if (!response.ok) {
        const error = new Error("Não foi possível ler os dados da API Aberta.");
        error.code = "http_error";
        error.status = response.status;
        throw error;
    }

    return response.json();
}

function normalizeList(payload) {
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    return {
        total: Number(payload?.total) || 0,
        page: Number(payload?.page) || 1,
        limit: Number(payload?.limit) || rows.length,
        pages: Number(payload?.pages) || 1,
        source: payload?.source || null,
        query: payload?.query || null,
        contracts: rows.map(parseContract),
    };
}

export async function getStatus() {
    "use cache";
    cacheLife("hours");
    return requestJson("/v1/status");
}

export async function getBaseMeta() {
    "use cache";
    cacheLife("hours");
    return requestJson("/v1/base/meta");
}

export async function listContracts({ page = 1, limit = LIST_PAGE_SIZE, nif, type, year } = {}) {
    "use cache";
    cacheLife("hours");
    const payload = await requestJson("/v1/base/contracts", { page, limit, nif, type, year });
    return normalizeList(payload);
}

export async function searchContracts({ q, nif, page = 1, limit = LIST_PAGE_SIZE } = {}) {
    "use cache";
    cacheLife("hours");
    const payload = await requestJson("/v1/base/contracts/search", { q, nif, page, limit });
    return normalizeList(payload);
}

export async function lookupContract(id) {
    "use cache";
    cacheLife("hours");
    try {
        const payload = await requestJson(`/v1/base/contracts/lookup/${encodeURIComponent(id)}`);
        if (payload?.error) {
            return { ok: false, error: payload.error, data: null };
        }
        return { ok: true, error: null, data: payload };
    } catch (error) {
        return { ok: false, error: error.message, data: null };
    }
}

export async function countContracts(filters = {}) {
    const result = await listContracts({ ...filters, page: 1, limit: 1 });
    return result.total;
}

export async function fetchContractPages({ nif, pages, year } = {}) {
    const first = await listContracts({ nif, year, page: 1, limit: LIST_PAGE_SIZE });
    const maxPages = Math.min(first.pages || 1, pages || first.pages || 1);
    const contracts = [...first.contracts];

    for (let page = 2; page <= maxPages; page += 1) {
        const next = await listContracts({ nif, year, page, limit: LIST_PAGE_SIZE });
        contracts.push(...next.contracts);
    }

    return {
        total: first.total,
        pagesAvailable: first.pages,
        pagesFetched: maxPages,
        truncated: (first.pages || 1) > maxPages,
        contracts,
    };
}
