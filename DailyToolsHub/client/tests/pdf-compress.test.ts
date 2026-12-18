import { test } from "node:test";
import assert from "node:assert/strict";
import { zlibSync } from "fflate";
import { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef } from "pdf-lib";
import { compressPdf, decodeAscii85, decodeAsciiHex, toRgba, unpredictPng, type Codec, type SourceImage } from "../app/lib/pdf-compress.ts";

test("desfaz o preditor PNG (Nenhum, Sub, Up, Média e Paeth)", () => {
  // 2 pixels RGB por linha; a 1ª linha é a referência das outras
  const row0 = [10, 20, 30, 40, 50, 60];
  const row1 = [11, 22, 33, 44, 55, 66];
  const sub = (row: number[]) => row.map((v, i) => (i >= 3 ? v - row[i - 3] : v) & 0xff);
  const up = (row: number[], prev: number[]) => row.map((v, i) => (v - prev[i]) & 0xff);
  const avg = (row: number[], prev: number[]) => row.map((v, i) => (v - (((i >= 3 ? row[i - 3] : 0) + prev[i]) >> 1)) & 0xff);
  const paeth = (row: number[], prev: number[]) =>
    row.map((v, i) => {
      const a = i >= 3 ? row[i - 3] : 0, b = prev[i], c = i >= 3 ? prev[i - 3] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      return (v - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
    });
  const data = new Uint8Array([0, ...row0, 1, ...sub(row1), 2, ...up(row0, row1), 3, ...avg(row1, row0), 4, ...paeth(row0, row1)]);
  assert.deepEqual([...unpredictPng(data, 2, 3)], [...row0, ...row1, ...row0, ...row1, ...row0]);
});

test("filtros ASCII85 e ASCIIHex", () => {
  const text = (b: Uint8Array) => new TextDecoder().decode(b);
  // Exemplos clássicos do ASCII85 (Adobe)
  assert.equal(text(decodeAscii85(new TextEncoder().encode("<~87cURD]i,\"Ebo80~>"))), "Hello World!");
  assert.equal(text(decodeAscii85(new TextEncoder().encode("87cU\nRD]i,\"Ebo80~>"))), "Hello World!");
  assert.deepEqual([...decodeAscii85(new TextEncoder().encode("z~>"))], [0, 0, 0, 0]);
  assert.equal(text(decodeAscii85(new TextEncoder().encode("@:E_W~>"))), "abcd");
  assert.equal(text(decodeAscii85(new TextEncoder().encode("@:E^~>"))), "abc");
  assert.throws(() => decodeAscii85(new TextEncoder().encode("{{{~>")));
  assert.equal(text(decodeAsciiHex(new TextEncoder().encode("48 65 6c6C6f>"))), "Hello");
  assert.deepEqual([...decodeAsciiHex(new TextEncoder().encode("A>"))], [0xa0]);
});

test("cinza e RGB viram RGBA", () => {
  assert.deepEqual([...toRgba(new Uint8Array([5, 9]), 2, 1, 1)!], [5, 5, 5, 255, 9, 9, 9, 255]);
  assert.deepEqual([...toRgba(new Uint8Array([1, 2, 3]), 1, 1, 3)!], [1, 2, 3, 255]);
  assert.equal(toRgba(new Uint8Array([1, 2]), 1, 1, 3), null); // dados faltando
});

/** Codec falso: "comprime" para 50 bytes com metade do tamanho, e anota o que recebeu. */
function fakeCodec(seen: SourceImage[], size = 50): Codec {
  return async (image, maxSide) => {
    seen.push(image);
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
    return { bytes: new Uint8Array(size), width: Math.round(image.width * scale), height: Math.round(image.height * scale) };
  };
}

/** ASCII85 simples para montar o PDF de teste. */
function encodeA85(bytes: Uint8Array) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 4) {
    const chunk = [...bytes.slice(i, i + 4)];
    const n = chunk.length;
    while (chunk.length < 4) chunk.push(0);
    let v = ((chunk[0] << 24) | (chunk[1] << 16) | (chunk[2] << 8) | chunk[3]) >>> 0;
    const digits: string[] = [];
    for (let k = 0; k < 5; k++) { digits.unshift(String.fromCharCode((v % 85) + 33)); v = Math.floor(v / 85); }
    out += digits.slice(0, n + 1).join("");
  }
  return new TextEncoder().encode(out + "~>");
}

async function pdfWithImages() {
  const doc = await PDFDocument.create();
  const page = doc.addPage();
  const ctx = doc.context;
  const image = (contents: Uint8Array, extra: Record<string, unknown>) =>
    ctx.register(ctx.stream(contents, { Type: "XObject", Subtype: "Image", BitsPerComponent: 8, ...extra }));
  const refs = {
    // JPEG grande (o conteúdo não importa: o codec é falso)
    jpeg: image(new Uint8Array(200_000).fill(7), { Width: 3000, Height: 2000, ColorSpace: "DeviceRGB", Filter: "DCTDecode" }),
    // Pixels RGB em Flate
    flate: image(zlibSync(new Uint8Array(400 * 300 * 3).map((_, i) => i % 251)), { Width: 400, Height: 300, ColorSpace: "DeviceRGB", Filter: "FlateDecode" }),
    // ASCII85 + Flate (como o reportlab grava)
    a85: image(encodeA85(zlibSync(new Uint8Array(300 * 300).map((_, i) => i % 256))), { Width: 300, Height: 300, ColorSpace: "DeviceGray", Filter: ["ASCII85Decode", "FlateDecode"] }),
    // Pula: CMYK, máscara, pequena, cores invertidas
    cmyk: image(new Uint8Array(90_000), { Width: 500, Height: 500, ColorSpace: "DeviceCMYK", Filter: "DCTDecode" }),
    mask: image(new Uint8Array(90_000), { Width: 500, Height: 500, ImageMask: true, BitsPerComponent: 1 }),
    small: image(new Uint8Array(90_000), { Width: 100, Height: 100, ColorSpace: "DeviceRGB", Filter: "DCTDecode" }),
    inverted: image(new Uint8Array(90_000), { Width: 500, Height: 500, ColorSpace: "DeviceGray", Filter: "DCTDecode", Decode: [1, 0] }),
  };
  // Imagem com transparência: a principal é recomprimida, a máscara (SMask) não
  const smask = image(new Uint8Array(90_000), { Width: 500, Height: 500, ColorSpace: "DeviceGray", Filter: "DCTDecode" });
  const withAlpha = image(new Uint8Array(90_000), { Width: 500, Height: 500, ColorSpace: "DeviceRGB", Filter: "DCTDecode", SMask: smask });
  // Texto sem compressão
  const content = ctx.register(ctx.stream(new TextEncoder().encode("BT /F1 12 Tf 72 720 Td (Ola) Tj ET\n".repeat(200)), {}));
  page.node.set(PDFName.of("Contents"), content);
  return { bytes: await doc.save(), refs: { ...refs, smask, withAlpha, content } };
}

const streamAt = (doc: PDFDocument, ref: PDFRef) => doc.context.lookup(ref) as PDFRawStream;
const n = (s: PDFRawStream, key: string) => (s.dict.get(PDFName.of(key)) as PDFNumber | undefined)?.asNumber();
const name = (s: PDFRawStream, key: string) => String(s.dict.get(PDFName.of(key)));

test("recomprime só as imagens que dá, e compacta o texto", async () => {
  const { bytes, refs } = await pdfWithImages();
  const seen: SourceImage[] = [];
  const progress: number[] = [];
  const result = await compressPdf(bytes, "recomendada", fakeCodec(seen), (done) => progress.push(done));
  // O JPEG de 200 KB vira 50 bytes; as 5 imagens puladas (450 KB) continuam
  assert.ok(result.after < result.before - 190_000, `${result.before} -> ${result.after}`);
  assert.equal(result.images, 4);
  assert.deepEqual(seen.map((s) => [s.kind, s.width, s.height]), [["jpeg", 3000, 2000], ["pixels", 400, 300], ["pixels", 300, 300], ["jpeg", 500, 500]]);
  const gray = seen[2] as Extract<SourceImage, { kind: "pixels" }>;
  assert.deepEqual([...gray.rgba.slice(4, 12)], [1, 1, 1, 255, 2, 2, 2, 255]);
  const flate = seen[1] as Extract<SourceImage, { kind: "pixels" }>;
  assert.deepEqual([...flate.rgba.slice(0, 8)], [0, 1, 2, 255, 3, 4, 5, 255]);
  assert.deepEqual(progress, [1, 2, 3, 4, 5, 6, 7, 8]); // 9 imagens, menos a máscara de transparência

  const out = await PDFDocument.load(result.bytes);
  const jpeg = streamAt(out, refs.jpeg);
  assert.deepEqual([name(jpeg, "Filter"), n(jpeg, "Width"), n(jpeg, "Height"), jpeg.contents.length], ["/DCTDecode", 1600, 1067, 50]);
  const fl = streamAt(out, refs.flate);
  assert.deepEqual([name(fl, "Filter"), name(fl, "ColorSpace"), n(fl, "Width")], ["/DCTDecode", "/DeviceRGB", 400]);
  for (const key of ["cmyk", "mask", "small", "inverted", "smask"] as const) {
    assert.equal(streamAt(out, refs[key]).contents.length, 90_000, key);
  }
  assert.equal(name(streamAt(out, refs.a85), "Filter"), "/DCTDecode");
  const alpha = streamAt(out, refs.withAlpha);
  assert.equal(alpha.contents.length, 50);
  assert.ok(alpha.dict.get(PDFName.of("SMask")) instanceof PDFRef, "mantém a transparência");
  assert.equal(name(streamAt(out, refs.content), "Filter"), "/FlateDecode");
});

test("nível forte reduz mais os pixels", async () => {
  const { bytes } = await pdfWithImages();
  const seen: SourceImage[] = [];
  const result = await compressPdf(bytes, "forte", fakeCodec(seen));
  const out = await PDFDocument.load(result.bytes);
  const widths = out.context
    .enumerateIndirectObjects()
    .map(([, o]) => o)
    .filter((o): o is PDFRawStream => o instanceof PDFRawStream && String(o.dict.get(PDFName.of("Subtype"))) === "/Image" && o.contents.length === 50)
    .map((o) => n(o, "Width"));
  assert.ok(widths.includes(1100), String(widths));
});

test("se nada ficar pelo menos 2% menor, devolve o original intacto", async () => {
  const doc = await PDFDocument.create();
  doc.addPage().drawText("Só texto");
  const original = await doc.save({ useObjectStreams: true });
  const result = await compressPdf(original, "recomendada", fakeCodec([], 10_000_000));
  assert.equal(result.bytes, original);
  assert.equal(result.after, result.before);
});

test("imagem que o codec não abre fica como estava", async () => {
  const { bytes, refs } = await pdfWithImages();
  const result = await compressPdf(bytes, "leve", async () => {
    throw new Error("não abre");
  });
  const out = await PDFDocument.load(result.bytes);
  assert.equal(streamAt(out, refs.jpeg).contents.length, 200_000);
  assert.equal(result.images, 0);
});

test("PDF quebrado dá erro claro", async () => {
  await assert.rejects(compressPdf(new TextEncoder().encode("não é pdf"), "leve", fakeCodec([])), /Não foi possível ler o PDF/);
  await assert.rejects(compressPdf(new TextEncoder().encode("%PDF-1.4 lixo"), "leve", fakeCodec([])), /Não foi possível ler o PDF/);
});

