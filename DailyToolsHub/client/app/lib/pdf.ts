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
