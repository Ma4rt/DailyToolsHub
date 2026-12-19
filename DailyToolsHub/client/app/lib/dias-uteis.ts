/**
 * Dias úteis com os feriados nacionais (calculados, sem depender de API).
 * Arquivo sem dependências, para poder ser testado com Node.
 */

const DIA_MS = 24 * 60 * 60 * 1000;

export type Feriado = { data: number; nome: string; facultativo: boolean; /** Ex.: "até as 14h" */ obs?: string };
export type OpcoesDiasUteis = {
  /** Considera sábado como dia útil (comércio, por exemplo) */
  sabadoUtil?: boolean;
  /** Também tira os pontos facultativos nacionais: Carnaval e Corpus Christi */
  facultativos?: boolean;
};

export function parseData(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? t : NaN;
}

export function formatarData(t: number, comDiaSemana = false) {
  const d = new Date(t);
  const data = `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
  return comDiaSemana ? `${DIAS_SEMANA[d.getUTCDay()]}, ${data}` : data;
}

export const DIAS_SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher). */
export function pascoa(ano: number) {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(ano, mes - 1, dia);
}

export function feriadosNacionais(ano: number): Feriado[] {
  const p = pascoa(ano);
  const fixo = (mes: number, dia: number, nome: string): Feriado => ({ data: Date.UTC(ano, mes - 1, dia), nome, facultativo: false });
  const lista: Feriado[] = [
    fixo(1, 1, "Confraternização Universal"),
    { data: p - 48 * DIA_MS, nome: "Carnaval (segunda-feira)", facultativo: true },
    { data: p - 47 * DIA_MS, nome: "Carnaval (terça-feira)", facultativo: true },
    { data: p - 2 * DIA_MS, nome: "Sexta-feira Santa", facultativo: false },
    fixo(4, 21, "Tiradentes"),
    fixo(5, 1, "Dia do Trabalho"),
    { data: p + 60 * DIA_MS, nome: "Corpus Christi", facultativo: true },
    fixo(9, 7, "Independência do Brasil"),
    fixo(11, 2, "Finados"),
    fixo(11, 15, "Proclamação da República"),
    fixo(12, 25, "Natal"),
  ];
  // Feriado nacional desde 1980 (Lei 6.802/1980)
  if (ano >= 1980) lista.push(fixo(10, 12, "Nossa Senhora Aparecida"));
  // Feriado nacional desde 2024 (Lei 14.759/2023)
  if (ano >= 2024) lista.push(fixo(11, 20, "Dia Nacional de Zumbi e da Consciência Negra"));
  return lista.sort((a, b) => a.data - b.data);
}

/**
 * Calendário completo para a página de feriados: os nacionais e os pontos facultativos de costume do
 * governo federal (a portaria de cada ano pode mudar datas e horários). A contagem de dias úteis usa só
 * feriadosNacionais.
 */
export function calendarioFeriados(ano: number): Feriado[] {
  const p = pascoa(ano);
  const facultativo = (data: number, nome: string, obs: string): Feriado => ({ data, nome, facultativo: true, obs });
  return [
    ...feriadosNacionais(ano),
    facultativo(p - 46 * DIA_MS, "Quarta-feira de Cinzas", "até as 14h"),
    facultativo(Date.UTC(ano, 9, 28), "Dia do Servidor Público", "só para servidores públicos"),
    facultativo(Date.UTC(ano, 11, 24), "Véspera de Natal", "a partir das 14h"),
    facultativo(Date.UTC(ano, 11, 31), "Véspera de Ano-Novo", "a partir das 14h"),
  ].sort((a, b) => a.data - b.data);
}

/** "2026-12-25" a partir da data em UTC dos feriados. */
export function isoData(t: number): string {
  return new Date(t).toISOString().slice(0, 10);
}

function criarVerificador(opcoes: OpcoesDiasUteis) {
  const cache = new Map<number, Map<number, Feriado>>();
  const feriadoEm = (t: number) => {
    const ano = new Date(t).getUTCFullYear();
    if (!cache.has(ano)) {
      cache.set(ano, new Map(feriadosNacionais(ano).filter((f) => opcoes.facultativos || !f.facultativo).map((f) => [f.data, f])));
    }
    return cache.get(ano)!.get(t);
  };
  const fimDeSemana = (t: number) => {
    const dia = new Date(t).getUTCDay();
    return dia === 0 || (dia === 6 && !opcoes.sabadoUtil);
  };
  return { feriadoEm, fimDeSemana };
}

export const LIMITE_DIAS = 366 * 50;

/** Conta os dias úteis entre duas datas, incluindo as duas. */
export function contarDiasUteis(inicioIso: string, fimIso: string, opcoes: OpcoesDiasUteis = {}) {
  let inicio = parseData(inicioIso);
  let fim = parseData(fimIso);
  if (Number.isNaN(inicio) || Number.isNaN(fim)) throw new Error("Informe as duas datas.");
  const invertido = fim < inicio;
  if (invertido) [inicio, fim] = [fim, inicio];
  const corridos = Math.round((fim - inicio) / DIA_MS) + 1;
  if (corridos > LIMITE_DIAS) throw new Error("Escolha um período de até 50 anos.");
  const { feriadoEm, fimDeSemana } = criarVerificador(opcoes);
  let uteis = 0;
  let fimsDeSemana = 0;
  const feriados: Feriado[] = [];
  for (let t = inicio; t <= fim; t += DIA_MS) {
    if (fimDeSemana(t)) fimsDeSemana++;
    else {
      const feriado = feriadoEm(t);
      if (feriado) feriados.push(feriado);
      else uteis++;
    }
  }
  return { uteis, corridos, fimsDeSemana, feriados, invertido };
}

/** Data em que cai o N-ésimo dia útil depois da data inicial (a data inicial não conta). */
export function somarDiasUteis(inicioIso: string, dias: number, opcoes: OpcoesDiasUteis = {}) {
  const inicio = parseData(inicioIso);
  if (Number.isNaN(inicio)) throw new Error("Informe a data inicial.");
  if (!Number.isInteger(dias) || dias < 1 || dias > 5000) throw new Error("Informe um número de dias úteis entre 1 e 5000.");
  const { feriadoEm, fimDeSemana } = criarVerificador(opcoes);
  const feriados: Feriado[] = [];
  let t = inicio;
  let contados = 0;
  while (contados < dias) {
    t += DIA_MS;
    if (fimDeSemana(t)) continue;
    const feriado = feriadoEm(t);
    if (feriado) feriados.push(feriado);
    else contados++;
  }
  return { data: t, corridos: Math.round((t - inicio) / DIA_MS), feriados };
}
