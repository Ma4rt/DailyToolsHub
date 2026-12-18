import { useEffect } from "react";
import { data, Link } from "react-router";
import type { Route } from "./+types/tool";
import { CATEGORIES, getTool, TOOLS } from "../tools/registry";
import { SITE_URL } from "../lib/site";
import { TOOL_COMPONENTS } from "../tools/components";
import { AdSlot, Offers } from "../components/Monetization";
import { recordVisit } from "../lib/user-tools";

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
  const related = TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 4);
  // Guarda no navegador da pessoa, para a lista "Usadas recentemente" da página inicial
  useEffect(() => recordVisit(tool.slug), [tool.slug]);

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
    <main className="container mx-auto px-4 py-8 max-w-3xl">
      <nav aria-label="Navegação estrutural" className="text-sm text-gray-500 mb-4">
        <Link to="/" className="hover:underline">Início</Link>
        {" › "}
        <Link to={`/#${category.key}`} className="hover:underline">{category.label}</Link>
        {" › "}
        <span className="text-gray-700">{tool.name}</span>
      </nav>

      <header className="text-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-3 flex items-center justify-center gap-3">
          <span aria-hidden className="text-4xl">{tool.icon}</span>
          {tool.title}
        </h1>
        <p className="text-lg text-gray-600">{tool.description}</p>
      </header>

      <section className="bg-white rounded-xl shadow-lg p-6 md:p-8">
        <Tool />
      </section>

      <Offers slug={tool.slug} />
      <AdSlot className="mt-8" />

      {tool.steps && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">Como usar</h2>
          <ol className="list-decimal list-inside space-y-1 text-gray-700">
            {tool.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      )}

      {tool.faq.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">Perguntas frequentes</h2>
          <div className="space-y-2">
            {tool.faq.map((f) => (
              <details key={f.q} className="bg-white rounded-lg border border-gray-200 p-4 group">
                <summary className="font-medium text-gray-800 cursor-pointer">{f.q}</summary>
                <p className="mt-2 text-gray-600">{f.a}</p>
              </details>
            ))}
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">Ferramentas relacionadas</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {related.map((t) => (
              <Link
                key={t.slug}
                to={`/${t.slug}`}
                className="flex items-center gap-3 bg-white rounded-lg border border-gray-200 p-3 hover:border-blue-400 hover:shadow transition"
              >
                <span aria-hidden className="text-2xl">{t.icon}</span>
                <span className="font-medium text-gray-800">{t.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
