// Copy each publication's figures into public/library/<id>/figures so Vite serves them at /library/<id>/figures/…
// The figures live with the content (packages/library/content/<id>/figures, Git LFS); public/library is generated and
// gitignored.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const content = fileURLToPath(new URL("../../../packages/library/content/", import.meta.url));
const out = fileURLToPath(new URL("../public/library/", import.meta.url));
rmSync(out, { recursive: true, force: true });
for (const pub of readdirSync(content, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const from = `${content}${pub.name}/figures`;
  if (!existsSync(from)) continue;
  mkdirSync(`${out}${pub.name}`, { recursive: true });
  cpSync(from, `${out}${pub.name}/figures`, { recursive: true });
  console.log(`figures synced: ${pub.name}`);
}
