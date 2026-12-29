export const SITE_NAME = "Transparência";
export const SITE_HOST = "transparencia.apiaberta.pt";
export const SITE_URL = "https://transparencia.apiaberta.pt";

export const API_DOCS_URL = "https://app.apiaberta.pt/docs";
export const BASE_PORTAL_URL = "https://www.base.gov.pt";

export const DEFAULT_API_BASE_URL = "https://api.apiaberta.pt";

export const CACHE_SECONDS = 3600;

export const LIST_PAGE_SIZE = 100;
export const HOME_SAMPLE_PAGES = 6;
export const OBSERVATORY_YEARS = [2024, 2025, 2026];
export const DISTRICTS = [
    "Aveiro",
    "Beja",
    "Braga",
    "Bragança",
    "Castelo Branco",
    "Coimbra",
    "Évora",
    "Faro",
    "Guarda",
    "Leiria",
    "Lisboa",
    "Portalegre",
    "Porto",
    "Santarém",
    "Setúbal",
    "Viana do Castelo",
    "Vila Real",
    "Viseu",
    "Açores",
    "Madeira",
];
export const PROCEDURE_TYPES = [
    "Ajuste Direto Regime Geral",
    "Consulta Prévia",
    "Consulta Prévia Simplificada",
    "Concurso público",
    "Concurso limitado por prévia qualificação",
];
export const HOME_LATEST_COUNT = 12;
export const PROFILE_MAX_PAGES = 10;
export const SEARCH_PAGE_SIZE = 20;
export const CONTRACT_LIST_PAGE_SIZE = 25;

export const API_CONCURRENCY = 4;
export const API_TIMEOUT_MS = 4000;
export const AGGREGATION_TIMEOUT_MS = 12000;
export const DEFAULT_PORT = 3021;

export function getPort() {
    const raw = Number(process.env.PORT);
    return Number.isInteger(raw) && raw > 0 ? raw : DEFAULT_PORT;
}

export function getApiBaseUrl() {
    const raw = process.env.API_BASE_URL || DEFAULT_API_BASE_URL;
    return raw.replace(/\/$/, "");
}

export function officialContractUrl(id) {
    return `https://www.base.gov.pt/Base4/pt/detalhe/?type=contratos&id=${encodeURIComponent(id)}`;
}
