import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("/privacidade", "routes/privacidade.tsx"),
  route("/termos", "routes/termos.tsx"),
  route("/sobre", "routes/sobre.tsx"),
  route("/contato", "routes/contato.tsx"),
  route("/ads.txt", "routes/ads-txt.ts"),
  route("/sitemap.xml", "routes/sitemap.ts"),
  route("/robots.txt", "routes/robots.ts"),

  // Endereços antigos: redirecionam (301) para as páginas novas
  route("/converter", "routes/legacy-redirect.tsx", { id: "legacy-converter" }),
  route("/video-converter", "routes/legacy-redirect.tsx", { id: "legacy-video-converter" }),
  route("/video-download", "routes/legacy-redirect.tsx", { id: "legacy-video-download" }),
  route("/utilities", "routes/legacy-redirect.tsx", { id: "legacy-utilities" }),

  // Uma página por ferramenta: /consulta-cnpj, /pdf-para-word, ... (ver tools/registry.ts)
  route("/:slug", "routes/tool.tsx"),
] satisfies RouteConfig;
