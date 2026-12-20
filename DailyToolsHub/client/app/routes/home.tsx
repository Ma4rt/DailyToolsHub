import { History, Search, SearchX, Sparkles, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ToolCard, ToolIconTile } from "../components/ToolCard";
import { searchTerms, searchTools } from "../lib/search";
import { SITE_URL } from "../lib/site";
import { useFavorites, useRecents } from "../lib/user-tools";
import { CATEGORY_ICONS } from "../tools/icons";
import { CATEGORIES, TOOLS, type ToolInfo } from "../tools/registry";

const HOME_TITLE = "DailyToolsHub - Ferramentas grátis para o dia a dia";
const HOME_DESCRIPTION =
  "Converta PDF, Word e imagens (até HEIC do iPhone), calcule salário e rescisão, consulte CNPJ, CEP e Tabela FIPE, gere QR Code Pix e mais. Grátis e sem cadastro.";

export function meta() {
  return [
    { title: HOME_TITLE },
    { name: "description", content: HOME_DESCRIPTION },
    { tagName: "link", rel: "canonical", href: `${SITE_URL}/` },
    { property: "og:title", content: HOME_TITLE },
    { property: "og:description", content: HOME_DESCRIPTION },
    { property: "og:type", content: "website" },
    { property: "og:url", content: `${SITE_URL}/` },
    { property: "og:image", content: `${SITE_URL}/icon-512.png` },
    // Nome e logo do site para o Google (em vez de mostrar só o endereço)
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            name: "DailyToolsHub",
            alternateName: "Daily Tools Hub",
            url: `${SITE_URL}/`,
            inLanguage: "pt-BR",
          },
          {
            "@type": "Organization",
            "@id": `${SITE_URL}/#organization`,
            name: "DailyToolsHub",
            url: `${SITE_URL}/`,
            logo: `${SITE_URL}/icon-512.png`,
          },
        ],
      },
    },
  ];
}

export default function Home() {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  // Campo não controlado: o que a pessoa digitar antes de a página ficar interativa não é apagado
  // pela hidratação, e é aplicado assim que o React assume a página.
  useEffect(() => {
    if (searchRef.current?.value) setQuery(searchRef.current.value);
  }, []);
  const searching = searchTerms(query).length > 0;
  const results = searchTools(query, TOOLS);
  const { favorites, toggle } = useFavorites();

  return (
    <main>
      <section className="relative isolate overflow-hidden border-b border-line/60">
        {/* Fundo: brilho na cor de destaque e uma grade bem leve, que some nas bordas */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-12rem] h-[32rem] w-[56rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--hero-glow),transparent)]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--line)_1px,transparent_1px),linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] bg-[size:44px_44px] opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
        </div>

        <div className="mx-auto max-w-3xl px-4 pb-12 pt-14 text-center sm:pb-16 sm:pt-20">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3.5 py-1 text-xs font-medium text-muted shadow-sm backdrop-blur">
            <Sparkles className="size-3.5 text-accent-text" aria-hidden />
            {TOOLS.length} ferramentas grátis · sem cadastro
          </p>
          <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight text-fg sm:text-5xl">
            Ferramentas grátis para o{" "}
            <span className="bg-linear-to-r from-accent-text to-sky-500 bg-clip-text text-transparent">dia a dia</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg text-muted">
            Converta PDF e imagens, calcule salário e rescisão, consulte CNPJ e CEP, gere QR Code Pix e muito mais.
          </p>

          <div className="relative mx-auto mt-8 max-w-xl">
            <label htmlFor="busca" className="sr-only">
              Buscar ferramenta
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-subtle" aria-hidden />
            <input
              id="busca"
              type="search"
              ref={searchRef}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="O que você precisa fazer?"
              className="h-14 w-full rounded-2xl border border-line bg-surface pl-12 pr-4 text-base text-fg shadow-lg shadow-black/[0.04] outline-none transition placeholder:text-subtle focus:border-accent focus:ring-4 focus:ring-accent/15"
              autoComplete="off"
            />
          </div>

          <nav
            aria-label="Categorias"
            className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-auto sm:max-w-2xl sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0"
          >
            {CATEGORIES.map((c) => {
              const Icon = CATEGORY_ICONS[c.key];
              return (
                <a
                  key={c.key}
                  href={`#${c.key}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface/80 px-3 py-1.5 text-sm text-muted backdrop-blur transition-colors hover:border-accent/40 hover:text-fg"
                >
                  <Icon className="size-4" aria-hidden strokeWidth={1.75} />
                  {c.label}
                </a>
              );
            })}
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        {!searching && <YourTools favorites={favorites} onToggleFavorite={toggle} />}

        {searching && (
          <p className="sr-only" aria-live="polite">
            {results.length === 1 ? "1 ferramenta encontrada" : `${results.length} ferramentas encontradas`}
          </p>
        )}
        {searching && results.length === 0 && (
          <div className="mt-12 flex flex-col items-center gap-3 text-center text-muted">
            <SearchX className="size-8 text-subtle" aria-hidden />
            <p>
              Nenhuma ferramenta encontrada para “{query.trim()}”. Tente outras palavras.
            </p>
          </div>
        )}

        {CATEGORIES.map((category) => {
          const tools = results.filter((t) => t.category === category.key);
          if (tools.length === 0) return null;
          const Icon = CATEGORY_ICONS[category.key];
          return (
            <section key={category.key} id={category.key} className="mt-12 scroll-mt-24" aria-labelledby={`cat-${category.key}`}>
              <div className="mb-4 flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-accent-text shadow-sm">
                  <Icon className="size-[18px]" aria-hidden strokeWidth={1.75} />
                </span>
                <h2 id={`cat-${category.key}`} className="text-lg font-semibold tracking-tight text-fg">
                  {category.label}
                </h2>
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-subtle">{tools.length}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {tools.map((tool) => (
                  <ToolCard key={tool.slug} tool={tool} favorite={favorites.includes(tool.slug)} onToggleFavorite={toggle} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}

const bySlug = new Map(TOOLS.map((t) => [t.slug, t]));

/** Favoritas e recentes da pessoa (só no navegador dela). Não aparece para quem ainda não usou nada. */
function YourTools({ favorites, onToggleFavorite }: { favorites: string[]; onToggleFavorite: (slug: string) => void }) {
  const recents = useRecents();
  const fav = favorites.map((s) => bySlug.get(s)).filter((t): t is ToolInfo => !!t);
  const rec = recents
    .filter((s) => !favorites.includes(s))
    .map((s) => bySlug.get(s))
    .filter((t): t is ToolInfo => !!t);
  if (fav.length === 0 && rec.length === 0) return null;

  return (
    <section className="mt-10 space-y-8" aria-label="Suas ferramentas" data-testid="your-tools">
      {fav.length > 0 && (
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted">
            <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden /> Suas favoritas
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {fav.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} favorite onToggleFavorite={onToggleFavorite} />
            ))}
          </div>
        </div>
      )}
      {rec.length > 0 && (
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted">
            <History className="size-4" aria-hidden /> Usadas recentemente
          </h2>
          <ul className="flex flex-wrap gap-2">
            {rec.map((tool) => (
              <li key={tool.slug}>
                <Link
                  to={`/${tool.slug}`}
                  className="group inline-flex items-center gap-2 rounded-xl border border-line bg-surface py-1.5 pl-1.5 pr-3 text-sm font-medium text-fg transition hover:border-accent/40 hover:shadow-sm"
                >
                  <ToolIconTile slug={tool.slug} className="size-7 rounded-lg" iconClass="size-4" />
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
          {fav.length === 0 && (
            <p className="mt-3 text-xs text-subtle">
              Dica: toque na <Star className="inline size-3 align-[-1px]" aria-label="estrela" /> de uma ferramenta para deixá-la
              sempre aqui no topo.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
