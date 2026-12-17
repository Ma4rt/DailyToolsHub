import { redirect } from "react-router";
import type { Route } from "./+types/legacy-redirect";
import { LEGACY_UTILITY_SLUGS } from "../tools/registry";

/** Mantém funcionando os links antigos (/converter, /utilities?tool=cep, ...) com redirecionamento 301. */
const LEGACY_PAGES: Record<string, string> = {
  "/converter": "/pdf-para-word",
  "/video-converter": "/extrair-audio-de-video",
  "/video-download": "/baixar-video",
};

export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  if (url.pathname === "/utilities") {
    const slug = LEGACY_UTILITY_SLUGS[url.searchParams.get("tool") ?? ""];
    return redirect(slug ? `/${slug}` : "/#consultas", 301);
  }
  return redirect(LEGACY_PAGES[url.pathname] ?? "/", 301);
}
