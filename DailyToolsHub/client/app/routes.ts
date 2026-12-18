import { type RouteConfig, index, route } from "@react-router/dev/routes";

// O /ads.txt só existe com o AdSense configurado: no site estático, toda rota com loader precisa ser gerada no build
const adsenseConfigured = /^ca-pub-\d{10,20}$/.test((process.env.VITE_ADSENSE_CLIENT ?? "").trim());

export default [
  index("routes/home.tsx"),
  route("/privacidade", "routes/privacidade.tsx"),
  route("/termos", "routes/termos.tsx"),
  route("/sobre", "routes/sobre.tsx"),
  route("/contato", "routes/contato.tsx"),
  route("/sitemap.xml", "routes/sitemap.ts"),
  route("/robots.txt", "routes/robots.ts"),

  // Endereço antigo com parâmetro (/utilities?tool=cep). Os demais redirecionamentos (301)
  // ficam nas regras do Render, em render.yaml.
  route("/utilities", "routes/legacy-redirect.tsx"),

  // Uma página por ferramenta: /consulta-cnpj, /pdf-para-word, ... (ver tools/registry.ts)
  ...(adsenseConfigured ? [route("/ads.txt", "routes/ads-txt.ts")] : []),

  route("/:slug", "routes/tool.tsx"),
] satisfies RouteConfig;
