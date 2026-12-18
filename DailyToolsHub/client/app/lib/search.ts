/**
 * Busca de ferramentas, usada na página inicial e na busca rápida (Ctrl+K).
 * Funções puras, com testes em tests/search.test.ts.
 */

type Searchable = { name: string; title: string; description: string; keywords: string };

/** Palavras que não ajudam a achar a ferramenta e são ignoradas na busca. */
const STOP_WORDS = new Set(["de", "do", "da", "dos", "das", "em", "no", "na", "o", "a", "os", "as", "um", "uma", "para", "pra", "com", "e", "meu", "minha"]);

/** Remove acentos e deixa minúsculo, para a busca achar "conversao" em "Conversão". */
export function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/**
 * Termos da busca. Palavras longas são comparadas pelo começo, para "conversao" achar
 * "conversor" e "consultar" achar "consulta".
 */
export function searchTerms(query: string) {
  return normalize(query)
    .split(/\s+/)
    .filter((term) => term && !STOP_WORDS.has(term))
    .map((term) => (term.length > 6 ? term.slice(0, Math.max(6, term.length - 3)) : term));
}

/**
 * Ferramentas que combinam com a busca, na ordem do catálogo. Mostra as que têm todos os termos;
 * se nenhuma tiver (perguntas como "quanto vou receber de férias"), as que têm mais termos em comum.
 * Busca vazia devolve todas.
 */
export function searchTools<T extends Searchable>(query: string, tools: T[]): T[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return tools;
  // Compara com o começo de cada palavra: "ip" acha "IP", mas não o "ip" dentro de "FIPE"
  const scored = tools.map((tool) => {
    const words = normalize(`${tool.name} ${tool.title} ${tool.description} ${tool.keywords}`).split(/[^a-z0-9]+/);
    return { tool, score: terms.filter((term) => words.some((word) => word.startsWith(term))).length };
  });
  const best = Math.max(0, ...scored.map((s) => s.score));
  if (best === 0) return [];
  const matches = scored.filter((s) => s.score === best);
  // Quem tem a busca no próprio nome aparece primeiro (útil na busca rápida, que abre o 1º resultado)
  const inName = (tool: T) => terms.every((term) => normalize(tool.name).split(/[^a-z0-9]+/).some((w) => w.startsWith(term)));
  return [...matches.filter((s) => inName(s.tool)), ...matches.filter((s) => !inName(s.tool))].map((s) => s.tool);
}
