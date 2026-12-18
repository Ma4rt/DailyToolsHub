/**
 * pdf.js (Mozilla) para ler o texto de PDFs no navegador. É grande (~0,5 MB + leitor em segundo plano de ~1,3 MB),
 * então só é baixado quando alguém converte um PDF para Word. A versão "legacy" funciona em navegadores mais antigos.
 * O leitor e as fontes são copiados para public/pdfjs/<versão>/ por scripts/copy-pdfjs.mjs.
 */
export async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = `/pdfjs/${pdfjs.version}/pdf.worker.min.js`;
  return pdfjs;
}

/** Lê o texto do PDF e devolve o .docx pronto para baixar. */
export async function pdfFileToDocx(file: File, onProgress?: (done: number, total: number) => void) {
  const [{ pdfToDocx, docxBlob }, pdfjs] = await Promise.all([import("./docx"), loadPdfJs()]);
  const lib = pdfjs as unknown as Parameters<typeof pdfToDocx>[1]; // só usamos getDocument, getPage e getTextContent
  // As fontes padrão são usadas quando o PDF não traz a fonte embutida
  const bytes = await pdfToDocx(new Uint8Array(await file.arrayBuffer()), lib, onProgress, `/pdfjs/${pdfjs.version}/standard_fonts/`);
  return docxBlob(bytes);
}
