import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { SITE_URL } from "../lib/site";
import { CATEGORIES, TOOLS } from "../tools/registry";

export function meta() {
  return [
    { title: "DailyToolsHub - Ferramentas grátis para o dia a dia" },
    {
      name: "description",
      content:
        "Converta PDF, Word e imagens (até HEIC do iPhone), calcule salário e rescisão, consulte CNPJ, CEP e Tabela FIPE, gere QR Code Pix e mais. Grátis e sem cadastro.",
    },
    // Nome e logo do site para o Google (em vez de mostrar só o endereço)
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            name: "DailyToolsHub",
            alternateName: ["Daily Tools Hub", "dailytoolshub.com.br"],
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

/** Palavras que não ajudam a achar a ferramenta e são ignoradas na busca. */
const STOP_WORDS = new Set(["de", "do", "da", "dos", "das", "em", "no", "na", "o", "a", "os", "as", "um", "uma", "para", "pra", "com", "e", "meu", "minha"]);

/** Remove acentos e deixa minúsculo, para a busca achar "conversao" em "Conversão". */
function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function Home() {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  // Campo não controlado: o que a pessoa digitar antes de a página ficar interativa não é apagado
  // pela hidratação, e é aplicado assim que o React assume a página.
  useEffect(() => {
    if (searchRef.current?.value) setQuery(searchRef.current.value);
  }, []);
  // Palavras longas são comparadas pelo começo, para "conversao" achar "conversor" e "consultar" achar "consulta"
  const terms = normalize(query)
    .split(/\s+/)
    .filter((term) => term && !STOP_WORDS.has(term))
    .map((term) => (term.length > 6 ? term.slice(0, Math.max(6, term.length - 3)) : term));
  // Quantos termos da busca aparecem na ferramenta. Compara com o começo de cada palavra:
  // "ip" acha "IP", mas não o "ip" dentro de "FIPE"
  const score = (t: (typeof TOOLS)[number]) => {
    const words = normalize(`${t.name} ${t.title} ${t.description} ${t.keywords}`).split(/[^a-z0-9]+/);
    return terms.filter((term) => words.some((word) => word.startsWith(term))).length;
  };
  const scored = TOOLS.map((tool) => ({ tool, score: score(tool) }));
  // Mostra as que têm todos os termos; se nenhuma tiver (perguntas como "quanto vou receber de férias"),
  // mostra as que têm mais termos em comum
  const best = Math.max(0, ...scored.map((s) => s.score));
  const filtered = terms.length === 0 ? TOOLS : best === 0 ? [] : scored.filter((s) => s.score === best).map((s) => s.tool);

  return (
    <main className="container mx-auto px-4 py-10 max-w-6xl">
      <header className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-3">Ferramentas grátis para o dia a dia</h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Converta documentos, extraia áudio, consulte CNPJ e CEP, gere QR Codes e muito mais. Sem cadastro.
        </p>
      </header>

      <div className="max-w-xl mx-auto mb-10">
        <label htmlFor="busca" className="sr-only">Buscar ferramenta</label>
        <input
          id="busca"
          type="search"
          ref={searchRef}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="O que você precisa fazer? Ex.: juntar fotos em PDF, consultar CEP..."
          className="w-full px-5 py-4 text-lg border border-gray-300 rounded-full shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
          autoComplete="off"
        />
      </div>

      {filtered.length === 0 && (
        <p className="text-center text-gray-500">
          Nenhuma ferramenta encontrada para "{query}". Tente outras palavras.
        </p>
      )}

      {CATEGORIES.map((category) => {
        const tools = filtered.filter((t) => t.category === category.key);
        if (tools.length === 0) return null;
        return (
          <section key={category.key} id={category.key} className="mb-10 scroll-mt-20">
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span aria-hidden>{category.icon}</span> {category.label}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tools.map((tool) => (
                <Link
                  key={tool.slug}
                  to={`/${tool.slug}`}
                  className="flex gap-4 bg-white rounded-xl border border-gray-200 p-5 hover:border-blue-400 hover:shadow-md transition"
                >
                  <span aria-hidden className="text-3xl">{tool.icon}</span>
                  <span>
                    <span className="block font-semibold text-gray-800">{tool.name}</span>
                    <span className="block text-sm text-gray-600 mt-1">{tool.description}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
