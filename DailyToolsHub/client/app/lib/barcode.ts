/**
 * Código de barras feito no navegador (antes: Django + API Invertexto).
 * A validação é própria, com mensagens claras; o desenho usa o JsBarcode, carregado só quando a pessoa gera.
 */

export type BarcodeFormat = "code128" | "code39" | "ean13" | "ean8" | "upca" | "upce" | "itf14" | "itf";

type FormatInfo = { code: BarcodeFormat; name: string; hint: string; lib: string; numeric: boolean };

export const BARCODE_FORMATS: FormatInfo[] = [
  { code: "code128", name: "Code 128", hint: "Letras sem acento, números e símbolos.", lib: "CODE128", numeric: false },
  { code: "code39", name: "Code 39", hint: "Letras maiúsculas, números e - . $ / + % espaço.", lib: "CODE39", numeric: false },
  { code: "ean13", name: "EAN-13", hint: "12 ou 13 dígitos (padrão de produtos no varejo). Com 12, o verificador é calculado.", lib: "EAN13", numeric: true },
  { code: "ean8", name: "EAN-8", hint: "7 ou 8 dígitos. Com 7, o verificador é calculado.", lib: "EAN8", numeric: true },
  { code: "upca", name: "UPC-A", hint: "11 ou 12 dígitos. Com 11, o verificador é calculado.", lib: "UPC", numeric: true },
  { code: "upce", name: "UPC-E", hint: "6 dígitos, ou 8 começando com 0 ou 1.", lib: "UPCE", numeric: true },
  { code: "itf14", name: "ITF-14", hint: "13 ou 14 dígitos (caixas de embarque). Com 13, o verificador é calculado.", lib: "ITF14", numeric: true },
  { code: "itf", name: "ITF (2 de 5 intercalado)", hint: "Só números, em quantidade par (ex.: os 44 dígitos do código de barras de um boleto).", lib: "ITF", numeric: true },
];

export class BarcodeError extends Error {}

/** Dígito verificador GS1 (EAN, UPC, ITF-14): pesos 3 e 1 a partir da direita. */
export function gs1CheckDigit(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const weight = (digits.length - i) % 2 === 1 ? 3 : 1;
    sum += Number(digits[i]) * weight;
  }
  return (10 - (sum % 10)) % 10;
}

/** Expande um UPC-E (sistema numérico + 6 dígitos) para os 11 primeiros dígitos do UPC-A. */
export function upceToUpca(system: string, six: string): string {
  const [d1, d2, d3, d4, d5, d6] = six;
  switch (d6) {
    case "0":
    case "1":
    case "2":
      return `${system}${d1}${d2}${d6}0000${d3}${d4}${d5}`;
    case "3":
      return `${system}${d1}${d2}${d3}00000${d4}${d5}`;
    case "4":
      return `${system}${d1}${d2}${d3}${d4}00000${d5}`;
    default:
      return `${system}${d1}${d2}${d3}${d4}${d5}0000${d6}`;
  }
}

const GS1_LENGTHS: Partial<Record<BarcodeFormat, number>> = { ean13: 13, ean8: 8, upca: 12, itf14: 14 };

export type CheckedBarcode = { value: string; info: FormatInfo; computedCheckDigit?: number };

/** Limpa e valida o texto. Devolve o valor final (com o dígito verificador, se ele foi calculado). */
export function checkBarcode(format: BarcodeFormat, raw: string): CheckedBarcode {
  const info = BARCODE_FORMATS.find((f) => f.code === format);
  if (!info) throw new BarcodeError("Formato de código de barras desconhecido.");
  let value = raw.trim();
  if (!value) throw new BarcodeError("Digite o texto ou número do código de barras.");

  if (info.numeric) {
    value = value.replace(/[\s.-]/g, ""); // aceita "7891234 567895" ou a linha do boleto com pontos
    if (!/^\d+$/.test(value)) throw new BarcodeError(`${info.name} aceita só números.`);
  }

  const full = GS1_LENGTHS[format];
  if (full) {
    if (value.length === full - 1) {
      const check = gs1CheckDigit(value);
      return { value: value + check, info, computedCheckDigit: check };
    }
    if (value.length !== full) {
      throw new BarcodeError(`${info.name} tem ${full - 1} ou ${full} dígitos (você digitou ${value.length}).`);
    }
    const expected = gs1CheckDigit(value.slice(0, -1));
    if (Number(value.at(-1)) !== expected) {
      throw new BarcodeError(
        `O último dígito (verificador) não confere: para ${value.slice(0, -1)} ele deveria ser ${expected}. ` +
          `Confira o número ou digite só os ${full - 1} primeiros dígitos para ele ser calculado.`,
      );
    }
    return { value, info };
  }

  switch (format) {
    case "upce": {
      if (value.length === 6) return { value, info };
      if (value.length !== 8) throw new BarcodeError(`UPC-E tem 6 dígitos, ou 8 com o sistema e o verificador (você digitou ${value.length}).`);
      if (value[0] !== "0" && value[0] !== "1") throw new BarcodeError("Com 8 dígitos, o UPC-E começa com 0 ou 1.");
      const expected = gs1CheckDigit(upceToUpca(value[0], value.slice(1, 7)));
      if (Number(value[7]) !== expected) {
        throw new BarcodeError(`O último dígito (verificador) não confere: deveria ser ${expected}. Ou digite só os 6 dígitos do meio.`);
      }
      return { value, info };
    }
    case "itf":
      if (value.length % 2 === 1) {
        throw new BarcodeError(`O ITF precisa de uma quantidade par de dígitos (você digitou ${value.length}). Se for o caso, coloque um 0 no começo.`);
      }
      if (value.length > 80) throw new BarcodeError("Número longo demais para um código de barras (máx. 80 dígitos).");
      return { value, info };
    case "code39":
      value = value.toUpperCase();
      if (!/^[0-9A-Z\-. $/+%]+$/.test(value)) {
        throw new BarcodeError("Code 39 aceita só letras sem acento, números, espaço e os símbolos - . $ / + %. Para outros caracteres, use o Code 128.");
      }
      if (value.length > 43) throw new BarcodeError("Texto longo demais para Code 39 (máx. 43 caracteres). Use o Code 128.");
      return { value, info };
    default: // code128
      if (!/^[\x20-\x7E]+$/.test(value)) {
        throw new BarcodeError("Code 128 não aceita acentos, ç nem emoji. Troque por letras sem acento (ex.: ação → acao).");
      }
      if (value.length > 80) throw new BarcodeError("Texto longo demais para um código de barras (máx. 80 caracteres).");
      return { value, info };
  }
}

type Rendered = { svg: string; png: string };

/** Desenha o código já validado: SVG (vetor) e PNG em alta resolução. Só no navegador. */
export async function renderBarcode({ value, info }: CheckedBarcode): Promise<Rendered> {
  const { default: JsBarcode } = await import("jsbarcode");
  const base = { format: info.lib, background: "#ffffff", lineColor: "#000000", font: "Arial, Helvetica, sans-serif" };
  let ok = true;
  const valid = (v: boolean) => {
    ok = ok && v;
  };

  const svgEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  JsBarcode(svgEl, value, { ...base, width: 2, height: 90, margin: 12, fontSize: 18, textMargin: 4, valid });
  // PNG 3x maior que o SVG: nítido para imprimir em etiqueta
  const canvas = document.createElement("canvas");
  JsBarcode(canvas, value, { ...base, width: 6, height: 270, margin: 36, fontSize: 54, textMargin: 12, valid });
  if (!ok) throw new BarcodeError(`Não foi possível gerar ${info.name} com esse texto.`);

  svgEl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return { svg: new XMLSerializer().serializeToString(svgEl), png: canvas.toDataURL("image/png") };
}
