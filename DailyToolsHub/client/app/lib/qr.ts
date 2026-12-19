import { encode } from "uqr";

/** QR Code feito no navegador (antes era o Django). Mesmo padrão de antes: correção M, borda de 4 módulos. */

export const QR_MAX_CHARS = 2000;
/** Lado do PNG baixado: ~1200 px, nítido para imprimir grande. */
const PNG_TARGET = 1200;
const BORDER = 4;

export type QrMatrix = { size: number; data: boolean[][] };

export class QrError extends Error {}

/** Matriz do QR Code (com a borda branca incluída). Textos com acento vão em UTF-8. */
export function qrMatrix(text: string): QrMatrix {
  if (!text) throw new QrError("Digite um texto ou link para gerar o QR Code.");
  if (text.length > QR_MAX_CHARS) {
    throw new QrError(`Texto muito longo para um QR Code (máx. ${QR_MAX_CHARS.toLocaleString("pt-BR")} caracteres).`);
  }
  try {
    const { size, data } = encode(text, { ecc: "M", border: BORDER });
    return { size, data };
  } catch {
    // Só acontece perto do limite, com muitos acentos/emoji (cada um ocupa 2 a 4 bytes)
    throw new QrError("Texto muito longo para um QR Code. Encurte o texto ou use um link.");
  }
}

/** SVG vetorial com fundo branco: um retângulo por sequência de módulos pretos em cada linha. */
export function qrSvg({ size, data }: QrMatrix): string {
  let path = "";
  for (let y = 0; y < size; y++) {
    let x = 0;
    while (x < size) {
      if (!data[y][x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < size && data[y][x]) x++;
      path += `M${start} ${y}h${x - start}v1h${start - x}z`;
    }
  }
  const px = size * 8;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${px}" height="${px}" shape-rendering="crispEdges">` +
    `<rect width="${size}" height="${size}" fill="#ffffff"/><path d="${path}" fill="#000000"/></svg>`
  );
}

/** PNG (data URL) com módulos de tamanho inteiro, para não borrar. Só no navegador. */
export function qrPng({ size, data }: QrMatrix): string {
  const module = Math.max(10, Math.floor(PNG_TARGET / size));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * module;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (data[y][x]) ctx.fillRect(x * module, y * module, module, module);
  }
  return canvas.toDataURL("image/png");
}

/** PNG + SVG do mesmo código, como o componente QrCodeActions espera. */
export function makeQrCode(text: string): { png: string; svg: string } {
  const matrix = qrMatrix(text);
  return { png: qrPng(matrix), svg: qrSvg(matrix) };
}
