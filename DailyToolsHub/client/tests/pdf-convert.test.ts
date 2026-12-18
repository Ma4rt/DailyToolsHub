import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { decodeText, layoutText, placeImage, textToPdf, toWinAnsi, wrapLine } from "../app/lib/pdf.ts";

// Medida falsa: cada caractere tem 1 de largura
const chars = (s: string) => s.length;

test("lê .txt em UTF-8, UTF-8 com BOM, UTF-16 e ANSI do Bloco de Notas", () => {
  const texto = "Ação: café, pão e coração";
  assert.equal(decodeText(new TextEncoder().encode(texto)), texto);
  assert.equal(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode(texto)])), texto);
  const utf16 = new Uint8Array([0xff, 0xfe, ...[...texto].flatMap((c) => [c.charCodeAt(0) & 0xff, c.charCodeAt(0) >> 8])]);
  assert.equal(decodeText(utf16), texto);
  // "Ação" em Windows-1252: A=41 ç=E7 ã=E3 o=6F
  assert.equal(decodeText(new Uint8Array([0x41, 0xe7, 0xe3, 0x6f])), "Ação");
});

test("texto só com o que a fonte do PDF desenha", () => {
  assert.equal(toWinAnsi("Olá, João! Preço: €10 – “ótimo”"), "Olá, João! Preço: €10 – “ótimo”");
  assert.equal(toWinAnsi("Ştefan Ăla"), "Stefan Ala");
  assert.equal(toWinAnsi("Valeu 👍🏽 demais ❤️"), "Valeu ? demais ?");
  assert.equal(toWinAnsi("a\tb\u0007c"), "a    bc");
  assert.equal(toWinAnsi("linha 1\nlinha 2"), "linha 1\nlinha 2");
});

test("quebra a linha por palavras e corta palavras gigantes", () => {
  assert.deepEqual(wrapLine("um dois tres quatro", 9, chars), ["um dois", "tres", "quatro"]);
  assert.deepEqual(wrapLine("https://exemplo.com/abc", 10, chars), ["https://ex", "emplo.com/", "abc"]);
  assert.deepEqual(wrapLine("ver https://exemplo.com", 10, chars), ["ver", "https://ex", "emplo.com"]);
  assert.deepEqual(wrapLine("   espaços   extras  ", 20, chars), ["espaços extras"]);
});

test("linhas em branco são mantidas", () => {
  assert.deepEqual(layoutText("a\r\n\r\nb\rc\n", 10, chars), ["a", "", "b", "c", ""]);
});

test("gera PDF A4 e passa para a página seguinte quando enche", async () => {
  const uma = await PDFDocument.load(await textToPdf("Olá, mundo! Acentuação: ção, é, ü.", "nota"));
  assert.equal(uma.getPageCount(), 1);
  assert.equal(uma.getTitle(), "nota");
  const [w, h] = [uma.getPage(0).getWidth(), uma.getPage(0).getHeight()];
  assert.ok(Math.abs(w - 595.28) < 0.01 && Math.abs(h - 841.89) < 0.01);
  // A4 com margem 40 e linha de 18 pontos: 43 linhas por página
  const texto = Array.from({ length: 100 }, (_, i) => `Linha ${i + 1}`).join("\n");
  assert.equal((await PDFDocument.load(await textToPdf(texto))).getPageCount(), 3);
  // Linhas em branco no fim não criam página vazia
  const cheia = Array.from({ length: 43 }, () => "x").join("\n") + "\n\n\n\n";
  assert.equal((await PDFDocument.load(await textToPdf(cheia))).getPageCount(), 1);
  // Emoji não quebra a geração
  assert.equal((await PDFDocument.load(await textToPdf("Oi 😀"))).getPageCount(), 1);
});

test("arquivo vazio dá erro claro", async () => {
  await assert.rejects(textToPdf(" \n\n "), /vazio/);
});

test("imagem centralizada sem distorcer", () => {
  // Foto 4000x3000 numa página deitada (841,89 x 595,28) com margem 20
  const r = placeImage(4000, 3000, 841.89, 595.28, 20);
  assert.ok(Math.abs(r.height - 555.28) < 0.01);
  assert.ok(Math.abs(r.width / r.height - 4 / 3) < 1e-9);
  assert.ok(Math.abs(r.x - (841.89 - r.width) / 2) < 1e-9 && Math.abs(r.y - 20) < 1e-9);
  // Imagem pequena é ampliada até a margem
  const p = placeImage(100, 100, 595.28, 841.89, 20);
  assert.ok(Math.abs(p.width - 555.28) < 0.01);
});
