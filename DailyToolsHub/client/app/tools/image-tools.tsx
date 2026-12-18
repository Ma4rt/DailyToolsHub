import { useEffect, useRef, useState, type ReactNode } from "react";
import { saveBlob } from "../lib/api";
import { formatBytes } from "../lib/pdf";
import {
  canEncodeWebpBrowser,
  decodeImageBrowser,
  fitWithin,
  FORMATS,
  formatOf,
  hasTransparencyBrowser,
  isImageFile,
  looksLikeHeic,
  outputName,
  renderImageBrowser,
  resizeDims,
  sizeChange,
  zipBlobs,
  type OutputFormat,
  type ResizeSpec,
} from "../lib/image";
import { inputClass } from "../components/ui";

const button =
  "w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg font-semibold";

type Output = { blob: Blob; name: string; width: number; height: number; note?: string };
type Result = { id: number; source: File; output?: Output; url?: string; error?: string };
let nextId = 1;

function ImagePicker({ onFiles }: { onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const pick = (list: FileList | null) => {
    const files = Array.from(list ?? []).filter(isImageFile);
    if (files.length) onFiles(files);
  };
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        pick(e.dataTransfer.files);
      }}
      className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
        dragging ? "border-blue-500 bg-blue-50" : "border-gray-300"
      }`}
    >
      <input
        ref={input}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        className="hidden"
        data-testid="image-input"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="inline-flex items-center gap-2 bg-gray-900 text-white px-5 py-2.5 rounded-lg hover:bg-gray-700"
      >
        📂 Escolher imagens
      </button>
      <p className="text-sm text-gray-500 mt-2">ou arraste as imagens para cá (uma ou várias)</p>
    </div>
  );
}

/**
 * Lista de imagens + botão de processar + resultados com download individual ou em .zip.
 * Quando as opções mudam (optionsKey), os resultados antigos são descartados.
 */
function ImageBatch({
  actionLabel,
  zipName,
  optionsKey,
  options,
  process,
  validate,
}: {
  actionLabel: string;
  zipName: string;
  optionsKey: string;
  options: ReactNode;
  process: (file: File) => Promise<Output>;
  /** Confere as opções antes de começar; devolve a mensagem de erro ou null */
  validate?: () => string | null;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const urls = useRef<string[]>([]);

  const clearResults = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
    setResults([]);
  };
  useEffect(() => clearResults, []);
  useEffect(() => {
    setError(null);
    if (!busy) clearResults();
  }, [optionsKey]);

  const add = (picked: File[]) => {
    clearResults();
    setFiles((prev) => [...prev, ...picked]);
  };

  const run = async () => {
    clearResults();
    const problem = validate?.() ?? null;
    setError(problem);
    if (problem) return;
    setBusy(true);
    const done: Result[] = [];
    for (let i = 0; i < files.length; i++) {
      setProgress(i + 1);
      const source = files[i];
      try {
        const output = await process(source);
        const url = URL.createObjectURL(output.blob);
        urls.current.push(url);
        done.push({ id: nextId++, source, output, url });
      } catch (err: any) {
        done.push({ id: nextId++, source, error: err?.message || "Não foi possível processar esta imagem." });
      }
      setResults([...done]);
    }
    setBusy(false);
    // Uma imagem só: baixa direto, como nas outras ferramentas
    if (files.length === 1 && done[0]?.output) saveBlob(done[0].output.blob, done[0].output.name);
  };

  const ok = results.filter((r) => r.output);
  const downloadZip = async () => {
    const zip = await zipBlobs(ok.map((r) => ({ name: r.output!.name, blob: r.output!.blob })));
    saveBlob(zip, zipName);
  };

  return (
    <div className="space-y-5">
      <ImagePicker onFiles={add} />

      {files.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-700">
              {files.length} {files.length === 1 ? "imagem selecionada" : "imagens selecionadas"}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                clearResults();
                setFiles([]);
              }}
              className="text-sm text-red-600 hover:underline disabled:opacity-50"
            >
              Limpar
            </button>
          </div>
          {results.length === 0 && (
            <ul className="text-sm text-gray-600 space-y-1 max-h-40 overflow-y-auto">
              {files.map((f, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className="truncate">{f.name}</span>
                  <span className="shrink-0 text-gray-400">{formatBytes(f.size)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {options}

      <button type="button" className={button} disabled={busy || files.length === 0} onClick={run}>
        {busy ? `⏳ Processando ${progress} de ${files.length}...` : actionLabel}
      </button>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 flex gap-2">
          <span aria-hidden>❌</span>
          <span>{error}</span>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-3" data-testid="image-results">
          {results.map((r) => (
            <ResultRow key={r.id} result={r} />
          ))}
          {!busy && ok.length > 1 && (
            <button
              type="button"
              onClick={downloadZip}
              className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 font-semibold"
            >
              📦 Baixar todas ({ok.length}) em .zip
            </button>
          )}
        </div>
      )}

      <p className="text-xs text-gray-500 text-center">
        🔒 Processado no seu navegador: suas imagens não são enviadas para nenhum servidor.
      </p>
    </div>
  );
}

function ResultRow({ result }: { result: Result }) {
  if (result.error || !result.output) {
    return (
      <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
        ❌ <strong>{result.source.name}</strong>: {result.error}
      </div>
    );
  }
  const { output, source } = result;
  const change = sizeChange(source.size, output.blob.size);
  return (
    <div className="flex items-center gap-3 border border-gray-200 rounded-lg p-3">
      <img src={result.url} alt="" className="w-14 h-14 object-cover rounded bg-gray-100 shrink-0" />
      <div className="flex-1 min-w-0 text-sm">
        <p className="font-medium text-gray-900 truncate">{output.name}</p>
        <p className="text-gray-600">
          {formatBytes(source.size)} → <strong>{formatBytes(output.blob.size)}</strong>
          {change !== 0 && (
            <span className={change < 0 ? "text-green-700" : "text-amber-700"}>
              {" "}
              ({change > 0 ? "+" : ""}
              {change}%)
            </span>
          )}{" "}
          · {output.width}×{output.height} px
        </p>
        {output.note && <p className="text-xs text-gray-500 mt-0.5">{output.note}</p>}
      </div>
      <button
        type="button"
        onClick={() => saveBlob(output.blob, output.name)}
        className="shrink-0 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700"
      >
        Baixar
      </button>
    </div>
  );
}

function useWebpSupport() {
  // Só dá para testar no navegador (a página é pré-gerada no build)
  const [ok, setOk] = useState(true);
  useEffect(() => setOk(canEncodeWebpBrowser()), []);
  return ok;
}

function QualitySlider({ value, onChange, hint }: { value: number; onChange: (v: number) => void; hint: string }) {
  return (
    <div>
      <label htmlFor="quality" className="flex justify-between text-sm font-medium text-gray-700 mb-1">
        <span>Qualidade</span>
        <span>{value}%</span>
      </label>
      <input
        id="quality"
        type="range"
        min={30}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-blue-600"
      />
      <p className="text-xs text-gray-500 mt-1">{hint}</p>
    </div>
  );
}

const LIMITED_NOTE = "A imagem era grande demais para o navegador e foi reduzida para até 16 megapixels.";

async function withImage<T>(file: File, fn: (img: Awaited<ReturnType<typeof decodeImageBrowser>>) => Promise<T>) {
  const img = await decodeImageBrowser(file);
  try {
    return await fn(img);
  } finally {
    img.close();
  }
}

// ---------------------------------------------------------------------------- Converter

export function ImageConverter({ heicPage = false }: { heicPage?: boolean }) {
  const webpOk = useWebpSupport();
  const [format, setFormat] = useState<OutputFormat>("jpeg");
  const [quality, setQuality] = useState(90);
  const lossy = FORMATS[format].lossy;

  const process = (file: File) =>
    withImage(file, async (img) => {
      const r = await renderImageBrowser(img, { format, quality: quality / 100 });
      return {
        blob: r.blob,
        name: outputName(file.name, FORMATS[format].ext),
        width: r.width,
        height: r.height,
        note: r.limited ? LIMITED_NOTE : undefined,
      };
    });

  const options = (
    <div className="space-y-4">
      {heicPage && (
        <p className="text-sm text-gray-600 bg-blue-50 border border-blue-100 rounded-lg p-3">
          📱 Escolha as fotos .HEIC do iPhone. Na primeira conversão o site carrega o leitor de HEIC (cerca de 0,7 MB); as
          próximas são mais rápidas.
        </p>
      )}
      <fieldset>
        <legend className="block text-sm font-medium text-gray-700 mb-2">Converter para</legend>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(FORMATS) as OutputFormat[]).map((key) => {
            const disabled = key === "webp" && !webpOk;
            return (
              <label
                key={key}
                className={`text-center border rounded-lg py-2.5 cursor-pointer font-semibold ${
                  format === key ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-300 text-gray-700"
                } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
              >
                <input
                  type="radio"
                  name="format"
                  value={key}
                  className="sr-only"
                  checked={format === key}
                  disabled={disabled}
                  onChange={() => setFormat(key)}
                />
                {FORMATS[key].label}
              </label>
            );
          })}
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {format === "jpeg" && "JPG: ideal para fotos, arquivo menor. Fundo transparente vira branco."}
          {format === "png" && "PNG: mantém transparência e texto nítido, mas o arquivo é maior."}
          {format === "webp" && "WEBP: arquivo menor que JPG com a mesma qualidade e aceita transparência."}
          {!webpOk && " Este navegador não gera WEBP."}
        </p>
      </fieldset>
      {lossy && (
        <QualitySlider value={quality} onChange={setQuality} hint="90% é praticamente igual ao original. Menos qualidade = arquivo menor." />
      )}
    </div>
  );

  return (
    <ImageBatch
      actionLabel={`🔄 Converter para ${FORMATS[format].label}`}
      zipName={`imagens-${FORMATS[format].ext}.zip`}
      optionsKey={`${format}-${quality}`}
      options={options}
      process={process}
    />
  );
}

// ---------------------------------------------------------------------------- Comprimir

const MAX_SIDES = [
  { value: 0, label: "Manter o tamanho" },
  { value: 2560, label: "Até 2560 px" },
  { value: 1920, label: "Até 1920 px (Full HD)" },
  { value: 1280, label: "Até 1280 px" },
  { value: 800, label: "Até 800 px" },
];

export function ImageCompressor() {
  const webpOk = useWebpSupport();
  const [quality, setQuality] = useState(75);
  const [maxSide, setMaxSide] = useState(1920);

  const process = (file: File) =>
    withImage(file, async (img) => {
      const input = formatOf(file);
      let format: OutputFormat;
      let note: string | undefined;
      if (input === "jpeg") format = "jpeg";
      else if (input === "webp") format = webpOk ? "webp" : "jpeg";
      else if (hasTransparencyBrowser(img)) {
        format = webpOk ? "webp" : "png";
        note = webpOk
          ? "Tem fundo transparente: salva em WEBP para manter a transparência."
          : "Tem fundo transparente: continua em PNG (só o tamanho em pixels foi reduzido).";
      } else {
        format = "jpeg";
        note = "Convertida para JPG, que é bem menor para fotos.";
      }
      const dims = fitWithin(img.width, img.height, maxSide, maxSide);
      const r = await renderImageBrowser(img, { format, quality: quality / 100, ...dims });
      // Só mantém o original quando ele já é JPG/PNG/WEBP (HEIC, GIF etc. sempre são convertidos)
      if (input && r.blob.size >= file.size) {
        return {
          blob: file,
          name: file.name,
          width: img.width,
          height: img.height,
          note: "Esta imagem já estava otimizada: mantivemos o arquivo original, que é menor.",
        };
      }
      return {
        blob: r.blob,
        name: outputName(file.name, FORMATS[format].ext, "-comprimida"),
        width: r.width,
        height: r.height,
        note: r.limited ? LIMITED_NOTE : note,
      };
    });

  const options = (
    <div className="space-y-4">
      <QualitySlider
        value={quality}
        onChange={setQuality}
        hint="75% costuma diminuir bastante sem diferença visível. Abaixo de 60% podem aparecer borrões."
      />
      <div>
        <label htmlFor="max-side" className="block text-sm font-medium text-gray-700 mb-1">
          Tamanho máximo (lado maior)
        </label>
        <select id="max-side" value={maxSide} onChange={(e) => setMaxSide(Number(e.target.value))} className={inputClass}>
          {MAX_SIDES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-500 mt-1">
          Fotos de celular têm 4000 px ou mais. Para enviar por e-mail, WhatsApp ou formulários, 1920 px é suficiente.
        </p>
      </div>
    </div>
  );

  return (
    <ImageBatch
      actionLabel="📉 Comprimir"
      zipName="imagens-comprimidas.zip"
      optionsKey={`${quality}-${maxSide}`}
      options={options}
      process={process}
    />
  );
}

// ---------------------------------------------------------------------------- Redimensionar

export function ImageResizer() {
  const [mode, setMode] = useState<"percent" | "pixels">("pixels");
  const [percent, setPercent] = useState("50");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [keepRatio, setKeepRatio] = useState(true);

  const spec = (): ResizeSpec =>
    mode === "percent"
      ? { mode, percent: Number(percent.replace(",", ".")) }
      : { mode, width: Number(width) || undefined, height: Number(height) || undefined, keepRatio };

  const validate = () => {
    try {
      resizeDims(100, 100, spec());
      return null;
    } catch (err: any) {
      return err.message as string;
    }
  };

  const process = (file: File) =>
    withImage(file, async (img) => {
      const dims = resizeDims(img.width, img.height, spec());
      const format = formatOf(file) ?? (looksLikeHeic(file) ? "jpeg" : "png");
      const r = await renderImageBrowser(img, { format, quality: 0.92, ...dims });
      return {
        blob: r.blob,
        name: outputName(file.name, FORMATS[format].ext, `-${r.width}x${r.height}`),
        width: r.width,
        height: r.height,
        note: r.limited ? LIMITED_NOTE : undefined,
      };
    });

  const tab = (key: "percent" | "pixels", label: string) => (
    <button
      type="button"
      onClick={() => setMode(key)}
      className={`flex-1 py-2 rounded-lg font-medium ${mode === key ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"}`}
    >
      {label}
    </button>
  );

  const options = (
    <div className="space-y-4">
      <div className="flex gap-2">
        {tab("pixels", "Em pixels")}
        {tab("percent", "Em porcentagem")}
      </div>
      {mode === "pixels" ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="width" className="block text-sm font-medium text-gray-700 mb-1">
                Largura (px)
              </label>
              <input id="width" type="number" min={1} inputMode="numeric" value={width} onChange={(e) => setWidth(e.target.value)} placeholder="ex.: 800" className={inputClass} />
            </div>
            <div>
              <label htmlFor="height" className="block text-sm font-medium text-gray-700 mb-1">
                Altura (px)
              </label>
              <input id="height" type="number" min={1} inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="automática" className={inputClass} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={keepRatio} onChange={(e) => setKeepRatio(e.target.checked)} className="w-4 h-4 accent-blue-600" />
            Manter proporção (a imagem não fica esticada)
          </label>
          <p className="text-xs text-gray-500">
            Preencha só a largura ou só a altura e a outra medida é calculada sozinha. Com as duas e a proporção mantida, a
            imagem cabe dentro desse tamanho.
          </p>
        </div>
      ) : (
        <div>
          <label htmlFor="percent" className="block text-sm font-medium text-gray-700 mb-1">
            Porcentagem do tamanho original
          </label>
          <input id="percent" type="number" min={1} max={400} inputMode="decimal" value={percent} onChange={(e) => setPercent(e.target.value)} className={inputClass} />
          <p className="text-xs text-gray-500 mt-1">50% = metade da largura e da altura. Acima de 100% aumenta a imagem (sem ganhar nitidez).</p>
        </div>
      )}
    </div>
  );

  return (
    <ImageBatch
      actionLabel="📐 Redimensionar"
      zipName="imagens-redimensionadas.zip"
      optionsKey={`${mode}-${percent}-${width}-${height}-${keepRatio}`}
      options={options}
      process={process}
      validate={validate}
    />
  );
}
