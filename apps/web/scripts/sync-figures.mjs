// Copy the manual's figures into public/manual/figures so Vite serves them at /manual/figures/…
// The figures live with the content (packages/manual/content/figures, Git LFS); public/manual is generated and gitignored.
import { cpSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const from = fileURLToPath(new URL("../../../packages/manual/content/figures", import.meta.url));
const to = fileURLToPath(new URL("../public/manual/figures", import.meta.url));
mkdirSync(to, { recursive: true });
cpSync(from, to, { recursive: true });
console.log(`figures synced to ${to}`);
