/**
 * Comprimir PDF no navegador: recomprime as fotos de dentro do PDF em JPEG (menores e, se preciso, com menos
 * pixels) e compacta o texto que estiver sem compressão. O arquivo não sai do aparelho.
 *
 * A parte que mexe no PDF (pdf-lib) fica aqui; quem decodifica e gera o JPEG é o "codec", que no navegador usa
 * canvas (veja browserCodec) e nos testes é falso.
 */
import type { PDFContext, PDFDict, PDFDocument, PDFObject, PDFRawStream as RawStream, PDFRef as Ref } from "pdf-lib";

/** O pdf-lib é carregado sob demanda, como em lib/pdf.ts. */
const loadPdfLib = () => import("pdf-lib");

export type CompressionLevel = "leve" | "recomendada" | "forte";

/** nível -> maior lado da imagem em pixels e qualidade do JPEG (os mesmos valores que o servidor usava). */
export const COMPRESSION_LEVELS: Record<CompressionLevel, { maxSide: number; quality: number }> = {
  leve: { maxSide: 2200, quality: 0.8 },
  recomendada: { maxSide: 1600, quality: 0.65 },
  forte: { maxSide: 1100, quality: 0.45 },
};

/** Imagens pequenas (ícones, logos) não valem a pena. */
export const MIN_IMAGE_PIXELS = 200 * 200;

/** Ganho menor que isso (ex.: só reorganizar o arquivo) não vale um download: conta como "já otimizado". */
export const MIN_SAVING = 0.02;

/** Imagem pronta para recomprimir: um JPEG como está no PDF, ou os pixels já abertos (RGBA). */
export type SourceImage =
  | { kind: "jpeg"; bytes: Uint8Array; width: number; height: number }
  | { kind: "pixels"; rgba: Uint8ClampedArray; width: number; height: number };

export type Codec = (image: SourceImage, maxSide: number, quality: number) => Promise<{ bytes: Uint8Array; width: number; height: number }>;

// ---------------------------------------------------------------------------- Decodificar imagens do PDF

/** Desfaz o "preditor PNG" que muitos PDFs usam antes do Flate (uma linha de pixels por vez). */
export function unpredictPng(data: Uint8Array, columns: number, bytesPerPixel: number): Uint8Array {
  const rowBytes = columns * bytesPerPixel;
  const rows = Math.floor(data.length / (rowBytes + 1));
  const out = new Uint8Array(rows * rowBytes);
  for (let r = 0; r < rows; r++) {
    const type = data[r * (rowBytes + 1)];
    const src = r * (rowBytes + 1) + 1;
    const dst = r * rowBytes;
    for (let i = 0; i < rowBytes; i++) {
      const raw = data[src + i];
      const left = i >= bytesPerPixel ? out[dst + i - bytesPerPixel] : 0;
      const up = r > 0 ? out[dst - rowBytes + i] : 0;
      const upLeft = r > 0 && i >= bytesPerPixel ? out[dst - rowBytes + i - bytesPerPixel] : 0;
      let value: number;
      switch (type) {
        case 1: value = raw + left; break;
        case 2: value = raw + up; break;
        case 3: value = raw + ((left + up) >> 1); break;
        case 4: {
          const p = left + up - upLeft;
          const pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upLeft);
          value = raw + (pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft);
          break;
        }
        default: value = raw;
      }
      out[dst + i] = value & 0xff;
    }
  }
  return out;
}

/** Filtro ASCII85 (texto -> bytes), usado por exemplo pelo reportlab antes do Flate. */
export function decodeAscii85(input: Uint8Array): Uint8Array {
  const out: number[] = [];
  let group: number[] = [];
  let start = 0;
  if (input[0] === 0x3c && input[1] === 0x7e) start = 2; // "<~"
  const flush = (chars: number[]) => {
    const padded = [...chars, ...Array(5 - chars.length).fill(84)]; // completa com "u"
    let value = 0;
    for (const c of padded) value = value * 85 + c;
    const bytes = [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
    out.push(...bytes.slice(0, chars.length - 1));
  };
  for (let i = start; i < input.length; i++) {
    const c = input[i];
    if (c === 0x7e) break; // "~>" termina
    if (c <= 0x20) continue; // espaços e quebras de linha
    if (c === 0x7a && group.length === 0) {
      out.push(0, 0, 0, 0); // "z" = quatro zeros
      continue;
    }
    if (c < 0x21 || c > 0x75) throw new Error("ASCII85 inválido");
    group.push(c - 0x21);
    if (group.length === 5) {
      flush(group);
      group = [];
    }
  }
  if (group.length === 1) throw new Error("ASCII85 inválido");
  if (group.length) flush(group);
  return new Uint8Array(out);
}

/** Filtro ASCIIHex ("48656c6c6f>" -> bytes). */
export function decodeAsciiHex(input: Uint8Array): Uint8Array {
  const digits: number[] = [];
  for (const c of input) {
    if (c === 0x3e) break; // ">" termina
    const ch = String.fromCharCode(c);
    if (/\s/.test(ch)) continue;
    const v = parseInt(ch, 16);
    if (Number.isNaN(v)) throw new Error("ASCIIHex inválido");
    digits.push(v);
  }
  if (digits.length % 2) digits.push(0);
  const out = new Uint8Array(digits.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = digits[2 * i] * 16 + digits[2 * i + 1];
  return out;
}

/** Cinza (1 canal) ou RGB (3 canais) para RGBA, que é o que o canvas usa. */
export function toRgba(data: Uint8Array, width: number, height: number, channels: 1 | 3): Uint8ClampedArray | null {
  const pixels = width * height;
  if (data.length < pixels * channels) return null;
  const out = new Uint8ClampedArray(pixels * 4);
  for (let i = 0; i < pixels; i++) {
    const s = i * channels;
    out[i * 4] = data[s];
    out[i * 4 + 1] = channels === 3 ? data[s + 1] : data[s];
    out[i * 4 + 2] = channels === 3 ? data[s + 2] : data[s];
    out[i * 4 + 3] = 255;
  }
  return out;
}

type Lib = Awaited<ReturnType<typeof loadPdfLib>>;

/** Nome de um valor do PDF ("/DCTDecode" -> "DCTDecode"), ou null. */
function nameOf(lib: Lib, value: PDFObject | undefined): string | null {
  return value instanceof lib.PDFName ? value.decodeText() : null;
}

/** Quantos canais a cor da imagem tem: 1 (cinza) ou 3 (RGB). Outros (CMYK, paleta, Lab...) ficam de fora. */
function channelsOf(lib: Lib, context: PDFContext, value: PDFObject | undefined): 1 | 3 | null {
  const resolved = value instanceof lib.PDFRef ? context.lookup(value) : value;
  const name = nameOf(lib, resolved);
  if (name === "DeviceGray" || name === "CalGray") return 1;
  if (name === "DeviceRGB" || name === "CalRGB") return 3;
  if (resolved instanceof lib.PDFArray && nameOf(lib, resolved.get(0)) === "ICCBased") {
    const profile = context.lookup(resolved.get(1));
    const n = profile instanceof lib.PDFRawStream ? profile.dict.get(lib.PDFName.of("N")) : undefined;
    const count = n instanceof lib.PDFNumber ? n.asNumber() : 0;
    return count === 1 ? 1 : count === 3 ? 3 : null;
  }
  return null;
}

const num = (lib: Lib, dict: PDFDict, key: string) => {
  const v = dict.get(lib.PDFName.of(key));
  return v instanceof lib.PDFNumber ? v.asNumber() : undefined;
};

/** Lê a imagem do PDF, se for de um tipo que dá para recomprimir sem mudar a aparência. */
export async function readImage(lib: Lib, context: PDFContext, stream: RawStream): Promise<SourceImage | null> {
  const { dict } = stream;
  const width = num(lib, dict, "Width") ?? 0;
  const height = num(lib, dict, "Height") ?? 0;
  if (width * height < MIN_IMAGE_PIXELS) return null;
  const mask = dict.get(lib.PDFName.of("ImageMask"));
  if (mask instanceof lib.PDFBool && mask.asBoolean()) return null; // máscara (P&B)
  if ((num(lib, dict, "BitsPerComponent") ?? 8) !== 8) return null; // 1 bit (texto escaneado P&B) já é compacto
  if (dict.has(lib.PDFName.of("Decode"))) return null; // cores invertidas/remapeadas: não arrisca
  const channels = channelsOf(lib, context, dict.get(lib.PDFName.of("ColorSpace")));
  if (!channels) return null;

  const filterValue = dict.get(lib.PDFName.of("Filter"));
  const filters = filterValue instanceof lib.PDFArray ? filterValue.asArray().map((f) => nameOf(lib, f)) : filterValue ? [nameOf(lib, filterValue)] : [];
  const parmsValue = dict.lookup(lib.PDFName.of("DecodeParms"));
  const parmsAt = (i: number) => {
    const v = parmsValue instanceof lib.PDFArray ? context.lookup(parmsValue.get(i)) : parmsValue;
    return v instanceof lib.PDFDict ? v : undefined;
  };

  // Os filtros são aplicados em ordem (ex.: reportlab usa ASCII85 e depois Flate)
  let data = stream.contents;
  for (const [i, filter] of filters.entries()) {
    try {
      if (filter === "ASCII85Decode" || filter === "A85") data = decodeAscii85(data);
      else if (filter === "ASCIIHexDecode" || filter === "AHx") data = decodeAsciiHex(data);
      else if (filter === "DCTDecode" || filter === "DCT") {
        return i === filters.length - 1 ? { kind: "jpeg", bytes: data, width, height } : null;
      } else if (filter === "FlateDecode" || filter === "Fl") {
        const { unzlibSync, inflateSync } = await import("fflate");
        try {
          data = unzlibSync(data);
        } catch {
          data = inflateSync(data);
        }
        const parms = parmsAt(i);
        const predictor = parms ? num(lib, parms, "Predictor") ?? 1 : 1;
        if (predictor >= 10) {
          if ((num(lib, parms!, "Colors") ?? 1) !== channels || (num(lib, parms!, "BitsPerComponent") ?? 8) !== 8) return null;
          data = unpredictPng(data, num(lib, parms!, "Columns") ?? width, channels);
        } else if (predictor !== 1) return null; // preditor TIFF: raro
      } else return null; // JPEG 2000, CCITT, JBIG2, LZW...
    } catch {
      return null; // dados que não abrem: a imagem fica como está
    }
  }

  const rgba = toRgba(data, width, height, channels);
  return rgba ? { kind: "pixels", rgba, width, height } : null;
}

// ---------------------------------------------------------------------------- Comprimir

export type CompressResult = { bytes: Uint8Array; before: number; after: number; images: number };

/**
 * Recomprime as imagens e devolve o PDF menor. Se não ficar pelo menos 2% menor, devolve o original intacto
 * (bytes === entrada), e quem chama mostra que o PDF já estava otimizado.
 */
export async function compressPdf(
  original: Uint8Array,
  level: CompressionLevel,
  codec: Codec,
  onProgress?: (done: number, total: number) => void,
): Promise<CompressResult> {
  const lib = await loadPdfLib();
  let doc: PDFDocument;
  try {
    doc = await lib.PDFDocument.load(original, { updateMetadata: false });
  } catch (err: any) {
    if (/encrypt/i.test(String(err?.message ?? err))) throw new Error("O PDF está protegido por senha. Remova a senha antes de comprimir.");
    throw new Error("Não foi possível ler o PDF. Ele pode estar corrompido.");
  }
  // O pdf-lib é tolerante: um arquivo quebrado pode "abrir" sem nenhuma página, ou quebrar só ao contá-las
  let pages = 0;
  try {
    pages = doc.getPageCount();
  } catch {
    /* fica 0 */
  }
  if (pages === 0) throw new Error("Não foi possível ler o PDF. Ele pode estar corrompido.");
  const { maxSide, quality } = COMPRESSION_LEVELS[level] ?? COMPRESSION_LEVELS.recomendada;
  const { context } = doc;
  const { PDFName, PDFRawStream, PDFRef, PDFNumber } = lib;

  const streams = context.enumerateIndirectObjects().filter(([, obj]) => obj instanceof PDFRawStream) as [Ref, RawStream][];
  const isImage = (s: RawStream) => nameOf(lib, s.dict.get(PDFName.of("Subtype"))) === "Image";
  // Máscaras de transparência (SMask) ficam como estão: são tratadas junto com a imagem principal
  const masks = new Set(streams.flatMap(([, s]) => (isImage(s) && s.dict.get(PDFName.of("SMask")) instanceof PDFRef ? [String(s.dict.get(PDFName.of("SMask")))] : [])));
  const images = streams.filter(([ref, s]) => isImage(s) && !masks.has(String(ref)));

  let replaced = 0;
  for (const [index, [ref, stream]] of images.entries()) {
    const source = await readImage(lib, context, stream);
    if (source) {
      try {
        const out = await codec(source, maxSide, quality);
        if (out.bytes.length < stream.contents.length) {
          const dict = stream.dict.clone(context);
          for (const key of ["DecodeParms", "Decode", "Length"]) dict.delete(PDFName.of(key));
          dict.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
          dict.set(PDFName.of("Width"), PDFNumber.of(out.width));
          dict.set(PDFName.of("Height"), PDFNumber.of(out.height));
          dict.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
          dict.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
          context.assign(ref, PDFRawStream.of(dict, out.bytes));
          replaced++;
        }
      } catch {
        /* imagem que o navegador não abre: fica como estava */
      }
    }
    onProgress?.(index + 1, images.length);
  }

  // Texto e desenhos sem compressão (alguns geradores de PDF não comprimem)
  const { zlibSync } = await import("fflate");
  for (const [ref, stream] of streams) {
    if (isImage(stream) || stream.dict.has(PDFName.of("Filter")) || stream.contents.length < 1024) continue;
    const packed = zlibSync(stream.contents, { level: 9 });
    if (packed.length >= stream.contents.length) continue;
    const dict = stream.dict.clone(context);
    dict.delete(PDFName.of("Length"));
    dict.set(PDFName.of("Filter"), PDFName.of("FlateDecode"));
    context.assign(ref, PDFRawStream.of(dict, packed));
  }

  const bytes = await doc.save({ useObjectStreams: true });
  if (bytes.length > original.length * (1 - MIN_SAVING)) return { bytes: original, before: original.length, after: original.length, images: 0 };
  return { bytes, before: original.length, after: bytes.length, images: replaced };
}

// ---------------------------------------------------------------------------- Navegador

/** Abre a imagem, reduz para caber em maxSide e gera o JPEG, tudo com canvas. */
export const browserCodec: Codec = async (image, maxSide, quality) => {
  const bitmap =
    image.kind === "jpeg"
      ? await createImageBitmap(new Blob([image.bytes as BlobPart], { type: "image/jpeg" }), { imageOrientation: "none" })
      : await createImageBitmap(new ImageData(image.rgba as Uint8ClampedArray<ArrayBuffer>, image.width, image.height));
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    canvas.width = canvas.height = 0; // libera a memória do canvas logo
    if (!blob) throw new Error("JPEG");
    return { bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
  } finally {
    bitmap.close();
  }
};

export async function compressPdfFile(file: File, level: CompressionLevel, onProgress?: (done: number, total: number) => void) {
  return compressPdf(new Uint8Array(await file.arrayBuffer()), level, browserCodec, onProgress);
}
