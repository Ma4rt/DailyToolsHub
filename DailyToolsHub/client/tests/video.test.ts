import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import {
  audioJob,
  compressJob,
  convertJob,
  FFMPEG_CORE_VERSION,
  FFMPEG_WASM_BYTES,
  formatDuration,
  friendlyError,
  gifJob,
  parseClock,
  parseProbe,
  parseTime,
  scaleFilter,
  type ProbeInfo,
} from "../app/lib/video.ts";

const HEVC_MOV = `Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'IMG_0001.MOV':
  Duration: 00:01:03.50, start: 0.000000, bitrate: 189 kb/s
  Stream #0:0[0x1](und): Video: hevc (Main) (hvc1 / 0x31637668), yuv420p(tv, bt709), 1920x1080, 100 kb/s, 30 fps, 30 tbr, 600 tbn (default)
  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 44100 Hz, stereo, fltp, 69 kb/s (default)
At least one output file must be specified`;

const info = (codec: string, audio: string | null, w = 1920, h = 1080, duration: number | null = 10): ProbeInfo => ({
  duration,
  video: { codec, width: w, height: h },
  audio: audio ? { codec: audio } : null,
});

test("versão e tamanho do núcleo conferem com o pacote instalado", () => {
  const pkg = JSON.parse(readFileSync("node_modules/@ffmpeg/core/package.json", "utf8"));
  assert.equal(FFMPEG_CORE_VERSION, pkg.version);
  assert.equal(FFMPEG_WASM_BYTES, statSync("node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm").size);
});

test("lê duração e codecs da saída do ffmpeg", () => {
  assert.deepEqual(parseProbe(HEVC_MOV), {
    duration: 63.5,
    video: { codec: "hevc", width: 1920, height: 1080 },
    audio: { codec: "aac" },
  });
  const semAudio = parseProbe("  Duration: N/A, bitrate: N/A\n  Stream #0:0: Video: mpeg4 (Simple Profile) (FMP4 / 0x34504D46), yuv420p, 640x360 [SAR 1:1 DAR 16:9], 30 fps");
  assert.deepEqual(semAudio, { duration: null, video: { codec: "mpeg4", width: 640, height: 360 }, audio: null });
  assert.deepEqual(parseProbe("Invalid data found when processing input"), { duration: null, video: null, audio: null });
});

test("tempo do progresso e formatação", () => {
  assert.equal(parseTime("frame=  120 fps= 30 q=28.0 size=     256KiB time=00:00:04.00 bitrate= 524.3kbits/s"), 4);
  assert.equal(parseTime("time=01:02:03.5"), 3723.5);
  assert.equal(parseTime("sem tempo"), null);
  assert.equal(formatDuration(65), "1:05");
  assert.equal(formatDuration(3723.4), "1:02:03");
  assert.equal(formatDuration(0), "0:00");
});

test("escala limita o lado menor e mantém números pares", () => {
  assert.equal(scaleFilter(0), "scale=trunc(iw/2)*2:trunc(ih/2)*2");
  const f = scaleFilter(720);
  assert.match(f, /min\(iw,720\)/);
  assert.match(f, /min\(ih,720\)/);
  assert.match(f, /-2/);
});

test("MP4: H.264 só troca o envelope; HEVC é convertido", () => {
  const copia = convertJob("/in/a.mkv", "viagem.mkv", info("h264", "aac"), "mp4");
  assert.equal(copia.outName, "viagem.mp4");
  assert.ok(copia.args.includes("copy"));
  assert.ok(copia.args.includes("+faststart"));
  assert.ok(copia.note);

  const opus = convertJob("/in/a.mkv", "a.mkv", info("h264", "opus"), "mp4");
  assert.ok(opus.args.includes("libx264"), "áudio opus não serve em MP4 para todo aparelho");

  const hevc = convertJob("/in/IMG.MOV", "IMG_0001.MOV", info("hevc", "aac", 3840, 2160), "mp4");
  assert.ok(hevc.args.includes("libx264"));
  assert.ok(hevc.args.includes("yuv420p"));
  assert.equal(hevc.args[hevc.args.indexOf("-c:a") + 1], "aac");
  assert.match(hevc.note ?? "", /1080p/);
  assert.equal(hevc.args[1], "/in/IMG.MOV");
});

test("WEBM e MP3", () => {
  const webm = convertJob("/in/a.mp4", "a.mp4", info("h264", "aac"), "webm");
  assert.equal(webm.outName, "a.webm");
  assert.ok(webm.args.includes("libvpx") && webm.args.includes("libopus"));
  assert.ok(convertJob("/in/a.webm", "a.webm", info("vp9", "opus"), "webm").args.includes("copy"));

  const mp3 = convertJob("/in/a.mp4", "show.mp4", info("h264", "aac"), "mp3");
  assert.equal(mp3.outName, "show.mp3");
  assert.equal(mp3.mime, "audio/mpeg");
  assert.ok(mp3.args.includes("-vn"));
  assert.throws(() => convertJob("/in/a.mp4", "a.mp4", info("h264", null), "mp3"), /não tem áudio/);
  assert.throws(() => convertJob("/in/a.mp3", "a.mp3", { duration: 3, video: null, audio: { codec: "mp3" } }, "mp4"), /mesmo um vídeo/);
});

test("lê tempos digitados como 1:30, 90 ou 1,5", () => {
  assert.equal(parseClock("1:30"), 90);
  assert.equal(parseClock(" 1:02:03 "), 3723);
  assert.equal(parseClock("90"), 90);
  assert.equal(parseClock("1,5"), 1.5);
  assert.equal(parseClock("0:07.25"), 7.25);
  assert.equal(parseClock("75:00"), 4500, "minutos acima de 59 no primeiro campo valem");
  assert.equal(parseClock(""), null);
  assert.ok(Number.isNaN(parseClock("1:75")), "segundos até 59");
  assert.ok(Number.isNaN(parseClock("abc")));
  assert.ok(Number.isNaN(parseClock("-5")));
  assert.ok(Number.isNaN(parseClock("1:2:3:4")));
});

test("extrair áudio: formatos, cópia sem perda e qualidade do MP3", () => {
  const aac = info("h264", "aac", 1920, 1080, 60);
  const mp3 = audioJob("/in/a.mp4", "aula.mp4", aac, { format: "mp3", quality: "maxima" });
  assert.equal(mp3.outName, "aula.mp3");
  assert.equal(mp3.mime, "audio/mpeg");
  assert.equal(mp3.args[mp3.args.indexOf("-b:a") + 1], "320k");
  assert.deepEqual(mp3.args.slice(0, 4), ["-i", "/in/a.mp4", "-map", "0:a:0"], "sem trecho não tem -ss nem -t");
  assert.equal(mp3.expectedSeconds, 60);
  assert.equal(audioJob("/in/a", "a.mp4", aac, { format: "mp3" }).args.includes("192k"), true, "padrão: alta");

  const m4a = audioJob("/in/a.mp4", "a.mp4", aac, { format: "m4a" });
  assert.equal(m4a.outName, "a.m4a");
  assert.equal(m4a.args[m4a.args.indexOf("-c:a") + 1], "copy");
  assert.match(m4a.note ?? "", /sem perder qualidade/);
  const m4aOpus = audioJob("/in/a.webm", "a.webm", info("vp9", "opus"), { format: "m4a" });
  assert.equal(m4aOpus.args[m4aOpus.args.indexOf("-c:a") + 1], "aac");

  const ogg = audioJob("/in/a.webm", "a.webm", info("vp9", "opus"), { format: "ogg" });
  assert.equal(ogg.mime, "audio/ogg");
  assert.equal(ogg.args[ogg.args.indexOf("-c:a") + 1], "copy");
  const oggAac = audioJob("/in/a.mp4", "a.mp4", aac, { format: "ogg" });
  assert.equal(oggAac.args[oggAac.args.indexOf("-c:a") + 1], "libopus");

  const wav = audioJob("/in/a.mp4", "a.mp4", aac, { format: "wav" });
  assert.equal(wav.mime, "audio/wav");
  assert.ok(wav.args.includes("pcm_s16le"));

  assert.throws(() => audioJob("/in/a", "a.mp4", info("h264", null), { format: "mp3" }), /não tem áudio/);
  assert.throws(() => audioJob("/in/a", "a.mp4", info("h264", "aac", 1920, 1080, 7200), { format: "wav" }), /WAV/);
  assert.doesNotThrow(() => audioJob("/in/a", "a.mp4", info("h264", "aac", 1920, 1080, 7200), { format: "wav", trim: { start: 0, end: 600 } }));
});

test("extrair áudio: trecho", () => {
  const v = info("h264", "aac", 1920, 1080, 200);
  const t = audioJob("/in/a.mp4", "musica.mp4", v, { format: "mp3", trim: { start: 30, end: 75 } });
  assert.equal(t.outName, "musica-trecho.mp3");
  assert.deepEqual(t.args.slice(0, 6), ["-ss", "30", "-t", "45", "-i", "/in/a.mp4"]);
  assert.equal(t.expectedSeconds, 45);

  const ateFim = audioJob("/in/a.mp4", "a.mp4", v, { format: "mp3", trim: { start: 150, end: null } });
  assert.deepEqual(ateFim.args.slice(0, 4), ["-ss", "150", "-i", "/in/a.mp4"]);
  assert.equal(ateFim.expectedSeconds, 50);

  const passaDoFim = audioJob("/in/a.mp4", "a.mp4", v, { format: "mp3", trim: { start: 190, end: 999 } });
  assert.equal(passaDoFim.args[passaDoFim.args.indexOf("-t") + 1], "10", "fim limitado à duração");

  const inteiro = audioJob("/in/a.mp4", "a.mp4", v, { format: "mp3", trim: { start: 0, end: null } });
  assert.equal(inteiro.outName, "a.mp3", "0 até o fim é o áudio inteiro");
  assert.ok(!inteiro.args.includes("-t") && !inteiro.args.includes("-ss"));

  assert.throws(() => audioJob("/in/a", "a.mp4", v, { format: "mp3", trim: { start: 80, end: 20 } }), /depois do início/);
  assert.throws(() => audioJob("/in/a", "a.mp4", v, { format: "mp3", trim: { start: 300, end: null } }), /tem 3:20/);
  assert.throws(() => audioJob("/in/a", "a.mp4", v, { format: "mp3", trim: { start: NaN, end: null } }), /1:30/);
});

test("comprimir: níveis e resolução", () => {
  const forte = compressJob("/in/a.mov", "festa.mov", info("hevc", "aac"), "forte", 480);
  assert.equal(forte.outName, "festa-comprimido.mp4");
  assert.equal(forte.args[forte.args.indexOf("-crf") + 1], "34");
  assert.equal(forte.args[forte.args.indexOf("-b:a") + 1], "64k");
  assert.match(forte.args[forte.args.indexOf("-vf") + 1], /480/);
  const mudo = compressJob("/in/a.mp4", "a.mp4", info("h264", null), "leve", 0);
  assert.ok(mudo.args.includes("-an"));
  assert.equal(mudo.args[mudo.args.indexOf("-crf") + 1], "26");
});

test("GIF: trecho, limites e paleta", () => {
  const g = gifJob("/in/a.mp4", "gato.mp4", info("h264", "aac", 1920, 1080, 8), { start: 5, duration: 5, width: 480, fps: 12 });
  assert.equal(g.outName, "gato.gif");
  assert.deepEqual(g.args.slice(0, 6), ["-ss", "5", "-t", "3", "-i", "/in/a.mp4"], "corta no fim do vídeo");
  assert.equal(g.expectedSeconds, 3);
  assert.match(g.args[g.args.indexOf("-vf") + 1], /fps=12,scale=480:-1.*palettegen.*paletteuse/);
  const base = info("h264", null, 640, 360, 8);
  assert.throws(() => gifJob("/in/a", "a.mp4", base, { start: 0, duration: 30, width: 480, fps: 12 }), /no máximo 20/);
  assert.throws(() => gifJob("/in/a", "a.mp4", base, { start: 9, duration: 3, width: 480, fps: 12 }), /tem 0:08/);
  assert.throws(() => gifJob("/in/a", "a.mp4", base, { start: 0, duration: 0, width: 480, fps: 12 }), /quantos segundos/);
});

test("mensagens de erro amigáveis", () => {
  assert.match(friendlyError("Cannot enlarge memory arrays"), /memória/);
  assert.match(friendlyError("moov atom not found"), /corrompido/);
  assert.match(friendlyError("qualquer outra coisa"), /Não foi possível processar/);
});
