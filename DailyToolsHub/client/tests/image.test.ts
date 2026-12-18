import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fitWithin,
  formatOf,
  isHeicBytes,
  isImageFile,
  limitPixels,
  looksLikeHeic,
  MAX_PIXELS,
  outputName,
  resizeDims,
  sizeChange,
} from "../app/lib/image.ts";

test("nome do arquivo de saída", () => {
  assert.equal(outputName("foto.PNG", "jpg"), "foto.jpg");
  assert.equal(outputName("ferias.2026.jpeg", "webp", "-comprimida"), "ferias.2026-comprimida.webp");
  assert.equal(outputName("sem-extensao", "png", "-800x600"), "sem-extensao-800x600.png");
  assert.equal(outputName(".jpg", "png"), "imagem.png");
});

test("reconhece imagens pelo tipo ou pela extensão", () => {
  assert.equal(isImageFile({ type: "image/jpeg", name: "a" }), true);
  assert.equal(isImageFile({ type: "", name: "IMG_0001.HEIC" }), true);
  assert.equal(isImageFile({ type: "application/pdf", name: "a.pdf" }), false);
  assert.equal(formatOf({ type: "", name: "a.JPEG" }), "jpeg");
  assert.equal(formatOf({ type: "image/webp", name: "a" }), "webp");
  assert.equal(formatOf({ type: "image/gif", name: "a.gif" }), null);
});

test("limite de pixels do iPhone reduz mantendo a proporção", () => {
  assert.deepEqual(limitPixels(4000, 3000), { width: 4000, height: 3000, limited: false });
  const r = limitPixels(8000, 6000);
  assert.equal(r.limited, true);
  assert.ok(r.width * r.height <= MAX_PIXELS);
  assert.ok(Math.abs(r.width / r.height - 4 / 3) < 0.01);
});

test("cabe na largura máxima sem nunca aumentar", () => {
  assert.deepEqual(fitWithin(4000, 3000, 1920), { width: 1920, height: 1440 });
  assert.deepEqual(fitWithin(800, 600, 1920), { width: 800, height: 600 });
  assert.deepEqual(fitWithin(3000, 4000, 1920, 1920), { width: 1440, height: 1920 });
  assert.deepEqual(fitWithin(800, 600, 0), { width: 800, height: 600 });
});

test("redimensionar por porcentagem", () => {
  assert.deepEqual(resizeDims(1000, 500, { mode: "percent", percent: 50 }), { width: 500, height: 250 });
  assert.deepEqual(resizeDims(1000, 500, { mode: "percent", percent: 200 }), { width: 2000, height: 1000 });
  assert.throws(() => resizeDims(1000, 500, { mode: "percent", percent: 0 }), /porcentagem/);
});

test("redimensionar por pixels, com e sem proporção", () => {
  assert.deepEqual(resizeDims(4000, 3000, { mode: "pixels", width: 800, keepRatio: true }), { width: 800, height: 600 });
  assert.deepEqual(resizeDims(4000, 3000, { mode: "pixels", height: 300, keepRatio: true }), { width: 400, height: 300 });
  // as duas medidas com proporção: cabe no retângulo pedido
  assert.deepEqual(resizeDims(4000, 3000, { mode: "pixels", width: 800, height: 800, keepRatio: true }), { width: 800, height: 600 });
  assert.deepEqual(resizeDims(4000, 3000, { mode: "pixels", width: 800, height: 800, keepRatio: false }), { width: 800, height: 800 });
  assert.deepEqual(resizeDims(4000, 3000, { mode: "pixels", width: 800, keepRatio: false }), { width: 800, height: 3000 });
  assert.throws(() => resizeDims(4000, 3000, { mode: "pixels", keepRatio: true }), /largura/);
});

test("variação de tamanho em porcentagem", () => {
  assert.equal(sizeChange(1000, 250), -75);
  assert.equal(sizeChange(1000, 1100), 10);
  assert.equal(sizeChange(0, 10), 0);
});

test("reconhece HEIC pelo nome, pelo tipo e pelo conteúdo", () => {
  const head = (brand: string) => new Uint8Array([0, 0, 0, 24, ...Array.from("ftyp" + brand, (c) => c.charCodeAt(0))]);
  assert.equal(isHeicBytes(head("heic")), true);
  assert.equal(isHeicBytes(head("mif1")), true);
  assert.equal(isHeicBytes(head("isom")), false); // MP4
  assert.equal(isHeicBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), false); // JPG
  assert.equal(looksLikeHeic({ type: "", name: "IMG_1234.HEIC" }), true);
  assert.equal(looksLikeHeic({ type: "image/heif", name: "foto" }), true);
  assert.equal(looksLikeHeic({ type: "image/jpeg", name: "foto.jpg" }), false);
});
