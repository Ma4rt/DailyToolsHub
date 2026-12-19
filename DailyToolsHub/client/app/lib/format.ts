/**
 * Formatação de documentos, datas, telefones e valores para os resultados das consultas,
 * e validação de CPF/CNPJ (mesma regra do backend). Funções puras: tests/format.test.ts.
 */

export const onlyDigits = (text: string) => text.replace(/\D/g, "");

/**
 * CNPJ só com letras maiúsculas e números. Desde julho de 2026 a Receita emite CNPJ alfanumérico
 * (12 primeiras posições com letras ou números, os 2 dígitos verificadores continuam números).
 */
export function cleanCnpj(text: string, alnum = true) {
  return (alnum ? text.toUpperCase().replace(/[^0-9A-Z]/g, "") : onlyDigits(text)).slice(0, 14);
}

/** Máscara enquanto digita: 00.000.000/0000-00 (com alnum, aceita também 12.ABC.345/01DE-35). */
export function maskCnpj(text: string, alnum = false) {
  return cleanCnpj(text, alnum)
    .replace(/^(\w{2})(\w)/, "$1.$2")
    .replace(/^(\w{2})\.(\w{3})(\w)/, "$1.$2.$3")
    .replace(/\.(\w{3})(\w)/, ".$1/$2")
    .replace(/(\w{4})(\w)/, "$1-$2");
}

/** Máscara enquanto digita: 000.000.000-00 */
export function maskCpf(text: string) {
  const d = onlyDigits(text).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

/** Máscara enquanto digita: 00000-000 */
export function maskCep(text: string) {
  return onlyDigits(text).slice(0, 8).replace(/^(\d{5})(\d)/, "$1-$2");
}

export function cpfIsValid(text: string) {
  const cpf = onlyDigits(text);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  for (const size of [9, 10]) {
    let total = 0;
    for (let i = 0; i < size; i++) total += Number(cpf[i]) * (size + 1 - i);
    if (((total * 10) % 11) % 10 !== Number(cpf[size])) return false;
  }
  return true;
}

/** Vale para o CNPJ numérico e o alfanumérico: cada caractere vale o código ASCII menos 48. */
export function cnpjIsValid(text: string) {
  const cnpj = cleanCnpj(text);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || /^(\w)\1+$/.test(cnpj)) return false;
  for (const size of [12, 13]) {
    const weights = [...range(size - 7, 1), ...range(9, 1)];
    const total = weights.reduce((sum, w, i) => sum + (cnpj.charCodeAt(i) - 48) * w, 0);
    const rest = total % 11;
    if ((rest < 2 ? 0 : 11 - rest) !== Number(cnpj[size])) return false;
  }
  return true;
}

/** De "from" descendo até "stop" (sem incluir), como range(from, stop, -1) do Python. */
function range(from: number, stop: number) {
  const out: number[] = [];
  for (let n = from; n > stop; n--) out.push(n);
  return out;
}

/** "1966-08-01" → "01/08/1966". Texto que não é data volta igual. */
export function formatDate(iso: string | null | undefined) {
  if (!iso) return "";
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/** Anos completos entre a data (ISO) e hoje. */
export function yearsSince(iso: string, today = new Date()) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  let years = today.getFullYear() - Number(m[1]);
  const month = today.getMonth() + 1;
  if (month < Number(m[2]) || (month === Number(m[2]) && today.getDate() < Number(m[3]))) years--;
  return years >= 0 ? years : null;
}

/** "61 34939002" → "(61) 3493-9002"; celular com 9 dígitos → "(11) 98765-4321". */
export function formatPhone(text: string | null | undefined) {
  if (!text) return "";
  const d = onlyDigits(text);
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  return text.trim();
}

/** "6422100" → "64.22-1-00" (código CNAE) */
export function formatCnae(code: string | number | null | undefined) {
  const d = onlyDigits(String(code ?? ""));
  return d.length === 7 ? `${d.slice(0, 2)}.${d.slice(2, 4)}-${d.slice(4, 5)}-${d.slice(5)}` : String(code ?? "");
}

export function formatMoney(value: number, currency = "BRL") {
  try {
    return value.toLocaleString("pt-BR", { style: "currency", currency });
  } catch {
    return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} ${currency}`;
  }
}

/**
 * Número digitado do jeito brasileiro ou não: "1.234,56", "1234,56", "1234.56", "1.000.000".
 * Vazio ou inválido → NaN.
 */
/** "R$ 1.234,56" → "1234.56" (texto, sem perder casas decimais); null se não for um número. */
export function normalizeNumberText(text: string): string | null {
  let t = text.trim().replace(/\s|R\$/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if ((t.match(/\./g) || []).length > 1 || /^\d{1,3}\.\d{3}$/.test(t)) t = t.replace(/\./g, "");
  return /^-?\d+(\.\d+)?$/.test(t) ? t : null;
}

export function parseNumber(text: string): number {
  const t = normalizeNumberText(text);
  return t === null ? NaN : Number(t);
}

/** "SAUN QUADRA 5", "S/N"... junta as partes do endereço do CNPJ numa linha legível. */
export function joinParts(parts: (string | null | undefined | false)[], sep = ", ") {
  return parts.map((p) => (p || "").replace(/\s+/g, " ").trim()).filter(Boolean).join(sep);
}

const WEEKDAYS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export type HolidayDay = {
  day: number;
  month: string;
  weekday: string;
  /** Segunda ou sexta: emenda com o fim de semana. Terça ou quinta: dá para "enforcar" um dia. */
  longWeekend: "feriadao" | "ponte" | null;
  /** Dias a partir de hoje (negativo = já passou). */
  daysFromToday: number;
};

export function holidayDay(iso: string, today = new Date()): HolidayDay {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const wd = date.getDay();
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return {
    day: d,
    month: MONTHS_SHORT[m - 1],
    weekday: WEEKDAYS[wd],
    longWeekend: wd === 1 || wd === 5 ? "feriadao" : wd === 2 || wd === 4 ? "ponte" : null,
    daysFromToday: Math.round((date.getTime() - base.getTime()) / 86_400_000),
  };
}

const UF_NAMES: Record<string, string> = {
  AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal",
  ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul",
  MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí",
  RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima",
  SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins",
};

/** "SP" → "São Paulo"; sigla desconhecida volta igual. */
export function stateName(uf: string | null | undefined) {
  return uf ? UF_NAMES[uf.toUpperCase()] ?? uf : "";
}

/** Cotação legível: 5,6652 ou 0,03571 (4 algarismos significativos abaixo de 1). */
export function formatRate(rate: number) {
  return rate >= 1
    ? rate.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })
    : rate.toLocaleString("pt-BR", { maximumSignificantDigits: 4 });
}
