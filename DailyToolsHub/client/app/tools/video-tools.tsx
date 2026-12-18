import { useEffect, useRef, useState, type ReactNode } from "react";
import { saveBlob } from "../lib/api";
import { formatBytes } from "../lib/pdf";
import { sizeChange } from "../lib/image";
import {
  audioJob,
  CanceledError,
  cancelFfmpegBrowser,
  compressJob,
  convertJob,
  FFMPEG_SOURCE_URL,
  GIF_MAX_SECONDS,
  gifJob,
  MAX_VIDEO_BYTES,
  parseClock,
  runVideoJobBrowser,
  WARN_VIDEO_BYTES,
  type AudioFormat,
  type AudioQuality,
  type CompressLevel,
  type ConvertTarget,
  type Job,
  type JobResult,
  type ProbeInfo,
} from "../lib/video";
import { inputClass } from "../components/ui";

const button =
  "w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg font-semibold";

const VIDEO_EXT = /\.(mp4|m4v|mov|mkv|avi|webm|wmv|flv|3gp|3g2|mpe?g|ts|mts|m2ts|ogv)$/i;
const isVideoFile = (f: File) => f.type.startsWith("video/") || VIDEO_EXT.test(f.name);

function VideoPicker({ onFile, disabled }: { onFile: (file: File) => void; disabled: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const pick = (list: FileList | null) => {
    const file = Array.from(list ?? []).find(isVideoFile);
    if (file) onFile(file);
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
        if (!disabled) pick(e.dataTransfer.files);
      }}
      className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
        dragging ? "border-blue-500 bg-blue-50" : "border-gray-300"
      }`}
    >
      <input
        ref={input}
        type="file"
        accept="video/*,.mkv,.mov,.avi,.wmv,.flv,.3gp,.mts,.m2ts"
        className="hidden"
        data-testid="video-input"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => input.current?.click()}
        className="inline-flex items-center gap-2 bg-gray-900 text-white px-5 py-2.5 rounded-lg hover:bg-gray-700 disabled:opacity-50"
      >
        🎬 Escolher vídeo
      </button>
      <p className="text-sm text-gray-500 mt-2">ou arraste o vídeo para cá (MP4, MOV, MKV, AVI, WEBM...)</p>
    </div>
  );
}

type Status =
  | { kind: "idle" }
  | { kind: "download"; fraction: number }
  | { kind: "reading" }
  | { kind: "processing"; fraction: number };

function statusText(s: Status, verb: string) {
  if (s.kind === "download") return `⏳ Baixando o conversor (só na primeira vez): ${Math.round(s.fraction * 100)}%`;
  if (s.kind === "reading") return "⏳ Lendo o vídeo...";
  if (s.kind === "processing") return `⏳ ${verb}: ${Math.round(s.fraction * 100)}%`;
  return "";
}

/** Um vídeo por vez: escolher, ajustar opções, processar (com cancelar) e baixar. */
function VideoJob({
  actionLabel,
  verb,
  optionsKey,
  options,
  makeJob,
}: {
  actionLabel: string;
  /** "Convertendo", "Comprimindo"... */
  verb: string;
  optionsKey: string;
  options: ReactNode;
  makeJob: (inputPath: string, fileName: string, info: ProbeInfo) => Job;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [result, setResult] = useState<(JobResult & { url: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = status.kind !== "idle";
  const urlRef = useRef<string | null>(null);

  const clearResult = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setResult(null);
  };
  useEffect(() => () => {
    clearResult();
    cancelFfmpegBrowser();
  }, []);
  useEffect(() => {
    if (!busy) {
      clearResult();
      setError(null);
    }
  }, [optionsKey]);

  const choose = (f: File) => {
    clearResult();
    setError(f.size > MAX_VIDEO_BYTES ? "Este vídeo tem mais de 2 GB, o limite do navegador. Escolha um arquivo menor." : null);
    setFile(f);
  };

  const run = async () => {
    if (!file || file.size > MAX_VIDEO_BYTES) return;
    clearResult();
    setError(null);
    try {
      const r = await runVideoJobBrowser(file, (path, info) => makeJob(path, file.name, info), {
        onStage: (stage) =>
          setStatus(
            stage === "loading" ? { kind: "download", fraction: 0 } : stage === "reading" ? { kind: "reading" } : { kind: "processing", fraction: 0 },
          ),
        onDownload: (fraction) => setStatus({ kind: "download", fraction }),
        onProgress: (fraction) => setStatus({ kind: "processing", fraction }),
      });
      const url = URL.createObjectURL(r.blob);
      urlRef.current = url;
      setResult({ ...r, url });
      saveBlob(r.blob, r.name);
    } catch (err: any) {
      if (!(err instanceof CanceledError)) setError(err?.message || "Não foi possível processar este vídeo.");
    } finally {
      setStatus({ kind: "idle" });
    }
  };

  const cancel = () => {
    cancelFfmpegBrowser();
  };

  return (
    <div className="space-y-5">
      <VideoPicker onFile={choose} disabled={busy} />

      {file && (
        <div className="text-sm">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate font-medium text-gray-700">{file.name}</p>
            <span className="shrink-0 text-gray-500">{formatBytes(file.size)}</span>
          </div>
          {file.size > WARN_VIDEO_BYTES && file.size <= MAX_VIDEO_BYTES && (
            <p className="mt-1 text-amber-700">
              Vídeo grande: pode levar vários minutos e, no celular, faltar memória. No computador funciona melhor.
            </p>
          )}
        </div>
      )}

      {options}

      {busy ? (
        <div className="space-y-2">
          <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-blue-600 h-2.5 transition-all"
              style={{ width: `${status.kind === "reading" ? 5 : Math.max(2, Math.round(status.fraction * 100))}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-gray-700" data-testid="video-status" aria-live="polite">
              {statusText(status, verb)}
            </p>
            <button type="button" onClick={cancel} className="text-sm text-red-600 hover:underline shrink-0">
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={button} disabled={!file || file.size > MAX_VIDEO_BYTES} onClick={run}>
          {actionLabel}
        </button>
      )}

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 flex gap-2">
          <span aria-hidden>❌</span>
          <span>{error}</span>
        </div>
      )}

      {result && file && <ResultCard result={result} source={file} />}

      <p className="text-xs text-gray-500 text-center">
        🔒 Processado no seu navegador: seu vídeo não é enviado para nenhum servidor. Usa o{" "}
        <a href={FFMPEG_SOURCE_URL} target="_blank" rel="noopener noreferrer" className="underline">
          FFmpeg (ffmpeg.wasm)
        </a>
        , software livre sob licença GPL.
      </p>
    </div>
  );
}

function ResultCard({ result, source }: { result: JobResult & { url: string }; source: File }) {
  const change = sizeChange(source.size, result.blob.size);
  const type = result.blob.type;
  return (
    <div className="border border-gray-200 rounded-lg p-4 space-y-3" data-testid="video-result">
      {type.startsWith("video/") && <video src={result.url} controls playsInline className="w-full max-h-80 rounded bg-black" />}
      {type.startsWith("audio/") && <audio src={result.url} controls className="w-full" />}
      {type === "image/gif" && <img src={result.url} alt="GIF gerado" className="max-h-80 mx-auto rounded" />}
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0 text-sm">
          <p className="font-medium text-gray-900 truncate">{result.name}</p>
          <p className="text-gray-600">
            {formatBytes(source.size)} → <strong>{formatBytes(result.blob.size)}</strong>
            {change !== 0 && (
              <span className={change < 0 ? "text-green-700" : "text-amber-700"}>
                {" "}
                ({change > 0 ? "+" : ""}
                {change}%)
              </span>
            )}
          </p>
          {result.note && <p className="text-xs text-gray-500 mt-0.5">{result.note}</p>}
        </div>
        <button
          type="button"
          onClick={() => saveBlob(result.blob, result.name)}
          className="shrink-0 bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          Baixar
        </button>
      </div>
    </div>
  );
}

function Choice<T extends string | number>({
  legend,
  name,
  value,
  options,
  onChange,
  hint,
}: {
  legend: string;
  name: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  hint?: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="block text-sm font-medium text-gray-700 mb-2">{legend}</legend>
      <div className={`grid gap-2 ${options.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
        {options.map((o) => (
          <label
            key={String(o.value)}
            className={`text-center border rounded-lg py-2.5 px-1 cursor-pointer font-semibold text-sm sm:text-base ${
              value === o.value ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-300 text-gray-700"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={String(o.value)}
              className="sr-only"
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
      {hint && <p className="text-xs text-gray-500 mt-2">{hint}</p>}
    </fieldset>
  );
}

// ---------------------------------------------------------------------------- Converter

const TARGETS: { value: ConvertTarget; label: string }[] = [
  { value: "mp4", label: "MP4" },
  { value: "webm", label: "WEBM" },
  { value: "mp3", label: "MP3 (áudio)" },
];

export function VideoConverter() {
  const [target, setTarget] = useState<ConvertTarget>("mp4");
  const options = (
    <Choice
      legend="Converter para"
      name="target"
      value={target}
      options={TARGETS}
      onChange={setTarget}
      hint={
        <>
          {target === "mp4" && "MP4 (H.264): abre em qualquer celular, computador, WhatsApp e redes sociais."}
          {target === "webm" && "WEBM: formato aberto usado em sites. A conversão é mais lenta que a de MP4."}
          {target === "mp3" && "MP3: extrai só o som do vídeo (música, áudio de aula, podcast)."}
        </>
      }
    />
  );
  return (
    <VideoJob
      actionLabel={target === "mp3" ? "🎵 Extrair áudio em MP3" : `🔄 Converter para ${target.toUpperCase()}`}
      verb={target === "mp3" ? "Extraindo o áudio" : "Convertendo"}
      optionsKey={target}
      options={options}
      makeJob={(path, name, info) => convertJob(path, name, info, target)}
    />
  );
}

// ---------------------------------------------------------------------------- Comprimir

const LEVELS: { value: CompressLevel; label: string }[] = [
  { value: "leve", label: "Leve" },
  { value: "media", label: "Média" },
  { value: "forte", label: "Forte" },
];
const RESOLUTIONS = [
  { value: 0, label: "Manter" },
  { value: 1080, label: "1080p" },
  { value: 720, label: "720p" },
  { value: 480, label: "480p" },
];

export function VideoCompressor() {
  const [level, setLevel] = useState<CompressLevel>("media");
  const [maxShort, setMaxShort] = useState(720);
  const options = (
    <div className="space-y-4">
      <Choice
        legend="Compressão"
        name="level"
        value={level}
        options={LEVELS}
        onChange={setLevel}
        hint={
          <>
            {level === "leve" && "Quase sem diferença visível; reduz menos."}
            {level === "media" && "Bom equilíbrio: reduz bastante e continua bonito no celular."}
            {level === "forte" && "Arquivo bem pequeno, com perda de nitidez visível."}
          </>
        }
      />
      <Choice
        legend="Resolução máxima"
        name="resolution"
        value={maxShort}
        options={RESOLUTIONS}
        onChange={setMaxShort}
        hint="Vídeos menores que a resolução escolhida não são aumentados. 720p é ótimo para WhatsApp e e-mail."
      />
    </div>
  );
  return (
    <VideoJob
      actionLabel="🗜️ Comprimir vídeo"
      verb="Comprimindo"
      optionsKey={`${level}-${maxShort}`}
      options={options}
      makeJob={(path, name, info) => compressJob(path, name, info, level, maxShort)}
    />
  );
}

// ---------------------------------------------------------------------------- GIF

const GIF_WIDTHS = [
  { value: 320, label: "320 px" },
  { value: 480, label: "480 px" },
  { value: 640, label: "640 px" },
];

export function VideoToGif() {
  const [start, setStart] = useState("0");
  const [duration, setDuration] = useState("5");
  const [width, setWidth] = useState(480);
  const [smooth, setSmooth] = useState(false);
  const fps = smooth ? 15 : 10;
  const num = (s: string) => Number(s.replace(",", "."));
  const options = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="gif-start" className="block text-sm font-medium text-gray-700 mb-1">
            Começar em (segundos)
          </label>
          <input id="gif-start" inputMode="decimal" className={inputClass} value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div>
          <label htmlFor="gif-duration" className="block text-sm font-medium text-gray-700 mb-1">
            Duração (até {GIF_MAX_SECONDS} s)
          </label>
          <input
            id="gif-duration"
            inputMode="decimal"
            className={inputClass}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
        </div>
      </div>
      <Choice legend="Largura" name="gif-width" value={width} options={GIF_WIDTHS} onChange={setWidth} />
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={smooth} onChange={(e) => setSmooth(e.target.checked)} className="accent-blue-600" />
        Mais fluido (15 quadros por segundo, arquivo maior)
      </label>
      <p className="text-xs text-gray-500">GIF fica pesado rápido: trechos curtos e 480 px costumam ficar abaixo de 5 MB.</p>
    </div>
  );
  return (
    <VideoJob
      actionLabel="🎞️ Criar GIF"
      verb="Criando o GIF"
      optionsKey={`${start}-${duration}-${width}-${fps}`}
      options={options}
      makeJob={(path, name, info) => {
        const s = num(start);
        const d = num(duration);
        if (!Number.isFinite(s) || !Number.isFinite(d)) throw new Error("Use apenas números no início e na duração.");
        return gifJob(path, name, info, { start: s, duration: d, width, fps });
      }}
    />
  );
}

// ---------------------------------------------------------------------------- Extrair áudio

const AUDIO_FORMATS: { value: AudioFormat; label: string }[] = [
  { value: "mp3", label: "MP3" },
  { value: "m4a", label: "M4A" },
  { value: "wav", label: "WAV" },
  { value: "ogg", label: "OGG" },
];
const MP3_QUALITIES: { value: AudioQuality; label: string }[] = [
  { value: "normal", label: "128 kbps" },
  { value: "alta", label: "192 kbps" },
  { value: "maxima", label: "320 kbps" },
];

export function VideoToAudio() {
  const [format, setFormat] = useState<AudioFormat>("mp3");
  const [quality, setQuality] = useState<AudioQuality>("alta");
  const [cut, setCut] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const options = (
    <div className="space-y-4">
      <Choice
        legend="Formato do áudio"
        name="audio-format"
        value={format}
        options={AUDIO_FORMATS}
        onChange={setFormat}
        hint={
          <>
            {format === "mp3" && "MP3: toca em qualquer celular, computador, carro e aplicativo."}
            {format === "m4a" && "M4A (AAC): o padrão do iPhone. Em vídeos de celular, o som original é copiado na hora, sem perda."}
            {format === "wav" && "WAV: sem compressão, bom para editar o áudio. Ocupa cerca de 10 MB por minuto."}
            {format === "ogg" && "OGG (Opus): arquivo pequeno e com ótima qualidade, o mesmo formato dos áudios do WhatsApp."}
          </>
        }
      />
      {format === "mp3" && (
        <Choice
          legend="Qualidade"
          name="audio-quality"
          value={quality}
          options={MP3_QUALITIES}
          onChange={setQuality}
          hint={
            <>
              {quality === "normal" && "Arquivo menor. Ótimo para voz: aulas, palestras e podcasts."}
              {quality === "alta" && "Ótimo para música, com arquivo de tamanho médio."}
              {quality === "maxima" && "A qualidade máxima do MP3, com o maior arquivo."}
            </>
          }
        />
      )}
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} className="accent-blue-600" />
        Extrair só um trecho
      </label>
      {cut && (
        <div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="audio-start" className="block text-sm font-medium text-gray-700 mb-1">
                Início
              </label>
              <input
                id="audio-start"
                inputMode="decimal"
                placeholder="0:00"
                className={inputClass}
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="audio-end" className="block text-sm font-medium text-gray-700 mb-1">
                Fim
              </label>
              <input
                id="audio-end"
                inputMode="decimal"
                placeholder="até o final"
                className={inputClass}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Use minutos:segundos, como 1:30. Deixe o fim vazio para ir até o final do vídeo.</p>
        </div>
      )}
    </div>
  );
  return (
    <VideoJob
      actionLabel={`🎵 Extrair áudio em ${format.toUpperCase()}`}
      verb="Extraindo o áudio"
      optionsKey={`${format}-${quality}-${cut}-${start}-${end}`}
      options={options}
      makeJob={(path, name, info) =>
        audioJob(path, name, info, {
          format,
          quality,
          trim: cut ? { start: parseClock(start) ?? 0, end: parseClock(end) } : null,
        })
      }
    />
  );
}
