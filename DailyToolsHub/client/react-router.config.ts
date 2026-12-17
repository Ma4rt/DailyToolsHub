import type { Config } from "@react-router/dev/config";
import { TOOLS } from "./app/tools/registry";

/**
 * Site estático: no build, cada página vira um arquivo HTML pronto (prerender), servido pela
 * CDN do Render sem servidor Node. Assim o site nunca "dorme" e abre rápido no primeiro acesso.
 * Página nova (fora do catálogo de ferramentas) precisa entrar na lista abaixo.
 */
export default {
  ssr: false,
  async prerender() {
    const pages = ["/", "/sobre", "/contato", "/privacidade", "/termos", "/utilities", "/sitemap.xml", "/robots.txt"];
    // O /ads.txt só existe com o AdSense configurado (ver app/monetization/config.ts)
    if (/^ca-pub-\d{10,20}$/.test((process.env.VITE_ADSENSE_CLIENT ?? "").trim())) pages.push("/ads.txt");
    return [...pages, ...TOOLS.map((tool) => `/${tool.slug}`)];
  },
} satisfies Config;
