import { cacheLife } from "next/cache";
import { AGGREGATION_TIMEOUT_MS, API_CONCURRENCY, API_TIMEOUT_MS, LIST_PAGE_SIZE, getApiBaseUrl } from "./config.js";
import { parseContract } from "./parse.js";
import { createRequestGate } from "./throttle.js";

const gate = createRequestGate({ concurrency: API_CONCURRENCY });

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

function rateLimitError(response) {
    const retryHeader = Number(response.headers.get("retry-after"));
    const resetHeader = Number(response.headers.get("x-ratelimit-reset"));
    const retryAfter = Number.isFinite(retryHeader) && retryHeader > 0
        ? retryHeader
        : Number.isFinite(resetHeader) && resetHeader > 0
            ? resetHeader
            : 2;
    const error = new Error("A API pediu para esperarmos um pouco antes de voltar a consultar.");
    error.code = "rate_limit";
    error.retryAfter = retryAfter;
    return error;
}

function observeRateLimit(response, noteCooldown) {
    const remaining = Number(response.headers.get("x-ratelimit-remaining"));
    const reset = Number(response.headers.get("x-ratelimit-reset"));
    if (remaining === 0 && Number.isFinite(reset) && reset > 0) {
        noteCooldown(reset * 1000);
    }
}

async function requestJson(path, params, timeoutMs = API_TIMEOUT_MS) {
    return gate.run(async ({ noteCooldown }) => {
        const url = buildUrl(path, params);
        let response;
        try {
            response = await fetch(url, {
                headers: {
                    Accept: "application/json",
                    "User-Agent": "transparencia.apiaberta.pt",
                },
                cache: "no-store",
                signal: AbortSignal.timeout(timeoutMs),
            });
        } catch (error) {
            const timeout = new Error("A API Aberta não respondeu a tempo.");
            timeout.code = "timeout";
            timeout.cause = error;
            throw timeout;
        }

        observeRateLimit(response, noteCooldown);

        if (response.status === 429) {
            throw rateLimitError(response);
        }

        if (!response.ok) {
            const error = new Error("Não foi possível ler os dados da API Aberta.");
            error.code = "http_error";
            error.status = response.status;
            throw error;
        }

        return response.json();
    });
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

export async function listContracts({ page = 1, limit = LIST_PAGE_SIZE, nif, type, year, local } = {}) {
    "use cache";
    cacheLife("hours");
    const payload = await requestJson("/v1/base/contracts", { page, limit, nif, type, year, local });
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

export async function getAggregation(path, params = {}) {
    "use cache";
    cacheLife("hours");
    try {
        const payload = await requestJson(path, params, AGGREGATION_TIMEOUT_MS);
        if (!payload || payload.error || payload.statusCode >= 400) {
            return { available: false, data: null };
        }
        return { available: true, data: payload };
    } catch {
        return { available: false, data: null };
    }
}

export async function getEuFunds(path, params = {}) {
    "use cache";
    cacheLife("minutes");
    try {
        const payload = await requestJson(path, params, AGGREGATION_TIMEOUT_MS);
        if (!payload || payload.error || payload.statusCode >= 400) {
            return {
                available: false,
                data: payload || null,
                status: payload?.statusCode || null,
                missing: payload?.statusCode === 404,
            };
        }
        return { available: true, data: payload, status: 200, missing: false };
    } catch (error) {
        return {
            available: false,
            data: null,
            status: error.status || null,
            missing: error.status === 404,
        };
    }
}

export async function fetchContractPages({ nif, pages, year, type, local } = {}) {
    const first = await listContracts({ nif, year, type, local, page: 1, limit: LIST_PAGE_SIZE });
    const maxPages = Math.min(first.pages || 1, pages || first.pages || 1);
    const contracts = [...first.contracts];

    if (maxPages > 1) {
        const rest = [];
        for (let page = 2; page <= maxPages; page += 1) {
            rest.push(page);
        }
        const pagesData = await Promise.all(
            rest.map((page) => listContracts({ nif, year, type, local, page, limit: LIST_PAGE_SIZE })),
        );
        for (const next of pagesData) {
            contracts.push(...next.contracts);
        }
    }

    return {
        total: first.total,
        pagesAvailable: first.pages,
        pagesFetched: maxPages,
        truncated: (first.pages || 1) > maxPages,
        contracts,
    };
}
