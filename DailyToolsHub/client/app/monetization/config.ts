/**
 * Monetização: tudo fica desligado até ser configurado.
 *
 * AdSense: defina no Render (serviço dailytoolshub-site) e faça um novo deploy:
 *   VITE_ADSENSE_CLIENT = ca-pub-1234567890123456   (ID do editor, aparece no painel do AdSense)
 *   VITE_ADSENSE_SLOT   = 1234567890                (ID do bloco de anúncio "Display", criado no painel)
 * Com o VITE_ADSENSE_CLIENT definido, o site passa a ter o código de verificação do AdSense e o /ads.txt.
 * Os anúncios só aparecem quando o VITE_ADSENSE_SLOT também estiver definido.
 */

const env = import.meta.env as Record<string, string | undefined>;

export const ADSENSE_CLIENT = (env.VITE_ADSENSE_CLIENT ?? "").trim();
export const ADSENSE_SLOT = (env.VITE_ADSENSE_SLOT ?? "").trim();

/** O ID do editor tem o formato ca-pub- seguido de 16 dígitos. */
export const ADSENSE_ENABLED = /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT);
export const ADS_VISIBLE = ADSENSE_ENABLED && /^\d{5,20}$/.test(ADSENSE_SLOT);

/** Linha do ads.txt exigida pelo AdSense (o ID vai sem o "ca-"). */
export function adsTxt() {
  return ADSENSE_ENABLED ? `google.com, ${ADSENSE_CLIENT.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n` : null;
}
