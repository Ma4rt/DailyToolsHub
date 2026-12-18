import type { Route } from "./+types/robots";
import { SITE_URL } from "../lib/site";

export function loader(_: Route.LoaderArgs) {
  const origin = SITE_URL;
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
