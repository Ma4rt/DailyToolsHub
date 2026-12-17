import { adsTxt } from "../monetization/config";

/** /ads.txt do AdSense: a rota só é registrada (routes.ts) e gerada (react-router.config.ts) com VITE_ADSENSE_CLIENT. */
export function loader() {
  const body = adsTxt();
  if (!body) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
