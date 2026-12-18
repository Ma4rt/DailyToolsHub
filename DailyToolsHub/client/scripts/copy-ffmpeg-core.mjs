// Copia o motor do FFmpeg (ffmpeg.wasm, versão sem multithread) de node_modules para
// public/ffmpeg/<versão>/, de onde o site o serve. Roda antes do build e do dev; os arquivos
// (~32 MB) não entram no git. A versão na pasta permite cache "imutável" de 1 ano.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkgDir = join(root, "node_modules", "@ffmpeg", "core");
const { version } = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const outDir = join(root, "public", "ffmpeg", version);
mkdirSync(outDir, { recursive: true });

for (const file of ["ffmpeg-core.js", "ffmpeg-core.wasm"]) {
  const src = join(pkgDir, "dist", "esm", file);
  const dest = join(outDir, file);
  if (existsSync(dest) && statSync(dest).size === statSync(src).size) continue;
  copyFileSync(src, dest);
  console.log(`ffmpeg: ${file} -> public/ffmpeg/${version}/`);
}
