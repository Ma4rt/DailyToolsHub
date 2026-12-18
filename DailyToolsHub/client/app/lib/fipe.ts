/**
 * Anos da Tabela FIPE. Funções puras, com testes em tests/fipe.test.ts.
 *
 * Cada modelo vem com a faixa de anos em texto ("2011 a 2013" ou "2022 a Zero Km"), e o preço vem
 * com uma linha por ano e combustível (model_year "2015" ou "Zero Km").
 */

/** Valor do campo de ano para o modelo novo (Zero Km). */
export const ZERO_KM = "0km";

export type YearRange = { from: number; to: number; zeroKm: boolean };

/** "2011 a 2013" → 2011 a 2013; "2022 a Zero Km" → 2022 até o ano atual, mais o Zero Km. */
export function parseYearRange(text: string, currentYear: number): YearRange | null {
  const m = text.trim().match(/^(\d{4})\s*a\s*(\d{4}|Zero\s*Km)$/i);
  if (!m) return null;
  const from = Number(m[1]);
  const zeroKm = !/^\d/.test(m[2]);
  return { from, to: zeroKm ? Math.max(from, currentYear) : Number(m[2]), zeroKm };
}

/** O modelo foi vendido nesse ano? ("" = qualquer ano.) Faixa ilegível conta como sim, para não sumir da lista. */
export function modelHasYear(yearsText: string, year: string, currentYear: number) {
  if (!year) return true;
  const range = parseYearRange(yearsText, currentYear);
  if (!range) return true;
  if (year === ZERO_KM) return range.zeroKm;
  const y = Number(year);
  return y >= range.from && y <= range.to;
}

/** Anos para o campo de escolha, do mais novo ao mais antigo, com "Zero Km" primeiro se houver. */
export function yearOptions(yearsTexts: string[], currentYear: number): string[] {
  let min = Infinity;
  let max = -Infinity;
  let zeroKm = false;
  for (const text of yearsTexts) {
    const r = parseYearRange(text, currentYear);
    if (!r) continue;
    min = Math.min(min, r.from);
    max = Math.max(max, r.to);
    zeroKm ||= r.zeroKm;
  }
  if (!Number.isFinite(min)) return [];
  const years: string[] = [];
  for (let y = max; y >= min; y--) years.push(String(y));
  return zeroKm ? [ZERO_KM, ...years] : years;
}

export function yearLabel(year: string) {
  return year === ZERO_KM ? "Zero Km (novo)" : year;
}

type PriceYear = { year_id: string; model_year: string };

/**
 * Linha do preço a destacar para o ano escolhido. Sem ano escolhido, ou se o modelo não tem esse
 * ano, fica a mais recente (a primeira da lista, como a FIPE devolve).
 */
export function pickPriceYear(years: PriceYear[], wanted: string): { yearId: string; exact: boolean } | null {
  if (years.length === 0) return null;
  if (wanted) {
    const target = wanted === ZERO_KM ? "zero km" : wanted;
    const hit = years.find((y) => y.model_year.trim().toLowerCase() === target);
    if (hit) return { yearId: hit.year_id, exact: true };
  }
  return { yearId: years[0].year_id, exact: !wanted };
}
