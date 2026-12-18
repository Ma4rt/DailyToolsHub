/**
 * Word (.docx) no navegador: ler o texto de um .docx e montar um .docx a partir de texto.
 * Um .docx é um .zip com arquivos XML dentro; o fflate abre e cria o zip.
 */

export type BlockKind = "normal" | "title" | "heading1" | "heading2" | "heading3" | "code";
export type TextBlock = { text: string; kind: BlockKind; indent: number };

const UNREADABLE = "Não foi possível ler o arquivo DOCX. Ele pode estar corrompido ou não ser um DOCX de verdade.";

// ---------------------------------------------------------------------------- Ler XML

const TOKEN = /<(\/?)([\w.-]+(?::[\w.-]+)?)((?:\s[^>]*?)?)(\/?)>|([^<]+)/g;

const attr = (attrs: string, name: string) => attrs.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (whole, code: string) => {
    const c = code.toLowerCase();
    if (c === "amp") return "&";
    if (c === "lt") return "<";
    if (c === "gt") return ">";
    if (c === "quot") return '"';
    if (c === "apos") return "'";
    const n = c.startsWith("#x") ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10);
    return Number.isFinite(n) && n <= 0x10ffff ? String.fromCodePoint(n) : whole;
  });
}

export type StyleInfo = { name?: string; numId?: string; ilvl?: number };

/**
 * styleId -> nome do estilo ("Ttulo1" -> "heading 1": o nome interno é o mesmo em qualquer idioma do Word)
 * e a lista do estilo, quando tem ("Lista com marcadores" e "Lista numerada" guardam a numeração no estilo).
 */
export function parseStyles(xml: string) {
  const styles = new Map<string, StyleInfo>();
  for (const m of xml.matchAll(/<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g)) {
    const id = attr(m[1], "w:styleId");
    if (!id) continue;
    const val = (tag: string) => m[2].match(new RegExp(`<w:${tag}\\b[^>]*w:val="([^"]*)"`))?.[1];
    const ilvl = val("ilvl");
    styles.set(id, { name: val("name"), numId: val("numId"), ilvl: ilvl === undefined ? undefined : Number(ilvl) });
  }
  return styles;
}

// ---------------------------------------------------------------------------- Listas numeradas

type Level = { fmt: string; text: string; start: number };

const ROMAN: [number, string][] = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
const roman = (n: number) => ROMAN.reduce((out, [v, s]) => { while (n >= v) { out += s; n -= v; } return out; }, "");
const letter = (n: number) => { let s = ""; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(97 + ((n - 1) % 26)) + s; return s; };

function formatNumber(n: number, fmt: string) {
  switch (fmt) {
    case "lowerLetter": return letter(n);
    case "upperLetter": return letter(n).toUpperCase();
    case "lowerRoman": return roman(n);
    case "upperRoman": return roman(n).toUpperCase();
    case "decimalZero": return String(n).padStart(2, "0");
    default: return String(n);
  }
}

/** Lê numbering.xml e devolve quem dá o rótulo de cada item ("1.", "a)", "•"), contando na ordem do documento. */
export function parseNumbering(xml: string) {
  const abstracts = new Map<string, Map<number, Level>>();
  for (const m of xml.matchAll(/<w:abstractNum\b([^>]*)>([\s\S]*?)<\/w:abstractNum>/g)) {
    const levels = new Map<number, Level>();
    for (const l of m[2].matchAll(/<w:lvl\b([^>]*)>([\s\S]*?)<\/w:lvl>/g)) {
      const val = (tag: string) => l[2].match(new RegExp(`<w:${tag}\\b[^>]*w:val="([^"]*)"`))?.[1];
      levels.set(Number(attr(l[1], "w:ilvl") ?? 0), { fmt: val("numFmt") ?? "decimal", text: val("lvlText") ?? "%1.", start: Number(val("start") ?? 1) });
    }
    abstracts.set(attr(m[1], "w:abstractNumId") ?? "", levels);
  }
  const nums = new Map<string, Map<number, Level>>();
  for (const m of xml.matchAll(/<w:num\b([^>]*)>([\s\S]*?)<\/w:num>/g)) {
    const abstractId = m[2].match(/<w:abstractNumId\b[^>]*w:val="([^"]*)"/)?.[1];
    const levels = abstractId !== undefined ? abstracts.get(abstractId) : undefined;
    const id = attr(m[1], "w:numId");
    if (id && levels) nums.set(id, levels);
  }
  const counters = new Map<string, number[]>();
  return (numId: string, ilvl: number): string | null => {
    const levels = nums.get(numId);
    if (!levels) return null;
    const level = levels.get(ilvl) ?? { fmt: "decimal", text: `%${ilvl + 1}.`, start: 1 };
    const counts = counters.get(numId) ?? [];
    counts[ilvl] = (counts[ilvl] ?? level.start - 1) + 1;
    counts.length = ilvl + 1; // um item de nível mais alto recomeça a contagem dos de baixo
    counters.set(numId, counts);
    if (level.fmt === "bullet" || level.fmt === "none") return level.fmt === "none" ? "" : ilvl % 2 ? "–" : "•";
    return level.text.replace(/%(\d)/g, (_, k: string) => {
      const i = Number(k) - 1;
      return formatNumber(counts[i] ?? levels.get(i)?.start ?? 1, levels.get(i)?.fmt ?? "decimal");
    });
  };
}

// ---------------------------------------------------------------------------- document.xml

const CODE_STYLES = new Set(["code", "código", "pré-formatado", "preformatted", "html preformatted"]);

type RawParagraph = { text: string; style?: string; indent?: number; numId?: string; ilvl?: number };

function kindOf(styleName: string, text: string): BlockKind {
  const name = styleName.toLowerCase();
  if (name === "title") return "title";
  const heading = name.match(/^heading\s?(\d)/);
  if (heading) return heading[1] === "1" ? "heading1" : heading[1] === "2" ? "heading2" : "heading3";
  if (CODE_STYLES.has(name) || /^[ \t]/.test(text)) return "code";
  return "normal";
}

/**
 * Texto do documento, parágrafo por parágrafo, na ordem: títulos, listas (com o número ou marcador),
 * recuo e tabelas (cada linha vira "célula | célula"). Imagens não entram.
 */
export function parseDocumentXml(
  xml: string,
  styles: Map<string, StyleInfo> = new Map(),
  label: (numId: string, ilvl: number) => string | null = () => null,
): TextBlock[] {
  const out: TextBlock[] = [];
  const open: RawParagraph[] = [];
  const tables: { cells: string[]; cell: string[] }[] = [];
  let inPPr = 0;
  let inText = false;
  let skip = 0;

  const emitText = (text: string, block: TextBlock) => {
    if (tables.length) tables[tables.length - 1].cell.push(text);
    else out.push(block);
  };
  const finish = (p: RawParagraph) => {
    const style = p.style ? styles.get(p.style) : undefined;
    const styleName = style?.name ?? p.style ?? "";
    let text = p.text;
    let indent = p.indent ?? 0;
    const numId = p.numId ?? style?.numId;
    const ilvl = p.ilvl ?? style?.ilvl ?? 0;
    if (numId && numId !== "0") {
      const mark = label(numId, ilvl);
      if (mark) text = `${mark} ${text}`;
      if (!p.indent) indent = 18 * (ilvl + 1);
    }
    emitText(text.trim(), { text, kind: kindOf(styleName, p.text), indent });
  };

  for (const m of xml.matchAll(TOKEN)) {
    const [, close, tag, attrs = "", selfClose, text] = m;
    if (text !== undefined) {
      if (inText && !skip && open.length) open[open.length - 1].text += decodeEntities(text);
      continue;
    }
    // Caixas de texto vêm duas vezes (versão nova e versão antiga): a antiga fica em mc:Fallback
    if (tag === "mc:Fallback") {
      if (!selfClose) skip += close ? -1 : 1;
      continue;
    }
    if (skip) continue;
    const top = open[open.length - 1];
    switch (tag) {
      case "w:p":
        if (selfClose) finish({ text: "" });
        else if (close) {
          const p = open.pop();
          if (p) finish(p);
        } else open.push({ text: "" });
        break;
      case "w:pPr":
        if (!selfClose) inPPr += close ? -1 : 1;
        break;
      case "w:t":
        inText = !close && !selfClose;
        break;
      case "w:tab":
        if (!inPPr && top && !close) top.text += "\t";
        break;
      case "w:br":
      case "w:cr":
        if (top && !close) top.text += "\n";
        break;
      case "w:pStyle":
        if (inPPr && top) top.style = attr(attrs, "w:val");
        break;
      case "w:ind":
        if (inPPr && top) {
          const twips = Number(attr(attrs, "w:left") ?? attr(attrs, "w:start") ?? 0);
          if (twips > 0) top.indent = Math.min(twips / 20, 200);
        }
        break;
      case "w:numId":
        if (inPPr && top) top.numId = attr(attrs, "w:val");
        break;
      case "w:ilvl":
        if (inPPr && top) top.ilvl = Number(attr(attrs, "w:val") ?? 0);
        break;
      case "w:tbl":
        if (close) tables.pop();
        else if (!selfClose) tables.push({ cells: [], cell: [] });
        break;
      case "w:tr": {
        const table = tables[tables.length - 1];
        if (!table) break;
        if (!close) table.cells = [];
        else {
          const row = table.cells.join(" | ").trim();
          tables.pop(); // a linha vai para quem está fora da tabela (o documento ou a célula de fora)
          if (row.replace(/[|\s]/g, "")) emitText(row, { text: row, kind: "normal", indent: 0 });
          tables.push(table);
        }
        break;
      }
      case "w:tc": {
        const table = tables[tables.length - 1];
        if (!table) break;
        if (!close) table.cell = [];
        else table.cells.push(table.cell.filter(Boolean).join(" "));
        break;
      }
    }
  }
  return out;
}

/** Abre o .docx e devolve os parágrafos. */
export async function readDocx(file: Blob): Promise<TextBlock[]> {
  const { unzipSync, strFromU8 } = await import("fflate");
  const wanted = new Set(["word/document.xml", "word/styles.xml", "word/numbering.xml"]);
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (f) => wanted.has(f.name) });
  } catch {
    throw new Error(UNREADABLE);
  }
  if (!entries["word/document.xml"]) throw new Error(UNREADABLE);
  const text = (name: string) => (entries[name] ? strFromU8(entries[name]) : "");
  const blocks = parseDocumentXml(text("word/document.xml"), parseStyles(text("word/styles.xml")), parseNumbering(text("word/numbering.xml")));
  if (!blocks.some((b) => b.text.trim())) {
    throw new Error("Este documento não tem texto para converter. Imagens ainda não entram no PDF.");
  }
  return blocks;
}

// ---------------------------------------------------------------------------- Montar um .docx

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

/** Escapa para XML e tira caracteres que o XML não aceita (PDFs às vezes têm caracteres de controle no texto). */
export function xmlText(text: string) {
  return text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function paragraphXml(line: string) {
  if (!line.trim()) return "<w:p/>";
  const runs = line
    .split("\t")
    .map((part) => (part ? `<w:t xml:space="preserve">${xmlText(part)}</w:t>` : ""))
    .join("<w:tab/>");
  return `<w:p><w:r>${runs}</w:r></w:p>`;
}

/** Monta um .docx com uma lista de páginas, cada página uma lista de linhas (uma linha = um parágrafo). */
export async function buildDocx(pages: string[][]): Promise<Uint8Array> {
  const { zipSync, strToU8 } = await import("fflate");
  const body = pages
    .map((lines) => lines.map(paragraphXml).join(""))
    .join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
  const files: Record<string, string> = {
    "[Content_Types].xml":
      XML_HEAD +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      "</Types>",
    "_rels/.rels":
      XML_HEAD +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      "</Relationships>",
    "word/_rels/document.xml.rels":
      XML_HEAD +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      "</Relationships>",
    "word/styles.xml":
      XML_HEAD +
      `<w:styles xmlns:w="${W_NS}"><w:docDefaults><w:rPrDefault><w:rPr>` +
      '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pt-BR"/>' +
      '</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>',
    "word/document.xml":
      XML_HEAD +
      `<w:document xmlns:w="${W_NS}"><w:body>${body}` +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr>' +
      "</w:body></w:document>",
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, xml]) => [name, strToU8(xml)])), { level: 6 });
}

export function docxBlob(bytes: Uint8Array) {
  return new Blob([bytes as BlobPart], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}

// ---------------------------------------------------------------------------- PDF para Word

type PdfTextItem = { str?: string; hasEOL?: boolean; transform?: number[]; height?: number };

/** Junta os pedaços de texto que o pdf.js devolve em linhas: quebra no fim de linha ou quando o texto muda de altura. */
export function itemsToLines(items: PdfTextItem[]): string[] {
  const lines: string[] = [];
  let line = "";
  let lastY: number | null = null;
  for (const item of items) {
    if (typeof item.str !== "string") continue; // marcações sem texto
    const y: number = item.transform?.[5] ?? lastY ?? 0;
    if (lastY !== null && line && Math.abs(y - lastY) > Math.max(2, (item.height ?? 0) * 0.5)) {
      lines.push(line);
      line = "";
    }
    line += item.str;
    lastY = y;
    if (item.hasEOL) {
      lines.push(line);
      line = "";
      lastY = null;
    }
  }
  if (line) lines.push(line);
  return lines.map((l) => l.replace(/\s+$/, ""));
}

type PdfJs = {
  getDocument(src: { data: Uint8Array; isEvalSupported?: boolean; standardFontDataUrl?: string }): {
    promise: Promise<{
      numPages: number;
      getPage(n: number): Promise<{ getTextContent(): Promise<{ items: PdfTextItem[] }>; cleanup(): void }>;
    }>;
    destroy(): Promise<void>;
  };
};

/** Tira o texto de cada página do PDF (com o pdf.js) e monta um .docx, uma página do PDF por página do Word. */
export async function pdfToDocx(
  data: Uint8Array,
  pdfjs: PdfJs,
  onProgress?: (done: number, total: number) => void,
  standardFontDataUrl?: string,
) {
  const task = pdfjs.getDocument({ data, isEvalSupported: false, standardFontDataUrl });
  let doc;
  try {
    doc = await task.promise;
  } catch (err: any) {
    void task.destroy();
    if (err?.name === "PasswordException") throw new Error("O PDF está protegido por senha. Remova a senha antes de converter.");
    throw new Error("Não foi possível ler o PDF. Ele pode estar corrompido.");
  }
  const pages: string[][] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      pages.push(itemsToLines((await page.getTextContent()).items));
      page.cleanup();
      onProgress?.(n, doc.numPages);
    }
  } finally {
    await task.destroy();
  }
  if (!pages.some((lines) => lines.some((l) => l.trim()))) {
    throw new Error(
      "Este PDF não tem texto selecionável (provavelmente é uma imagem escaneada). Seria necessário OCR para convertê-lo.",
    );
  }
  return buildDocx(pages);
}
