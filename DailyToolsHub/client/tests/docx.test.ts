import { test } from "node:test";
import assert from "node:assert/strict";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  buildDocx,
  decodeEntities,
  itemsToLines,
  parseDocumentXml,
  parseNumbering,
  parseStyles,
  pdfToDocx,
  readDocx,
  xmlText,
} from "../app/lib/docx.ts";
import { blocksToPdf, textToPdf } from "../app/lib/pdf.ts";

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const doc = (body: string) => `<?xml version="1.0"?><w:document ${W}><w:body>${body}</w:body></w:document>`;
const p = (text: string, pPr = "") => `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ""}<w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;

test("lê o texto dos parágrafos, com tabulação, quebra de linha e entidades", () => {
  const blocks = parseDocumentXml(
    doc(
      p("Olá &amp; até logo &lt;3 &#233; &#x1F600;") +
        '<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs></w:pPr><w:r><w:t>A</w:t><w:tab/><w:t>B</w:t><w:br/><w:t>C</w:t></w:r></w:p>' +
        "<w:p/>" +
        '<w:p><w:r><w:t>sem</w:t></w:r><w:r><w:t xml:space="preserve"> espaço</w:t></w:r><w:r><w:delText>apagado</w:delText></w:r></w:p>',
    ),
  );
  assert.deepEqual(
    blocks.map((b) => b.text),
    ["Olá & até logo <3 é 😀", "A\tB\nC", "", "sem espaço"],
  );
});

test("títulos pelo nome do estilo (em qualquer idioma do Word), código e recuo", () => {
  const styles = parseStyles(
    `<w:styles ${W}><w:style w:type="paragraph" w:styleId="Ttulo1"><w:name w:val="heading 1"/></w:style>` +
      '<w:style w:type="paragraph" w:styleId="Ttulo"><w:name w:val="Title"/></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Cdigo"><w:name w:val="Código"/></w:style></w:styles>',
  );
  const blocks = parseDocumentXml(
    doc(
      p("Relatório", '<w:pStyle w:val="Ttulo"/>') +
        p("Introdução", '<w:pStyle w:val="Ttulo1"/>') +
        p("Seção 2", '<w:pStyle w:val="Heading2"/>') +
        p("print(1)", '<w:pStyle w:val="Cdigo"/>') +
        p("recuado", '<w:ind w:left="720"/>') +
        p("normal"),
    ),
    styles,
  );
  assert.deepEqual(
    blocks.map((b) => [b.kind, b.indent]),
    [["title", 0], ["heading1", 0], ["heading2", 0], ["code", 0], ["normal", 36], ["normal", 0]],
  );
});

test("listas com marcador e numeradas (contagem por nível)", () => {
  const numbering = parseNumbering(
    `<w:numbering ${W}>` +
      '<w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val=""/></w:lvl></w:abstractNum>' +
      '<w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl>' +
      '<w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="lowerLetter"/><w:lvlText w:val="%2)"/></w:lvl></w:abstractNum>' +
      '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>',
  );
  const item = (text: string, numId: string, ilvl = 0) => p(text, `<w:numPr><w:ilvl w:val="${ilvl}"/><w:numId w:val="${numId}"/></w:numPr>`);
  const blocks = parseDocumentXml(
    doc(item("maçã", "1") + item("pera", "1") + item("Primeiro", "2") + item("detalhe", "2", 1) + item("outro", "2", 1) + item("Segundo", "2") + item("de novo", "2", 1)),
    new Map(),
    numbering,
  );
  assert.deepEqual(
    blocks.map((b) => b.text),
    ["• maçã", "• pera", "1. Primeiro", "a) detalhe", "b) outro", "2. Segundo", "a) de novo"],
  );
  assert.deepEqual(blocks.map((b) => b.indent), [18, 18, 18, 36, 36, 18, 36]);

  // Numeração guardada no estilo ("Lista com marcadores" do Word)
  const styles = parseStyles(`<w:styles ${W}><w:style w:type="paragraph" w:styleId="Listacommarcadores"><w:name w:val="List Bullet"/><w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr></w:style></w:styles>`);
  const fromStyle = parseDocumentXml(doc(p("café", '<w:pStyle w:val="Listacommarcadores"/>')), styles, numbering);
  assert.deepEqual(fromStyle.map((b) => [b.text, b.kind]), [["• café", "normal"]]);
});

test("tabela vira uma linha por linha da tabela; caixa de texto não sai duplicada", () => {
  const cell = (t: string) => `<w:tc>${p(t)}</w:tc>`;
  const blocks = parseDocumentXml(
    doc(
      p("antes") +
        `<w:tbl><w:tr>${cell("Nome")}${cell("Valor")}</w:tr><w:tr>${cell("Café")}${cell("R$ 5,00")}</w:tr><w:tr>${cell("")}${cell("")}</w:tr></w:tbl>` +
        '<w:p><w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:txbxContent>' + p("na caixa") + "</w:txbxContent></mc:Choice>" +
        "<mc:Fallback><w:txbxContent>" + p("na caixa") + "</w:txbxContent></mc:Fallback></mc:AlternateContent></w:r></w:p>" +
        p("depois"),
    ),
  );
  assert.deepEqual(blocks.map((b) => b.text).filter(Boolean), ["antes", "Nome | Valor", "Café | R$ 5,00", "na caixa", "depois"]);
});

test("decodifica entidades sem estragar texto comum", () => {
  assert.equal(decodeEntities("a &amp;amp; b &unknown; &#99999999;"), "a &amp; b &unknown; &#99999999;");
});

const docxFile = (files: Record<string, string>) => new File([zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])))], "teste.docx");

test("Word para PDF: abre o .docx e gera o PDF", async () => {
  const body = p("Contrato", '<w:pStyle w:val="Title"/>') + Array.from({ length: 80 }, (_, i) => p(`Cláusula ${i + 1}: texto com acentuação.`)).join("");
  const blocks = await readDocx(docxFile({ "word/document.xml": doc(body) }));
  assert.equal(blocks.length, 81);
  const pdf = await PDFDocument.load(await blocksToPdf(blocks, "teste"));
  assert.equal(pdf.getPageCount(), 3);
  assert.equal(pdf.getTitle(), "teste");
});

test("Word para PDF: erros claros", async () => {
  await assert.rejects(readDocx(new File([strToU8("não é zip")], "a.docx")), /Não foi possível ler o arquivo DOCX/);
  await assert.rejects(readDocx(docxFile({ "outra/coisa.xml": "<x/>" })), /Não foi possível ler o arquivo DOCX/);
  await assert.rejects(readDocx(docxFile({ "word/document.xml": doc("<w:p/><w:p/>") })), /não tem texto/);
});

test("monta .docx válido, escapando o texto", async () => {
  const bytes = await buildDocx([["Olá <mundo> & cia", "", "a\tb", "lixo\u0001\u0008aqui"], ["página 2"]]);
  const files = unzipSync(bytes);
  assert.deepEqual(Object.keys(files).sort(), ["[Content_Types].xml", "_rels/.rels", "word/_rels/document.xml.rels", "word/document.xml", "word/styles.xml"]);
  const xml = strFromU8(files["word/document.xml"]);
  assert.match(xml, /Olá &lt;mundo&gt; &amp; cia/);
  assert.match(xml, /<w:t xml:space="preserve">a<\/w:t><w:tab\/><w:t xml:space="preserve">b<\/w:t>/);
  assert.match(xml, /lixoaqui/);
  assert.match(xml, /<w:br w:type="page"\/>/);
  assert.equal(xmlText("\ud800 ok"), " ok");
});

test("junta os pedaços de texto do pdf.js em linhas", () => {
  const at = (str: string, y: number, hasEOL = false) => ({ str, hasEOL, transform: [1, 0, 0, 1, 0, y], height: 12 });
  assert.deepEqual(
    itemsToLines([at("Olá", 800), at(" ", 800), at("mundo", 800, true), at("", 780, true), at("linha", 760), at("sem EOL", 740), { type: "beginMarkedContent" } as any]),
    ["Olá mundo", "", "linha", "sem EOL"],
  );
});

test("PDF para Word: tira o texto de cada página", async () => {
  const pdf = await textToPdf(Array.from({ length: 50 }, (_, i) => `Linha ${i + 1} com acentuação: ção`).join("\n"));
  const pages: number[] = [];
  const docx = await pdfToDocx(pdf, pdfjs as any, (done) => pages.push(done));
  const xml = strFromU8(unzipSync(docx)["word/document.xml"]);
  assert.match(xml, /Linha 1 com acentuação: ção/);
  assert.match(xml, /Linha 50 com acentuação: ção/);
  assert.equal((xml.match(/w:type="page"/g) ?? []).length, 1);
  assert.deepEqual(pages, [1, 2]);
});

test("PDF para Word: PDF sem texto e arquivo quebrado", async () => {
  const blank = await PDFDocument.create();
  blank.addPage();
  await assert.rejects(pdfToDocx(await blank.save(), pdfjs as any), /não tem texto selecionável/);
  await assert.rejects(pdfToDocx(strToU8("não é pdf"), pdfjs as any), /Não foi possível ler o PDF/);
});
