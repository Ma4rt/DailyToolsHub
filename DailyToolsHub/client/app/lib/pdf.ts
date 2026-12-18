/**
 * Funções de PDF que rodam no navegador (pdf-lib): os arquivos não saem do computador do usuário.
 * O pdf-lib é carregado sob demanda para não pesar nas outras páginas.
 */

export async function loadPdfLib() {
  return import("pdf-lib");
}

/** Abre um PDF e devolve o documento, com mensagens de erro em português. */
export async function openPdf(file: File) {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const unreadable = new Error(`Não foi possível ler "${file.name}". O arquivo pode estar corrompido ou não ser um PDF.`);
  try {
    const doc = await PDFDocument.load(bytes);
    // O pdf-lib é tolerante: um arquivo corrompido pode "abrir" sem páginas ou quebrar só ao contá-las
    if (doc.getPageCount() === 0) throw unreadable;
    return doc;
  } catch (err: any) {
    const message = String(err?.message ?? err);
    if (/encrypt/i.test(message)) {
      throw new Error(`"${file.name}" está protegido por senha. Remova a senha antes de usar.`);
    }
    throw unreadable;
  }
}

/**
 * Interpreta uma lista de páginas como "1-3, 5, 8-" (8 até o fim) e devolve índices base 0,
 * na ordem digitada e sem repetição.
 */
export function parsePageRanges(input: string, totalPages: number): number[] {
  const text = input.replace(/\s+/g, "");
  if (!text) throw new Error("Informe as páginas. Exemplo: 1-3, 5, 8-");
  const result: number[] = [];
  const seen = new Set<number>();
  for (const part of text.split(/[,;]/).filter(Boolean)) {
    const match = part.match(/^(\d+)?(-)?(\d+)?$/);
    if (!match || (!match[1] && !match[3])) {
      throw new Error(`"${part}" não é um intervalo válido. Use algo como 1-3, 5, 8-`);
    }
    const start = match[1] ? Number(match[1]) : 1;
    const end = match[2] ? (match[3] ? Number(match[3]) : totalPages) : start;
    if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
      throw new Error(`A página ${Math.max(start, end)} não existe: o PDF tem ${totalPages} página(s).`);
    }
    const step = start <= end ? 1 : -1; // "5-3" gera 5, 4, 3
    for (let page = start; page !== end + step; page += step) {
      if (!seen.has(page)) {
        seen.add(page);
        result.push(page - 1);
      }
    }
  }
  return result;
}

export function baseName(filename: string) {
  return filename.replace(/\.[^.]+$/, "");
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

export function pdfBlob(bytes: Uint8Array) {
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

// ---------------------------------------------------------------------------- TXT para PDF

const A4: [number, number] = [595.28, 841.89];
const TEXT_MARGIN = 40;
const FONT_SIZE = 12;
const LINE_HEIGHT = 18;

/** Arquivos .txt do Windows muitas vezes vêm em ANSI (Windows-1252), não em UTF-8. */
export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes); // já descarta o BOM do UTF-8
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

// Caracteres que a fonte padrão do PDF (Helvetica, codificação WinAnsi) sabe desenhar
const CP1252_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
const inWinAnsi = (ch: string) => {
  const c = ch.codePointAt(0)!;
  return (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || CP1252_EXTRA.includes(ch);
};

/**
 * Deixa o texto só com o que a fonte do PDF desenha. Acentos do português passam direto; letras com acentos
 * de outras línguas perdem o acento ("ă" vira "a"); emojis e outros símbolos viram "?".
 */
export function toWinAnsi(text: string): string {
  const cleaned = text
    .replace(/\t/g, "    ")
    .replace(/[\u200d\ufe0e\ufe0f]|\ud83c[\udffb-\udfff]/g, "") // emendas e tons de pele de emojis
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, ""); // caracteres de controle
  let out = "";
  for (const ch of cleaned) {
    if (ch === "\n" || inWinAnsi(ch)) out += ch;
    else {
      const plain = ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
      out += plain && [...plain].every(inWinAnsi) ? plain : "?";
    }
  }
  return out;
}

/** Quebra uma linha por palavras para caber na largura. Palavras maiores que a linha (ex.: links) são cortadas. */
export function wrapLine(line: string, maxWidth: number, measure: (text: string) => number): string[] {
  const out: string[] = [];
  const fit = (word: string) => {
    for (let i = word.length - 1; i > 1; i--) if (measure(word.slice(0, i)) <= maxWidth) return i;
    return 1;
  };
  let current = "";
  for (let word of line.split(/\s+/).filter(Boolean)) {
    while (measure(word) > maxWidth) {
      if (current) out.push(current);
      current = "";
      const cut = fit(word);
      out.push(word.slice(0, cut));
      word = word.slice(cut);
    }
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate) <= maxWidth) current = candidate;
    else {
      out.push(current);
      current = word;
    }
  }
  if (current) out.push(current);
  return out;
}

/** Texto já quebrado em linhas do PDF ("" = linha em branco). */
export function layoutText(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  return text.split(/\r\n|\r|\n/).flatMap((line) => (line.trim() ? wrapLine(line, maxWidth, measure) : [""]));
}

/** Gera um PDF A4 com o texto, com quebra de linha e de página automáticas. */
export async function textToPdf(text: string, title?: string): Promise<Uint8Array> {
  if (!text.trim()) throw new Error("O arquivo está vazio: não há texto para colocar no PDF.");
  const { PDFDocument, StandardFonts } = await loadPdfLib();
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const measure = (s: string) => font.widthOfTextAtSize(s, FONT_SIZE);
  const lines = layoutText(toWinAnsi(text), A4[0] - 2 * TEXT_MARGIN, measure);
  // Linhas em branco no fim não viram páginas vazias
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  let page = doc.addPage(A4);
  let y = A4[1] - TEXT_MARGIN;
  for (const line of lines) {
    if (y < TEXT_MARGIN) {
      page = doc.addPage(A4);
      y = A4[1] - TEXT_MARGIN;
    }
    if (line) page.drawText(line, { x: TEXT_MARGIN, y, size: FONT_SIZE, font });
    y -= LINE_HEIGHT;
  }
  if (title) doc.setTitle(title);
  return doc.save();
}

export async function txtFileToPdf(file: File) {
  return textToPdf(decodeText(new Uint8Array(await file.arrayBuffer())), baseName(file.name));
}

// ---------------------------------------------------------------------------- Imagens para PDF

const IMAGE_MARGIN = 20;

/** Onde a imagem fica na página: centralizada, o maior possível dentro da margem, sem distorcer. */
export function placeImage(width: number, height: number, pageWidth: number, pageHeight: number, margin = IMAGE_MARGIN) {
  const scale = Math.min((pageWidth - 2 * margin) / width, (pageHeight - 2 * margin) / height);
  const w = width * scale;
  const h = height * scale;
  return { x: (pageWidth - w) / 2, y: (pageHeight - h) / 2, width: w, height: h };
}

/**
 * Uma imagem por página A4 (deitada para fotos na horizontal), na ordem recebida. Respeita a rotação gravada
 * pela câmera e aceita HEIC. PNG continua PNG (sem perder nitidez em prints); os outros formatos viram JPG.
 */
export async function imagesToPdf(files: File[], onProgress?: (done: number) => void): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const { decodeImageBrowser, formatOf, renderImageBrowser } = await import("./image");
  const doc = await PDFDocument.create();
  for (const [index, file] of files.entries()) {
    const image = await decodeImageBrowser(file);
    let rendered;
    try {
      const format = formatOf(file) === "png" ? "png" : "jpeg";
      rendered = await renderImageBrowser(image, { format, quality: 0.92 });
    } finally {
      image.close();
    }
    const bytes = new Uint8Array(await rendered.blob.arrayBuffer());
    const embedded = rendered.blob.type === "image/png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const [pw, ph] = rendered.width > rendered.height ? [A4[1], A4[0]] : A4;
    const page = doc.addPage([pw, ph]);
    page.drawImage(embedded, placeImage(rendered.width, rendered.height, pw, ph));
    onProgress?.(index + 1);
  }
  return doc.save();
}
