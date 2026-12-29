import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export async function GET() {
    const root = path.join(process.cwd(), "skills");
    const names = await readdir(root);
    const skills = [];
    for (const name of names) {
        const file = path.join(root, name, "SKILL.md");
        try {
            const text = await readFile(file, "utf8");
            skills.push({ name, url: `/skills/${name}`, preview: text.slice(0, 180) });
        } catch {
            // Ignore folders without SKILL.md.
        }
    }
    return Response.json({ skills });
}
