export default function sitemap() {
    const base = "https://transparencia.apiaberta.pt";
    return ["/", "/pesquisa", "/metodologia", "/dados-abertos"].map((path) => ({
        url: `${base}${path}`,
        changeFrequency: "daily",
        priority: path === "/" ? 1 : 0.7,
    }));
}
