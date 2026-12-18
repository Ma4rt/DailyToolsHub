import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter(), tsconfigPaths()],
  // O ffmpeg.wasm cria o próprio worker (new URL("./worker.js", import.meta.url)): não pode ser
  // pré-empacotado pelo Vite no dev, e o worker precisa sair como módulo ES no build.
  optimizeDeps: { exclude: ["@ffmpeg/ffmpeg"] },
  worker: { format: "es" },
  // O build pode rodar com o dev aberto: sem isto o observador de arquivos trava no ffmpeg-core.wasm (EBUSY no Windows)
  server: { watch: { ignored: ["**/build/**"] } },
});
