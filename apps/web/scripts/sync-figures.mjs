// Copy each publication's figures (and parts-layout drawings) into public/library/<id>/ so Vite serves them at /library/<id>/figures/…
// The figures live with the content (packages/library/content/<id>/figures, Git LFS); public/library is generated and
// gitignored.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const content = fileURLToPath(new URL("../../../packages/library/content/", import.meta.url));
const out = fileURLToPath(new URL("../public/library/", import.meta.url));
rmSync(out, { recursive: true, force: true });
for (const pub of readdirSync(content, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  for (const folder of ["figures", "layouts"]) {
    const from = `${content}${pub.name}/${folder}`;
    if (!existsSync(from)) continue;
    mkdirSync(`${out}${pub.name}`, { recursive: true });
    cpSync(from, `${out}${pub.name}/${folder}`, { recursive: true, filter: (f) => !f.endsWith(".json") });
    console.log(`${folder} synced: ${pub.name}`);
  }
}

// Publishers' PDFs offered for download (Publication.pdf in packages/library/src/publications.ts), from docs/assets.
const assets = fileURLToPath(new URL("../../../docs/assets/", import.meta.url));
for (const [pub, file] of [
  ["technical-supplement", "yaesu_ftdx5000_sm.pdf"],
  ["vl-1000", "vl1000um.pdf"],
  ["vp-1000", "vp1000um.pdf"],
  ["vl-1000-supplement", "vl1000_vp1000sm.pdf"],
  ["dmu-2000-supplement", "FT-2000_DMU-2000_serv_2006.pdf"],
]) {
  // A Git LFS pointer is a few hundred bytes: publishing one would offer a broken file.
  if (statSync(`${assets}${file}`).size < 10_000) throw new Error(`${file} is not downloaded: run git lfs pull`);
  mkdirSync(`${out}${pub}`, { recursive: true });
  cpSync(`${assets}${file}`, `${out}${pub}/${file}`);
  console.log(`PDF synced: ${pub}`);
}
