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
      <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">Publicidade</p>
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
        <div key={offer.id} className="rounded-xl border border-amber-200 bg-amber-50 p-5 sm:flex sm:items-center sm:gap-6">
          <div className="flex-1">
            <p className="text-[11px] uppercase tracking-wide text-amber-700 mb-1">
              Patrocinado{offer.partner ? ` · ${offer.partner}` : ""}
            </p>
            <p className="font-semibold text-gray-900">{offer.title}</p>
            <p className="text-sm text-gray-700 mt-1">{offer.text}</p>
          </div>
          <a
            href={offer.url}
            target="_blank"
            rel="sponsored noopener"
            className="mt-4 sm:mt-0 inline-block w-full sm:w-auto text-center bg-amber-500 hover:bg-amber-600 text-white font-medium py-3 px-5 rounded-lg transition-colors"
          >
            {offer.cta} ↗
          </a>
        </div>
      ))}
      <p className="text-xs text-gray-500">
        Podemos receber uma comissão se você contratar pelo link, sem custo extra para você. Isso ajuda a manter as
        ferramentas grátis.
      </p>
    </section>
  );
}
