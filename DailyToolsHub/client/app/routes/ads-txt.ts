import { adsTxt } from "../monetization/config";

/** /ads.txt do AdSense: só existe quando VITE_ADSENSE_CLIENT está configurado. */
export function loader() {
  const body = adsTxt();
  if (!body) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
