import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(_request, { params }) {
    const { name } = await params;
    if (!/^[a-z0-9-]+$/.test(name)) {
        return new Response("Skill inválida", { status: 400 });
    }
    try {
        const text = await readFile(path.join(process.cwd(), "skills", name, "SKILL.md"), "utf8");
        return new Response(text, {
            headers: {
                "content-type": "text/markdown; charset=utf-8",
                "content-disposition": `attachment; filename="${name}-SKILL.md"`,
            },
        });
    } catch {
        return new Response("Skill não encontrada", { status: 404 });
    }
}
