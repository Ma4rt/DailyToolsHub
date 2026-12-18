// Copia do pdf.js (usado pelo PDF para Word) para public/pdfjs/<versão>/: o leitor que roda em segundo
// plano (pdf.worker, ~1,3 MB) e as fontes padrão de PDF (~0,8 MB; o navegador só baixa a que o PDF usa).
// O leitor vai como .js (não .mjs) para o servidor sempre mandar o tipo de arquivo de JavaScript.
// Roda antes do build e do dev; os arquivos não entram no git. A versão na pasta permite cache "imutável".
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkgDir = join(root, "node_modules", "pdfjs-dist");
const { version } = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const srcDir = join(pkgDir, "standard_fonts");
const outDir = join(root, "public", "pdfjs", version, "standard_fonts");
mkdirSync(outDir, { recursive: true });

let copied = 0;
for (const file of readdirSync(srcDir)) {
  const src = join(srcDir, file);
  const dest = join(outDir, file);
  if (existsSync(dest) && statSync(dest).size === statSync(src).size) continue;
  copyFileSync(src, dest);
  copied++;
}
const workerSrc = join(pkgDir, "legacy", "build", "pdf.worker.min.mjs");
const workerDest = join(root, "public", "pdfjs", version, "pdf.worker.min.js");
if (!existsSync(workerDest) || statSync(workerDest).size !== statSync(workerSrc).size) {
  copyFileSync(workerSrc, workerDest);
  copied++;
}
if (copied) console.log(`pdf.js: ${copied} arquivos -> public/pdfjs/${version}/`);
