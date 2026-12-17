import type { Route } from "./+types/sitemap";
import { TOOLS } from "../tools/registry";

/** /sitemap.xml gerado a partir do catálogo: toda ferramenta nova entra automaticamente. */
export function loader({ request }: Route.LoaderArgs) {
  const origin = new URL(request.url).origin;
  const paths = ["/", ...TOOLS.map((t) => `/${t.slug}`), "/sobre", "/contato", "/privacidade", "/termos"];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${origin}${p}</loc></url>`).join("\n")}
</urlset>
`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
