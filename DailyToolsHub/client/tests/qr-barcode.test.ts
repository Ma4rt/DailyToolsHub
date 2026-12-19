import { test } from "node:test";
import assert from "node:assert/strict";
import { QR_MAX_CHARS, QrError, qrMatrix, qrSvg } from "../app/lib/qr.ts";
import { BarcodeError, checkBarcode, gs1CheckDigit, upceToUpca } from "../app/lib/barcode.ts";

test("QR: versão 1 com borda de 4 módulos e padrões de posição nos cantos", () => {
  const { size, data } = qrMatrix("https://www.google.com");
  assert.equal(size, 25 + 8); // 22 bytes em correção M pedem a versão 2 (25 módulos)
  // Borda branca
  assert.ok(data[0].every((m) => !m) && data[3].every((m) => !m));
  // Canto superior esquerdo do padrão de posição: 7 módulos pretos seguidos
  assert.deepEqual(data[4].slice(4, 11), Array(7).fill(true));
  assert.deepEqual(data[5].slice(4, 11), [true, false, false, false, false, false, true]);
});

test("QR: texto curto cabe na versão 1; acentos vão em UTF-8 e não quebram", () => {
  assert.equal(qrMatrix("Olá").size, 21 + 8);
  assert.ok(qrMatrix("Ação, coração, 😀").size > 21 + 8 - 1);
});

test("QR: SVG com fundo branco e uma linha de módulos por trecho", () => {
  const svg = qrSvg({ size: 3, data: [[true, true, false], [false, false, false], [true, false, true]] });
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 3 3"/);
  assert.match(svg, /<rect width="3" height="3" fill="#ffffff"\/>/);
  assert.match(svg, /d="M0 0h2v1h-2zM0 2h1v1h-1zM2 2h1v1h-1z"/);
});

test("QR: vazio, longo demais e longo em bytes dão mensagens claras", () => {
  assert.throws(() => qrMatrix(""), QrError);
  assert.throws(() => qrMatrix("a".repeat(QR_MAX_CHARS + 1)), /máx\. 2\.000/);
  assert.throws(() => qrMatrix("ç".repeat(1990)), /Encurte o texto/); // 3.980 bytes: não cabe
  assert.equal(qrMatrix("a".repeat(QR_MAX_CHARS)).size, 169 + 8); // 2.000 bytes ainda cabem (versão 38)
});

test("Código de barras: dígito verificador GS1", () => {
  assert.equal(gs1CheckDigit("789123456789"), 5); // EAN-13 7891234567895
  assert.equal(gs1CheckDigit("9638507"), 4); // EAN-8 96385074
  assert.equal(gs1CheckDigit("03600029145"), 2); // UPC-A 036000291452
  assert.equal(gs1CheckDigit("1001234567890"), 2); // ITF-14 10012345678902
});

test("Código de barras: com um dígito a menos, o verificador é calculado", () => {
  const r = checkBarcode("ean13", " 789123456789 ");
  assert.equal(r.value, "7891234567895");
  assert.equal(r.computedCheckDigit, 5);
  assert.equal(checkBarcode("ean13", "7891234567895").computedCheckDigit, undefined);
  assert.equal(checkBarcode("upca", "03600029145").value, "036000291452");
  assert.equal(checkBarcode("itf14", "1001234567890").value, "10012345678902");
  assert.equal(checkBarcode("ean8", "9638507").value, "96385074");
});

test("Código de barras: verificador errado, letras e tamanho errado", () => {
  assert.throws(() => checkBarcode("ean13", "7891234567890"), /deveria ser 5/);
  assert.throws(() => checkBarcode("ean13", "78912A4567895"), /só números/);
  assert.throws(() => checkBarcode("ean8", "12345"), /7 ou 8 dígitos \(você digitou 5\)/);
  assert.throws(() => checkBarcode("code128", "   "), BarcodeError);
});

test("Código de barras: UPC-E expande para UPC-A e confere o verificador", () => {
  assert.equal(upceToUpca("0", "425261"), "04210000526");
  assert.equal(gs1CheckDigit("04210000526"), 4);
  assert.equal(checkBarcode("upce", "04252614").value, "04252614");
  assert.equal(checkBarcode("upce", "425261").value, "425261");
  assert.throws(() => checkBarcode("upce", "04252615"), /deveria ser 4/);
  assert.throws(() => checkBarcode("upce", "24252614"), /começa com 0 ou 1/);
  assert.throws(() => checkBarcode("upce", "0425261"), /6 dígitos, ou 8/);
});

test("Código de barras: ITF ignora pontos, traços e espaços e exige quantidade par", () => {
  assert.equal(checkBarcode("itf", "1234 5678.90-12").value, "123456789012");
  assert.equal(checkBarcode("itf", "3".repeat(44)).value.length, 44); // código de barras de boleto
  assert.throws(() => checkBarcode("itf", "12345"), /quantidade par/);
  assert.equal(checkBarcode("itf", "1234").value, "1234");
});

test("Código de barras: Code 39 vira maiúsculas; Code 128 recusa acentos", () => {
  assert.equal(checkBarcode("code39", "produto-01").value, "PRODUTO-01");
  assert.throws(() => checkBarcode("code39", "a_b"), /Code 39 aceita só/);
  assert.equal(checkBarcode("code128", "Produto_01!").value, "Produto_01!");
  assert.throws(() => checkBarcode("code128", "ação"), /não aceita acentos/);
});
