/**
 * Valor em reais por extenso, feito no navegador (antes: Django + API Invertexto).
 * Arquivo sem dependências de navegador, para poder ser testado com Node.
 */
import { normalizeNumberText } from "./format.ts";

const UNIDADES = [
  "zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove",
  "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove",
];
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CENTENAS = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];
/** Do maior para o menor; "mil" não tem plural nem leva "um" na frente. */
const ESCALAS: [string, string][] = [
  ["trilhão", "trilhões"],
  ["bilhão", "bilhões"],
  ["milhão", "milhões"],
  ["mil", "mil"],
  ["", ""],
];

/** Maior valor aceito: 999 trilhões e uns quebrados (cabe com folga na precisão do JavaScript). */
export const EXTENSO_MAX_REAIS = 999_999_999_999_999;

/** 1 a 999 por extenso. */
function ate999(n: number): string {
  if (n === 100) return "cem";
  const partes: string[] = [];
  const c = Math.floor(n / 100);
  const r = n % 100;
  if (c) partes.push(CENTENAS[c]);
  if (r > 0 && r < 20) partes.push(UNIDADES[r]);
  else if (r >= 20) partes.push(r % 10 ? `${DEZENAS[Math.floor(r / 10)]} e ${UNIDADES[r % 10]}` : DEZENAS[Math.floor(r / 10)]);
  return partes.join(" e ");
}

/** Número inteiro (0 a 999 trilhões) por extenso: "mil e cem", "um milhão e mil", "dois mil trezentos e um". */
export function inteiroPorExtenso(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > EXTENSO_MAX_REAIS) throw new RangeError("Fora do intervalo");
  if (n === 0) return "zero";
  const grupos: number[] = [];
  let resto = n;
  for (let i = 0; i < ESCALAS.length; i++) {
    grupos.unshift(resto % 1000);
    resto = Math.floor(resto / 1000);
  }
  const pecas: { texto: string; valor: number }[] = [];
  grupos.forEach((g, i) => {
    if (!g) return;
    const [singular, plural] = ESCALAS[i];
    let texto: string;
    if (i === 3) texto = g === 1 ? "mil" : `${ate999(g)} mil`;
    else if (i === 4) texto = ate999(g);
    else texto = `${ate999(g)} ${g === 1 ? singular : plural}`;
    pecas.push({ texto, valor: g });
  });
  // "e" antes do último grupo quando ele é menor que 100 ou centena redonda: "mil e cem", "mil e um", "um milhão e mil"
  return pecas
    .map((p, i) => {
      if (i === 0) return p.texto;
      const ultimo = i === pecas.length - 1;
      return (ultimo && (p.valor < 100 || p.valor % 100 === 0) ? " e " : " ") + p.texto;
    })
    .join("");
}

export type ValorReais = { reais: number; centavos: number };

export class ExtensoError extends Error {}

/** Lê "1.234,56", "1234.5" ou "R$ 10" sem passar por número quebrado (os centavos vêm do próprio texto). */
export function lerValorReais(texto: string): ValorReais {
  const t = normalizeNumberText(texto);
  if (t === null || t.startsWith("-")) throw new ExtensoError("Digite um valor, como 1.234,56.");
  const [inteiro, decimais = ""] = t.split(".");
  if (decimais.length > 2) throw new ExtensoError("Use no máximo duas casas depois da vírgula (os centavos).");
  const reais = Number(inteiro);
  if (reais > EXTENSO_MAX_REAIS) throw new ExtensoError("O valor máximo é 999 trilhões.");
  return { reais, centavos: Number(decimais.padEnd(2, "0")) };
}

/** "mil duzentos e trinta e quatro reais e cinquenta e seis centavos", "um milhão de reais", "cinquenta centavos". */
export function reaisPorExtenso({ reais, centavos }: ValorReais): string {
  const textoCentavos = centavos === 1 ? "um centavo" : `${centavos ? ate999(centavos) : ""} centavos`;
  if (reais === 0 && centavos > 0) return textoCentavos;
  // "um milhão de reais", mas "um milhão e um reais"
  const de = reais >= 1_000_000 && reais % 1_000_000 === 0 ? " de" : "";
  const textoReais = `${inteiroPorExtenso(reais)}${de} ${reais === 0 || reais === 1 ? "real" : "reais"}`;
  return centavos ? `${textoReais} e ${textoCentavos}` : textoReais;
}

/** Formata como em contrato: R$ 1.234,56. */
export function formatarReais({ reais, centavos }: ValorReais): string {
  return `R$ ${reais.toLocaleString("pt-BR")},${String(centavos).padStart(2, "0")}`;
}
