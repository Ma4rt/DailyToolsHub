/**
 * Endereço oficial do site, usado no link canônico, no sitemap e no robots.txt.
 * As páginas são geradas no build (HTML estático), então o endereço vem da configuração
 * e não da requisição. Defina VITE_SITE_URL no Render se o domínio mudar.
 */
const env = (import.meta as { env?: Record<string, string | undefined> }).env;
const fromProcess = typeof process !== "undefined" ? process.env.VITE_SITE_URL : undefined;

export const SITE_URL = (env?.VITE_SITE_URL || fromProcess || "https://dailytoolshub.com.br").replace(/\/+$/, "");
