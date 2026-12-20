import { ChevronDown, ChevronRight } from "lucide-react";
import { useEffect } from "react";
import { data, Link } from "react-router";
import type { Route } from "./+types/tool";
import { CATEGORIES, getTool, TOOLS } from "../tools/registry";
import { SITE_URL } from "../lib/site";
import { TOOL_COMPONENTS } from "../tools/components";
import { GUIDES } from "../tools/guides";
import { AdSlot, Offers } from "../components/Monetization";
import { recordVisit, useFavorites } from "../lib/user-tools";
import { FavoriteButton, ToolIconTile } from "../components/ToolCard";

// Roda no build: cada ferramenta vira uma página HTML pronta (ver react-router.config.ts)
export function loader({ params }: Route.LoaderArgs) {
  const tool = getTool(params.slug);
  if (!tool || !TOOL_COMPONENTS[tool.slug]) {
    throw data(null, { status: 404 });
  }
  return { slug: tool.slug, url: `${SITE_URL}/${tool.slug}` };
}

export function meta({ data }: Route.MetaArgs) {
  const tool = getTool(data?.slug);
  if (!tool) return [{ title: "Página não encontrada | DailyToolsHub" }];
  return [
    { title: `${tool.seoTitle} | DailyToolsHub` },
    { name: "description", content: tool.description },
    { tagName: "link", rel: "canonical", href: data!.url },
    { property: "og:title", content: tool.seoTitle },
    { property: "og:description", content: tool.description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: data!.url },
  ];
}

export default function ToolPage({ loaderData }: Route.ComponentProps) {
  const tool = getTool(loaderData.slug)!;
  const Tool = TOOL_COMPONENTS[tool.slug];
  const category = CATEGORIES.find((c) => c.key === tool.category)!;
  const guide = GUIDES[tool.slug];
  const related = TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 4);
  // Guarda no navegador da pessoa, para a lista "Usadas recentemente" da página inicial
  useEffect(() => recordVisit(tool.slug), [tool.slug]);
  const { favorites, toggle } = useFavorites();

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: tool.faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <main className="container mx-auto max-w-3xl px-4 py-8">
      <nav aria-label="Navegação estrutural" className="mb-6 text-sm text-subtle">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link to="/" className="transition-colors hover:text-fg">Início</Link>
          </li>
          <li aria-hidden><ChevronRight className="size-3.5" /></li>
          <li>
            <Link to={`/#${category.key}`} className="transition-colors hover:text-fg">{category.label}</Link>
          </li>
          <li aria-hidden><ChevronRight className="size-3.5" /></li>
          <li aria-current="page" className="text-muted">{tool.name}</li>
        </ol>
      </nav>

      <header className="mb-8 flex flex-col items-center text-center">
        <ToolIconTile slug={tool.slug} className="mb-4 size-14 rounded-2xl" iconClass="size-7" />
        <div className="flex items-start justify-center gap-1">
          <h1 className="text-balance text-3xl font-bold tracking-tight text-fg sm:text-4xl">{tool.title}</h1>
          <FavoriteButton tool={tool} favorite={favorites.includes(tool.slug)} onToggle={toggle} className="mt-1 shrink-0 sm:mt-1.5" />
        </div>
        <p className="mt-3 max-w-2xl text-pretty text-lg leading-relaxed text-muted">{tool.description}</p>
      </header>

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm md:p-8">
        <Tool />
      </section>

      <Offers slug={tool.slug} />
      <AdSlot className="mt-8" />

      {tool.steps && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-semibold text-fg">Como usar</h2>
          <ol className="space-y-3">
            {tool.steps.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-text" aria-hidden>
                  {i + 1}
                </span>
                <span className="pt-0.5 text-muted">{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {guide && (
        <article className="mt-12 space-y-10" data-testid="tool-guide">
          {guide.map((section) => (
            <section key={section.h}>
              <h2 className="mb-3 text-xl font-semibold text-fg">{section.h}</h2>
              <div className="space-y-3 leading-relaxed text-muted">
                {section.p.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.list && (
                  <ul className="list-disc space-y-2 pl-5 marker:text-accent">
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </article>
      )}

      {tool.faq.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-semibold text-fg">Perguntas frequentes</h2>
          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {tool.faq.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium text-fg transition-colors hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-4 shrink-0 text-subtle transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="px-5 pb-4 leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-semibold text-fg">Ferramentas relacionadas</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {related.map((t) => (
              <Link
                key={t.slug}
                to={`/${t.slug}`}
                className="group flex items-center gap-3 rounded-xl border border-line bg-surface p-3 transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md hover:shadow-accent/5"
              >
                <ToolIconTile slug={t.slug} className="size-10 rounded-lg" iconClass="size-5" />
                <span className="font-medium text-fg">{t.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
