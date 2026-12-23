// Spicetify tek bir .js dosyası ister. Kaynak dosyaları sırayla birleştirir.
// Kural: import'lar tek satır, export'lar bildirimin başında olmalı.
import { mkdir, readFile, writeFile } from "node:fs/promises";

const ORDER = ["i18n", "time", "segment", "store", "scene", "christmas", "background", "marker", "ui", "main"];
const OUTPUT = new URL("../dist/kesit.js", import.meta.url);

const parts = await Promise.all(
  ORDER.map(async (name) => {
    const source = await readFile(new URL(`../src/${name}.js`, import.meta.url), "utf8");
    const body = source
      .replace(/\r\n/g, "\n")
      .replace(/^import .*;\n/gm, "")
      .replace(/^export /gm, "");
    return `// --- src/${name}.js ---\n${body.trim()}\n`;
  }),
);

const bundle = `// Kesit - Spicetify eklentisi. Bu dosya üretilmiştir, src/ klasörünü düzenle.
(() => {
"use strict";

${parts.join("\n")}
})();
`;

if (process.argv.includes("--check")) {
  const current = (await readFile(OUTPUT, "utf8")).replace(/\r\n/g, "\n");
  if (current !== bundle) {
    console.error("dist/kesit.js güncel değil. Çalıştır: npm run build");
    process.exit(1);
  }
  console.log("dist/kesit.js güncel.");
} else {
  await mkdir(new URL(".", OUTPUT), { recursive: true });
  await writeFile(OUTPUT, bundle);
  console.log(`dist/kesit.js yazıldı (${(bundle.length / 1024).toFixed(1)} KB).`);
}
