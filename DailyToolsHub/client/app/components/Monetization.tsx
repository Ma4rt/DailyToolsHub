import { ExternalLink } from "lucide-react";
import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT, ADSENSE_SLOT, ADS_VISIBLE } from "../monetization/config";
import { offersFor } from "../monetization/offers";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** Bloco de anúncio responsivo do AdSense. Não renderiza nada enquanto o AdSense não estiver configurado. */
export function AdSlot({ className = "" }: { className?: string }) {
  const pushed = useRef(false);
  useEffect(() => {
    if (!ADS_VISIBLE || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Bloqueador de anúncios ou script ainda não carregado: a página segue normal
    }
  }, []);
  if (!ADS_VISIBLE) return null;
  return (
    <aside className={`text-center ${className}`} aria-label="Publicidade">
      <p className="mb-1 text-[11px] uppercase tracking-wide text-subtle">Publicidade</p>
      <ins
        className="adsbygoogle"
        style={{ display: "block", minHeight: 100 }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={ADSENSE_SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

/** Indicações de parceiros da ferramenta (links de afiliado), sempre identificadas como patrocinadas. */
export function Offers({ slug }: { slug: string }) {
  const offers = offersFor(slug);
  if (offers.length === 0) return null;
  return (
    <section className="mt-8 space-y-3" aria-label="Indicações de parceiros">
      {offers.map((offer) => (
        <div key={offer.id} className="rounded-2xl border border-warning-line bg-warning-soft p-5 sm:flex sm:items-center sm:gap-6">
          <div className="flex-1">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-warning">
              Patrocinado{offer.partner ? ` · ${offer.partner}` : ""}
            </p>
            <p className="font-semibold text-fg">{offer.title}</p>
            <p className="mt-1 text-sm text-muted">{offer.text}</p>
          </div>
          <a
            href={offer.url}
            target="_blank"
            rel="sponsored noopener"
            className="mt-4 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-fg px-5 py-3 font-medium text-canvas transition-opacity hover:opacity-85 sm:mt-0 sm:w-auto"
          >
            {offer.cta}
            <ExternalLink className="size-4" aria-hidden />
          </a>
        </div>
      ))}
      <p className="text-xs text-subtle">
        Podemos receber uma comissão se você contratar pelo link, sem custo extra para você. Isso ajuda a manter as
        ferramentas grátis.
      </p>
    </section>
  );
}
