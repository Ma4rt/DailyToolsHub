/**
 * Vídeo no navegador com o FFmpeg em WebAssembly (ffmpeg.wasm, versão sem multithread:
 * não precisa dos cabeçalhos COOP/COEP, que quebrariam os anúncios).
 *
 * O "motor" (ffmpeg-core, ~32 MB) é copiado de node_modules para public/ffmpeg/<versão>/ no build
 * (scripts/copy-ffmpeg-core.mjs) e só é baixado quando alguém usa uma ferramenta de vídeo.
 *
 * As funções sem "Browser" no nome são puras e têm testes em tests/video.test.ts.
 */

/** Mesma versão do pacote @ffmpeg/core instalado (conferido em tests/video.test.ts). */
export const FFMPEG_CORE_VERSION = "0.12.10";
/** Tamanho do ffmpeg-core.wasm descompactado, para a barra de download (conferido no teste). */
export const FFMPEG_WASM_BYTES = 32_232_419;
export const FFMPEG_SOURCE_URL = "https://github.com/ffmpegwasm/ffmpeg.wasm";

/** Acima disso o navegador costuma ficar sem memória. */
export const MAX_VIDEO_BYTES = 2 * 1024 ** 3;
export const WARN_VIDEO_BYTES = 500 * 1024 ** 2;

export type ProbeInfo = {
  duration: number | null;
  video: { codec: string; width: number; height: number } | null;
  audio: { codec: string } | null;
};

/** Lê duração e codecs da saída de "ffmpeg -i arquivo". */
export function parseProbe(log: string): ProbeInfo {
  const d = log.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  const duration = d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) : null;
  const v = log.match(/Stream #\d+:\d+[^\n]*?: Video: (\w+)[^\n]*?, (\d{2,5})x(\d{2,5})/);
  const a = log.match(/Stream #\d+:\d+[^\n]*?: Audio: (\w+)/);
  return {
    duration: duration && duration > 0 ? duration : null,
    video: v ? { codec: v[1], width: Number(v[2]), height: Number(v[3]) } : null,
    audio: a ? { codec: a[1] } : null,
  };
}

/** "time=00:01:02.50" da saída do ffmpeg, em segundos (ou null). */
export function parseTime(line: string) {
  const m = line.match(/time=\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

/** "1:05" ou "1:02:03" */
export function formatDuration(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/**
 * Filtro de escala que limita o LADO MENOR a maxShort (720 = "720p" em vídeo deitado ou em pé)
 * e garante largura e altura pares (exigência do H.264). 0 = mantém o tamanho.
 */
export function scaleFilter(maxShort: number) {
  if (!maxShort) return "scale=trunc(iw/2)*2:trunc(ih/2)*2";
  const n = maxShort;
  return `scale=w='if(gte(iw,ih),-2,trunc(min(iw,${n})/2)*2)':h='if(gte(iw,ih),trunc(min(ih,${n})/2)*2,-2)',setsar=1`;
}

export type Job = { args: string[]; outName: string; mime: string; expectedSeconds: number | null; note?: string };

function baseName(name: string) {
  return name.replace(/\.[^./\\]+$/, "") || "video";
}

const MP4_FLAGS = ["-movflags", "+faststart"];
const H264 = (crf: number) => ["-c:v", "libx264", "-preset", "veryfast", "-crf", String(crf), "-pix_fmt", "yuv420p"];

export type ConvertTarget = "mp4" | "webm" | "mp3";

/** Converter: troca só o "envelope" quando os codecs já servem (instantâneo); senão reprocessa. */
export function convertJob(inputPath: string, fileName: string, info: ProbeInfo, target: ConvertTarget): Job {
  const base = baseName(fileName);
  const exp = info.duration;
  if (target === "mp3") return audioJob(inputPath, fileName, info, { format: "mp3", quality: "alta" });
  if (!info.video) throw new Error("Não encontramos imagem neste arquivo. Ele é mesmo um vídeo?");
  const audioCodec = info.audio?.codec ?? null;
  if (target === "mp4") {
    const out = `${base}.mp4`;
    if (info.video.codec === "h264" && (!audioCodec || ["aac", "mp3"].includes(audioCodec))) {
      return {
        args: ["-i", inputPath, "-map", "0:v:0", "-map", "0:a:0?", "-c", "copy", ...MP4_FLAGS, out],
        outName: out,
        mime: "video/mp4",
        expectedSeconds: exp,
        note: "O vídeo já estava em H.264: só trocamos o formato, sem perder qualidade.",
      };
    }
    return {
      args: ["-i", inputPath, "-map", "0:v:0", "-map", "0:a:0?", "-vf", scaleFilter(1080), ...H264(23), "-c:a", "aac", "-b:a", "128k", ...MP4_FLAGS, out],
      outName: out,
      mime: "video/mp4",
      expectedSeconds: exp,
      note: tallerThan(info, 1080) ? "Convertido para H.264 em Full HD (1080p), que abre em qualquer aparelho." : undefined,
    };
  }
  const out = `${base}.webm`;
  if (["vp8", "vp9"].includes(info.video.codec) && (!audioCodec || ["opus", "vorbis"].includes(audioCodec))) {
    return {
      args: ["-i", inputPath, "-map", "0:v:0", "-map", "0:a:0?", "-c", "copy", out],
      outName: out,
      mime: "video/webm",
      expectedSeconds: exp,
      note: "O vídeo já estava em VP8/VP9: só trocamos o formato, sem perder qualidade.",
    };
  }
  return {
    args: [
      "-i", inputPath, "-map", "0:v:0", "-map", "0:a:0?", "-vf", scaleFilter(1080),
      "-c:v", "libvpx", "-deadline", "realtime", "-cpu-used", "8", "-crf", "10", "-b:v", "2M",
      "-c:a", "libopus", "-b:a", "128k", out,
    ],
    outName: out,
    mime: "video/webm",
    expectedSeconds: exp,
  };
}

function tallerThan(info: ProbeInfo, short: number) {
  return !!info.video && Math.min(info.video.width, info.video.height) > short;
}

/**
 * "1:30" → 90, "1:02:03" → 3723, "90" ou "1,5" → segundos. Vazio → null. Inválido → NaN.
 * Usado nos campos de início e fim do trecho.
 */
export function parseClock(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (!t) return null;
  const parts = t.split(":");
  if (parts.length > 3 || !parts.every((p, i) => (i === parts.length - 1 ? /^\d+(\.\d+)?$/ : /^\d+$/).test(p))) return NaN;
  const nums = parts.map(Number);
  // minutos e segundos depois de ":" vão até 59
  if (nums.slice(1).some((n) => n >= 60)) return NaN;
  return nums.reduce((total, n) => total * 60 + n, 0);
}

export type AudioFormat = "mp3" | "m4a" | "wav" | "ogg";
export type AudioQuality = "normal" | "alta" | "maxima";

/** Taxa de bits do MP3 por qualidade. Os outros formatos copiam o original ou usam uma taxa fixa. */
export const MP3_BITRATES: Record<AudioQuality, string> = { normal: "128k", alta: "192k", maxima: "320k" };

const AUDIO_MIME: Record<AudioFormat, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  ogg: "audio/ogg",
};

/** WAV sem compressão ocupa ~10 MB por minuto: acima disso falta memória. */
export const WAV_MAX_SECONDS = 3600;

export type AudioOptions = {
  format: AudioFormat;
  /** Só para MP3. */
  quality?: AudioQuality;
  /** Trecho em segundos; end null = até o fim. */
  trim?: { start: number; end: number | null } | null;
};

/**
 * Extrair o áudio. M4A e OGG copiam o som original quando ele já está em AAC ou Opus
 * (instantâneo e sem perda); senão, e nos outros formatos, recodifica.
 */
export function audioJob(inputPath: string, fileName: string, info: ProbeInfo, opts: AudioOptions): Job {
  if (!info.audio) throw new Error("Este vídeo não tem áudio para extrair.");
  const { format, quality } = opts;

  let start = 0;
  let duration: number | null = null;
  if (opts.trim) {
    const { start: s, end } = opts.trim;
    if (!Number.isFinite(s) || (end !== null && !Number.isFinite(end))) {
      throw new Error("Escreva o início e o fim como 1:30 (minutos:segundos) ou só os segundos.");
    }
    if (s < 0) throw new Error("O início não pode ser negativo.");
    if (info.duration && s >= info.duration) {
      throw new Error(`O vídeo tem ${formatDuration(info.duration)}: escolha um início antes disso.`);
    }
    if (end !== null && end <= s) throw new Error("O fim do trecho precisa ser depois do início.");
    start = s;
    if (end !== null) duration = (info.duration ? Math.min(end, info.duration) : end) - s;
  }
  const trimmed = start > 0 || duration !== null;
  const trimArgs = [...(start > 0 ? ["-ss", String(start)] : []), ...(duration !== null ? ["-t", String(duration)] : [])];
  const expectedSeconds = duration ?? (info.duration !== null ? info.duration - start : null);

  if (format === "wav" && expectedSeconds !== null && expectedSeconds > WAV_MAX_SECONDS) {
    throw new Error("Em WAV, mais de 1 hora de áudio passa de 600 MB e o navegador não aguenta. Escolha um trecho menor ou outro formato.");
  }

  const out = `${baseName(fileName)}${trimmed ? "-trecho" : ""}.${format}`;
  const source = info.audio.codec;
  let codec: string[];
  let note: string | undefined;
  if (format === "mp3") {
    codec = ["-c:a", "libmp3lame", "-b:a", MP3_BITRATES[quality ?? "alta"]];
  } else if (format === "wav") {
    codec = ["-c:a", "pcm_s16le"];
    note = "WAV não tem compressão: o arquivo fica grande, mas com a qualidade do original.";
  } else if (format === "m4a") {
    if (source === "aac") {
      codec = ["-c:a", "copy"];
      note = "O áudio já estava em AAC: copiamos o som original, sem perder qualidade.";
    } else {
      codec = ["-c:a", "aac", "-b:a", "192k"];
    }
  } else if (source === "opus") {
    codec = ["-c:a", "copy"];
    note = "O áudio já estava em Opus: copiamos o som original, sem perder qualidade.";
  } else {
    codec = ["-c:a", "libopus", "-b:a", "128k"];
  }

  return {
    // -ss antes do -i: pula direto para o trecho sem ler o vídeo desde o começo
    args: [...trimArgs, "-i", inputPath, "-map", "0:a:0", "-vn", "-sn", "-dn", ...codec, ...(format === "m4a" ? MP4_FLAGS : []), out],
    outName: out,
    mime: AUDIO_MIME[format],
    expectedSeconds,
    note,
  };
}

export type CompressLevel = "leve" | "media" | "forte";
const LEVELS: Record<CompressLevel, { crf: number; audio: string }> = {
  leve: { crf: 26, audio: "128k" },
  media: { crf: 30, audio: "96k" },
  forte: { crf: 34, audio: "64k" },
};

/** Comprimir: sempre H.264 + AAC em MP4, com o lado menor limitado a maxShort (0 = mantém). */
export function compressJob(inputPath: string, fileName: string, info: ProbeInfo, level: CompressLevel, maxShort: number): Job {
  if (!info.video) throw new Error("Não encontramos imagem neste arquivo. Ele é mesmo um vídeo?");
  const out = `${baseName(fileName)}-comprimido.mp4`;
  const { crf, audio } = LEVELS[level];
  const audioArgs = info.audio ? ["-c:a", "aac", "-b:a", audio] : ["-an"];
  return {
    args: ["-i", inputPath, "-map", "0:v:0", "-map", "0:a:0?", "-vf", scaleFilter(maxShort), ...H264(crf), ...audioArgs, ...MP4_FLAGS, out],
    outName: out,
    mime: "video/mp4",
    expectedSeconds: info.duration,
  };
}

export const GIF_MAX_SECONDS = 20;

/** Vídeo para GIF com paleta própria (cores bem melhores que o padrão). */
export function gifJob(
  inputPath: string,
  fileName: string,
  info: ProbeInfo,
  opts: { start: number; duration: number; width: number; fps: number },
): Job {
  if (!info.video) throw new Error("Não encontramos imagem neste arquivo. Ele é mesmo um vídeo?");
  if (!(opts.duration > 0)) throw new Error("Informe quantos segundos o GIF deve ter.");
  if (opts.duration > GIF_MAX_SECONDS) throw new Error(`O GIF pode ter no máximo ${GIF_MAX_SECONDS} segundos.`);
  if (opts.start < 0) throw new Error("O início não pode ser negativo.");
  if (info.duration && opts.start >= info.duration) {
    throw new Error(`O vídeo tem ${formatDuration(info.duration)}: escolha um início antes disso.`);
  }
  const duration = info.duration ? Math.min(opts.duration, info.duration - opts.start) : opts.duration;
  const out = `${baseName(fileName)}.gif`;
  const filter =
    `fps=${opts.fps},scale=${opts.width}:-1:flags=lanczos,split[a][b];` +
    `[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`;
  return {
    args: ["-ss", String(opts.start), "-t", String(duration), "-i", inputPath, "-vf", filter, "-loop", "0", out],
    outName: out,
    mime: "image/gif",
    expectedSeconds: duration,
  };
}

/** Troca a mensagem técnica do ffmpeg por uma explicação para o usuário. */
export function friendlyError(log: string) {
  if (/out of memory|OOM|Cannot enlarge memory|memory access out of bounds/i.test(log)) {
    return "O navegador ficou sem memória. Tente um vídeo menor ou mais curto, ou use um computador.";
  }
  if (/Invalid data found when processing input|moov atom not found|could not find codec parameters/i.test(log)) {
    return "Não foi possível ler este vídeo. O arquivo pode estar corrompido ou incompleto.";
  }
  if (/does not contain any stream|Output file .* does not contain/i.test(log)) {
    return "Este arquivo não tem o conteúdo necessário (vídeo ou áudio).";
  }
  return "Não foi possível processar este vídeo. Tente outro arquivo ou outro formato de saída.";
}

/* ------------------------------------------------------------------ */
/* Navegador                                                           */
/* ------------------------------------------------------------------ */

type FFmpegInstance = import("@ffmpeg/ffmpeg").FFmpeg;

let ffmpegPromise: Promise<FFmpegInstance> | null = null;
let wasmBlobUrl: string | null = null;
let current: FFmpegInstance | null = null;

/** Baixa o ffmpeg-core.wasm mostrando o progresso (0 a 1). Fica guardado enquanto a aba estiver aberta. */
async function downloadWasm(url: string, onProgress?: (fraction: number) => void) {
  if (wasmBlobUrl) return wasmBlobUrl;
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error("Não foi possível baixar o conversor. Verifique sua internet e tente de novo.");
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress?.(Math.min(received / FFMPEG_WASM_BYTES, 1));
  }
  wasmBlobUrl = URL.createObjectURL(new Blob(chunks as BlobPart[], { type: "application/wasm" }));
  return wasmBlobUrl;
}

/** Carrega o FFmpeg uma vez só (o download de ~10 MB acontece só na primeira vez). */
export function loadFfmpegBrowser(onDownload?: (fraction: number) => void) {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      const { FFmpeg } = await import("@ffmpeg/ffmpeg");
      const base = new URL(`/ffmpeg/${FFMPEG_CORE_VERSION}/`, location.href).href;
      const wasmURL = await downloadWasm(`${base}ffmpeg-core.wasm`, onDownload);
      const ffmpeg = new FFmpeg();
      await ffmpeg.load({ coreURL: `${base}ffmpeg-core.js`, wasmURL });
      current = ffmpeg;
      return ffmpeg;
    })();
    ffmpegPromise.catch(() => {
      ffmpegPromise = null;
    });
  }
  return ffmpegPromise;
}

/** Interrompe o processamento. O FFmpeg é recarregado (sem novo download) no próximo uso. */
export function cancelFfmpegBrowser() {
  current?.terminate();
  current = null;
  ffmpegPromise = null;
}

export class CanceledError extends Error {
  constructor() {
    super("Cancelado.");
  }
}

export type JobResult = { blob: Blob; name: string; info: ProbeInfo; note?: string };

/**
 * Lê o arquivo sem copiá-lo para a memória (WORKERFS), descobre duração e codecs,
 * monta o comando com makeJob e devolve o resultado.
 */
export async function runVideoJobBrowser(
  file: File,
  makeJob: (inputPath: string, info: ProbeInfo) => Job,
  hooks: {
    onDownload?: (fraction: number) => void;
    onStage?: (stage: "loading" | "reading" | "processing") => void;
    onProgress?: (fraction: number) => void;
  } = {},
): Promise<JobResult> {
  hooks.onStage?.("loading");
  const ffmpeg = await loadFfmpegBrowser(hooks.onDownload);
  hooks.onStage?.("reading");

  const dir = `/in${Date.now()}`;
  const inputPath = `${dir}/${file.name}`;
  let log = "";
  let expected: number | null = null;
  const onLog = ({ message }: { message: string }) => {
    log += message + "\n";
    if (log.length > 200_000) log = log.slice(-100_000);
    if (expected) {
      const t = parseTime(message);
      if (t !== null) hooks.onProgress?.(Math.min(t / expected, 0.99));
    }
  };
  ffmpeg.on("log", onLog);

  let outName: string | null = null;
  let mounted = false;
  try {
    await ffmpeg.createDir(dir);
    await ffmpeg.mount("WORKERFS" as never, { files: [file] }, dir);
    mounted = true;

    await ffmpeg.exec(["-hide_banner", "-i", inputPath]);
    const info = parseProbe(log);
    if (!info.video && !info.audio) throw new Error(friendlyError(log));

    const job = makeJob(inputPath, info);
    outName = job.outName;
    expected = job.expectedSeconds;
    log = "";
    hooks.onStage?.("processing");
    hooks.onProgress?.(0);
    const code = await ffmpeg.exec(["-hide_banner", "-nostdin", "-y", ...job.args]);
    if (code !== 0) throw new Error(friendlyError(log));
    const data = (await ffmpeg.readFile(job.outName)) as Uint8Array;
    if (!data.length) throw new Error(friendlyError(log));
    hooks.onProgress?.(1);
    return { blob: new Blob([data as BlobPart], { type: job.mime }), name: job.outName, info, note: job.note };
  } catch (e) {
    if (e instanceof Error && /terminate\(\)/.test(e.message)) throw new CanceledError();
    if (e instanceof Error && /RuntimeError|memory|unreachable/i.test(e.message)) {
      // O núcleo travou (geralmente falta de memória): precisa ser recarregado.
      cancelFfmpegBrowser();
      throw new Error(friendlyError("out of memory"));
    }
    throw e;
  } finally {
    if (current === ffmpeg) {
      ffmpeg.off("log", onLog);
      if (outName) await ffmpeg.deleteFile(outName).catch(() => {});
      if (mounted) await ffmpeg.unmount(dir).catch(() => {});
      await ffmpeg.deleteDir(dir).catch(() => {});
    }
  }
}
