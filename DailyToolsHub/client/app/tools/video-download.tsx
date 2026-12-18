import { AudioLines, Download, Film, Link as LinkIcon } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { ProgressBar } from "../components/files";
import { ChoiceCards, ErrorBox, Field, inputClass, SubmitButton, SuccessBox, WarningBox } from "../components/ui";
import { FLASK_API_URL as API_URL, filenameFromDisposition, saveBlob, wakeServer } from "../lib/api";

const QUALITIES = [
  { value: "alta", title: "Alta", hint: "até 1080p Full HD" },
  { value: "media", title: "Média", hint: "até 720p HD" },
  { value: "baixa", title: "Baixa", hint: "até 480p (arquivo menor)" },
];

const FORMATS = [
  { value: "video", title: "Vídeo (MP4)", icon: <Film className="size-5" /> },
  { value: "audio", title: "Áudio (MP3)", icon: <AudioLines className="size-5" /> },
];

export function VideoDownload() {
  useEffect(() => wakeServer(API_URL), []); // o servidor dorme quando fica sem uso: acorda enquanto a pessoa cola o link
  const [url, setUrl] = useState("");
  const [quality, setQuality] = useState("alta");
  const [format, setFormat] = useState("video");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const handleDownload = async (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError("Cole o link do vídeo.");
      return;
    }
    setLoading(true);
    setProgress(0);
    setError(null);
    setDone(null);

    try {
      let response: Response;
      try {
        response = await fetch(`${API_URL}/download/video`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: url.trim(), tipo: format, qualidade: quality }),
        });
      } catch {
        throw new Error("Não foi possível conectar ao servidor. Tente de novo em instantes.");
      }
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Não foi possível baixar. Confira o link.");
      }
      const total = Number(response.headers.get("content-length")) || 0;
      let loaded = 0;
      const reader = response.body!.getReader();
      const chunks: BlobPart[] = [];
      while (true) {
        const { done: end, value } = await reader.read();
        if (end) break;
        chunks.push(value);
        loaded += value.length;
        if (total) setProgress(Math.round((loaded / total) * 100));
      }
      const filename = filenameFromDisposition(
        response.headers.get("content-disposition"),
        format === "audio" ? `audio_${Date.now()}.mp3` : `video_${Date.now()}.mp4`,
      );
      saveBlob(new Blob(chunks), filename);
      setDone(filename);
    } catch (err: any) {
      setError(err.message || "Não foi possível baixar. Confira o link.");
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleDownload} className="space-y-5" noValidate>
        <Field id="youtube-url" label="Link do vídeo">
          <div className="relative">
            <LinkIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
            <input
              type="url"
              id="youtube-url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError(null);
                setDone(null);
              }}
              placeholder="https://..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </Field>

        <div>
          <p className="mb-2 text-sm font-medium text-fg">Formato</p>
          <ChoiceCards label="Formato do download" value={format} onChange={setFormat} options={FORMATS} />
        </div>

        {format === "video" && (
          <div>
            <p className="mb-2 text-sm font-medium text-fg">Qualidade</p>
            <ChoiceCards label="Qualidade do vídeo" columns={3} value={quality} onChange={setQuality} options={QUALITIES} />
          </div>
        )}

        <SubmitButton
          loading={loading}
          loadingText={progress > 0 ? `Baixando... ${progress}%` : "Preparando o download..."}
          disabled={!url.trim()}
          icon={<Download className="size-5" aria-hidden />}
        >
          {format === "audio" ? "Baixar áudio" : "Baixar vídeo"}
        </SubmitButton>

        {loading && <ProgressBar value={progress > 0 ? progress : undefined} label="Progresso do download" />}
      </form>

      <ErrorBox message={error} />
      {done && (
        <SuccessBox>
          Download concluído: <strong className="break-all">{done}</strong>
        </SuccessBox>
      )}

      <WarningBox>
        <strong>Aviso:</strong> use apenas para vídeos que você tem permissão para baixar. Respeite os direitos autorais e
        os termos de uso de cada site.
      </WarningBox>
    </div>
  );
}
