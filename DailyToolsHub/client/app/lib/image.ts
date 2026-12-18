/**
 * Conversão, compressão e redimensionamento de imagens no próprio navegador (canvas).
 * As imagens nunca saem do aparelho do usuário.
 *
 * As funções de cálculo (sem "Browser" no nome) não usam o navegador e têm testes em tests/image.test.ts.
 */

export type OutputFormat = "jpeg" | "png" | "webp";

export const FORMATS: Record<OutputFormat, { mime: string; ext: string; label: string; lossy: boolean }> = {
  jpeg: { mime: "image/jpeg", ext: "jpg", label: "JPG", lossy: true },
  png: { mime: "image/png", ext: "png", label: "PNG", lossy: false },
  webp: { mime: "image/webp", ext: "webp", label: "WEBP", lossy: true },
};

/** Maior área de canvas que o Safari do iPhone aceita (4096 x 4096). Acima disso a imagem é reduzida. */
export const MAX_PIXELS = 16_777_216;

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif|tiff?|ico)$/i;

export function isImageFile(file: { type: string; name: string }) {
  return file.type.startsWith("image/") || IMAGE_EXT.test(file.name);
}

/** Formato do arquivo de entrada, quando é um dos três que sabemos gerar. */
export function formatOf(file: { type: string; name: string }): OutputFormat | null {
  const type = file.type.toLowerCase();
  if (type === "image/jpeg" || /\.jpe?g$/i.test(file.name)) return "jpeg";
  if (type === "image/png" || /\.png$/i.test(file.name)) return "png";
  if (type === "image/webp" || /\.webp$/i.test(file.name)) return "webp";
  return null;
}

/** Marcas de arquivo HEIF/HEIC (bytes 4 a 11: "ftyp" + marca). Fotos do iPhone usam "heic". */
const HEIF_BRANDS = ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"];

/** Confere pelo conteúdo se é HEIC/HEIF (há arquivos com extensão errada). */
export function isHeicBytes(head: Uint8Array) {
  if (head.length < 12) return false;
  const text = String.fromCharCode(...head.subarray(4, 12));
  return text.startsWith("ftyp") && HEIF_BRANDS.includes(text.slice(4));
}

export function looksLikeHeic(file: { type: string; name: string }) {
  return /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

/** "foto.final.PNG" + "jpg" + "-comprimida" => "foto.final-comprimida.jpg" */
export function outputName(name: string, ext: string, suffix = "") {
  const base = name.replace(/\.[^./\\]+$/, "") || "imagem";
  return `${base}${suffix}.${ext}`;
}

/** Reduz proporcionalmente até caber em maxPixels. Nunca aumenta. */
export function limitPixels(width: number, height: number, maxPixels = MAX_PIXELS) {
  if (width * height <= maxPixels) return { width, height, limited: false };
  const scale = Math.sqrt(maxPixels / (width * height));
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
    limited: true,
  };
}

/** Reduz proporcionalmente até caber na largura/altura máximas (0 = sem limite). Nunca aumenta. */
export function fitWithin(width: number, height: number, maxWidth: number, maxHeight = 0) {
  let scale = 1;
  if (maxWidth > 0 && width > maxWidth) scale = Math.min(scale, maxWidth / width);
  if (maxHeight > 0 && height > maxHeight) scale = Math.min(scale, maxHeight / height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export type ResizeSpec =
  | { mode: "percent"; percent: number }
  | { mode: "pixels"; width?: number; height?: number; keepRatio: boolean };

/** Novo tamanho conforme a escolha do usuário. Lança erro com mensagem amigável se faltar informação. */
export function resizeDims(width: number, height: number, spec: ResizeSpec) {
  if (spec.mode === "percent") {
    if (!(spec.percent > 0)) throw new Error("Informe uma porcentagem maior que zero.");
    const scale = spec.percent / 100;
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
  }
  const w = spec.width && spec.width > 0 ? spec.width : 0;
  const h = spec.height && spec.height > 0 ? spec.height : 0;
  if (!w && !h) throw new Error("Informe a largura, a altura ou as duas.");
  if (!spec.keepRatio) return { width: Math.round(w || width), height: Math.round(h || height) };
  if (w && h) {
    // As duas informadas com proporção mantida: cabe dentro do retângulo pedido
    const scale = Math.min(w / width, h / height);
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
  }
  if (w) return { width: Math.round(w), height: Math.max(1, Math.round((height * w) / width)) };
  return { width: Math.max(1, Math.round((width * h) / height)), height: Math.round(h) };
}

/** Variação de tamanho em %, negativa quando diminuiu: (1000 -> 250) => -75 */
export function sizeChange(before: number, after: number) {
  if (before <= 0) return 0;
  return Math.round(((after - before) / before) * 100);
}

// ----------------------------------------------------------------------------- Navegador

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

/** Abre a imagem respeitando a rotação gravada pela câmera (EXIF). HEIC usa o leitor libheif se o navegador não abrir. */
export async function decodeImageBrowser(file: File): Promise<Decoded> {
  const heic = looksLikeHeic(file) || isHeicBytes(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (heic) {
    try {
      return await decodeNative(file); // o Safari abre HEIC sozinho, e mais rápido
    } catch {
      return decodeHeicBrowser(file);
    }
  }
  return decodeNative(file);
}

async function decodeNative(file: File): Promise<Decoded> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch {
    // Alguns navegadores só abrem certos formatos (ex.: HEIC no Safari) pela tag <img>
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
    } catch {
      URL.revokeObjectURL(url);
      throw new Error(
        `Não foi possível abrir "${file.name}". O arquivo pode estar corrompido ou o formato não é aceito por este navegador.`,
      );
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  }
}

type LibHeif = { HeifDecoder: new () => { decode(data: Uint8Array): HeifImage[] } };
type HeifImage = {
  get_width(): number;
  get_height(): number;
  is_primary(): boolean;
  display(target: ImageData, done: (result: ImageData | null) => void): void;
  free(): void;
};
let libheif: Promise<LibHeif> | null = null;

/** Carrega o leitor de HEIC (libheif em WebAssembly, ~0,7 MB) só quando aparece a primeira foto HEIC. */
export function loadHeifBrowser() {
  libheif ??= import("libheif-js/libheif-wasm/libheif-bundle.mjs")
    .then(async (mod: any) => (await mod.default()) as LibHeif)
    .catch((err) => {
      libheif = null;
      throw err;
    });
  return libheif;
}

async function decodeHeicBrowser(file: File): Promise<Decoded> {
  let lib: LibHeif;
  try {
    lib = await loadHeifBrowser();
  } catch {
    throw new Error("Não foi possível carregar o leitor de HEIC. Confira a internet e tente de novo.");
  }
  const images = new lib.HeifDecoder().decode(new Uint8Array(await file.arrayBuffer()));
  if (!images.length) throw new Error(`"${file.name}" não é uma imagem HEIC válida ou está corrompida.`);
  const image = images.find((i) => i.is_primary()) ?? images[0];
  try {
    const width = image.get_width();
    const height = image.get_height();
    const limit = limitPixels(width, height, MAX_PIXELS * 4);
    if (limit.limited) throw new Error(`"${file.name}" é grande demais para converter no navegador.`);
    const { canvas, ctx } = makeCanvas(width, height);
    const target = ctx.createImageData(width, height);
    const pixels = await new Promise<ImageData>((resolve, reject) =>
      image.display(target, (result) => (result ? resolve(result) : reject(new Error(`Não foi possível ler "${file.name}".`)))),
    );
    ctx.putImageData(pixels, 0, 0);
    return { source: canvas, width, height, close: () => {} };
  } finally {
    images.forEach((i) => i.free());
  }
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu processar a imagem. Tente uma imagem menor.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

/** Desenha no tamanho final. Reduções grandes são feitas em etapas de 50%, o que evita serrilhado. */
function drawScaled(image: Decoded, width: number, height: number) {
  let source: CanvasImageSource = image.source;
  let w = image.width;
  let h = image.height;
  while (w / 2 >= width && h / 2 >= height) {
    const half = makeCanvas(Math.max(width, Math.round(w / 2)), Math.max(height, Math.round(h / 2)));
    half.ctx.drawImage(source, 0, 0, half.canvas.width, half.canvas.height);
    source = half.canvas;
    w = half.canvas.width;
    h = half.canvas.height;
  }
  const out = makeCanvas(width, height);
  out.ctx.drawImage(source, 0, 0, width, height);
  return out;
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível gerar a imagem. Tente uma imagem menor."))),
      mime,
      quality,
    ),
  );
}

let webpSupport: boolean | null = null;
/** O Safari antigo não gera WEBP (devolve PNG no lugar). */
export function canEncodeWebpBrowser() {
  if (webpSupport === null) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    webpSupport = canvas.toDataURL("image/webp").startsWith("data:image/webp");
  }
  return webpSupport;
}

/** Confere numa cópia pequena se a imagem tem algum pixel transparente. */
export function hasTransparencyBrowser(image: Decoded) {
  const { width, height } = fitWithin(image.width, image.height, 256, 256);
  const { ctx } = makeCanvas(width, height);
  ctx.drawImage(image.source, 0, 0, width, height);
  const data = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

export type RenderOptions = {
  format: OutputFormat;
  /** 0 a 1, usado em JPG e WEBP */
  quality?: number;
  /** Tamanho final; sem isso mantém o original */
  width?: number;
  height?: number;
};

export type RenderResult = { blob: Blob; width: number; height: number; limited: boolean };

export async function renderImageBrowser(image: Decoded, options: RenderOptions): Promise<RenderResult> {
  const fmt = FORMATS[options.format];
  if (options.format === "webp" && !canEncodeWebpBrowser()) {
    throw new Error("Este navegador não consegue gerar WEBP. Use o Chrome, o Edge ou o Firefox, ou escolha JPG ou PNG.");
  }
  const target = limitPixels(options.width ?? image.width, options.height ?? image.height);
  const { canvas } = drawScaledWithBackground(image, target.width, target.height, options.format === "jpeg");
  const blob = await canvasToBlob(canvas, fmt.mime, fmt.lossy ? options.quality ?? 0.92 : undefined);
  return { blob, width: target.width, height: target.height, limited: target.limited };
}

/** JPG não tem transparência: o fundo transparente vira branco (e não preto). */
function drawScaledWithBackground(image: Decoded, width: number, height: number, whiteBackground: boolean) {
  const drawn = drawScaled(image, width, height);
  if (!whiteBackground) return drawn;
  const out = makeCanvas(width, height);
  out.ctx.fillStyle = "#ffffff";
  out.ctx.fillRect(0, 0, width, height);
  out.ctx.drawImage(drawn.canvas, 0, 0);
  return out;
}

/** Junta vários arquivos num .zip (sem recomprimir: imagens já são comprimidas). */
export async function zipBlobs(files: { name: string; blob: Blob }[]) {
  const { zip } = await import("fflate");
  const entries: Record<string, [Uint8Array, { level: 0 }]> = {};
  const used = new Set<string>();
  for (const file of files) {
    let name = file.name;
    for (let n = 2; used.has(name.toLowerCase()); n++) name = file.name.replace(/(\.[^.]+)?$/, `-${n}$1`);
    used.add(name.toLowerCase());
    entries[name] = [new Uint8Array(await file.blob.arrayBuffer()), { level: 0 }];
  }
  const bytes = await new Promise<Uint8Array>((resolve, reject) =>
    zip(entries, (err, data) => (err ? reject(err) : resolve(data))),
  );
  return new Blob([bytes as BlobPart], { type: "application/zip" });
}
