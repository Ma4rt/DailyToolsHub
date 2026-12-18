import axios from "axios";
import { ArrowDown, ArrowUp, Download, FileImage, FileText, FileType, Repeat, Trash } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { FileDrop, PrivacyNote } from "../components/files";
import { ChoiceCards, ErrorBox, SubmitButton, SuccessBox } from "../components/ui";
import { FLASK_API_URL as API_URL, filenameFromDisposition, getErrorMessage, retryWhenServerWakes, saveBlob, wakeServer } from "../lib/api";
import { isImageFile } from "../lib/image";
import { baseName, formatBytes, imagesToPdf, pdfBlob, txtFileToPdf } from "../lib/pdf";

type Conversion = {
  value: string;
  label: string;
  accept: string;
  /** Confere a extensão/tipo antes de aceitar o arquivo */
  test: (f: File) => boolean;
  out: string;
  multiple?: boolean;
  pick: string;
  hint: string;
  icon: ReactNode;
  /** Conversão feita no navegador: o arquivo não sai do aparelho. Sem isso, vai para o servidor. */
  local?: (files: File[], onProgress: (done: number) => void) => Promise<{ blob: Blob; name: string }>;
};

const iconButton =
  "grid size-8 place-items-center rounded-lg text-subtle transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent";

const icon = (Icon: typeof FileText) => <Icon className="size-6" strokeWidth={1.75} />;

const CONVERSIONS: Conversion[] = [
  {
    value: "pdf-to-docx",
    label: "PDF para Word",
    accept: ".pdf,application/pdf",
    test: (f) => /\.pdf$/i.test(f.name) || f.type === "application/pdf",
    out: "docx",
    pick: "Escolher PDF",
    hint: "ou arraste o PDF para cá",
    icon: icon(FileText),
  },
  {
    value: "docx-to-pdf",
    label: "Word para PDF",
    accept: ".docx",
    test: (f) => /\.docx$/i.test(f.name),
    out: "pdf",
    pick: "Escolher arquivo do Word",
    hint: "ou arraste o .docx para cá",
    icon: icon(FileType),
  },
  {
    value: "txt-to-pdf",
    label: "TXT para PDF",
    accept: ".txt,text/plain",
    test: (f) => /\.txt$/i.test(f.name) || f.type === "text/plain",
    out: "pdf",
    pick: "Escolher arquivo .txt",
    hint: "ou arraste o arquivo de texto para cá",
    icon: icon(FileText),
    local: async ([file]) => ({ blob: pdfBlob(await txtFileToPdf(file)), name: `${baseName(file.name)}.pdf` }),
  },
  {
    value: "images-to-pdf",
    label: "Imagens para PDF",
    accept: "image/*,.heic,.heif",
    test: isImageFile,
    out: "pdf",
    multiple: true,
    pick: "Escolher imagens",
    hint: "ou arraste as imagens para cá (cada uma vira uma página)",
    icon: icon(FileImage),
    local: async (files, onProgress) => ({ blob: pdfBlob(await imagesToPdf(files, onProgress)), name: "imagens.pdf" }),
  },
];

export function DocumentConverter({ only }: { only?: string }) {
  const [selected, setSelected] = useState(only ?? CONVERSIONS[0].value);
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [waking, setWaking] = useState(false);
  const [download, setDownload] = useState<{ url: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const conversion = CONVERSIONS.find((c) => c.value === selected)!;

  const clearDownload = () =>
    setDownload((d) => {
      if (d) URL.revokeObjectURL(d.url);
      return null;
    });
  useEffect(() => clearDownload, []);
  useEffect(() => {
    if (!conversion.local) wakeServer(API_URL);
  }, [conversion]);

  const selectConversion = (value: string) => {
    setSelected(value);
    setFiles([]);
    clearDownload();
    setError(null);
  };

  const choose = (picked: File[]) => {
    setFiles((prev) => (conversion.multiple ? [...prev, ...picked] : picked));
    clearDownload();
    setError(null);
  };

  const move = (index: number, delta: number) =>
    setFiles((prev) => {
      const next = [...prev];
      [next[index], next[index + delta]] = [next[index + delta], next[index]];
      return next;
    });

  const finish = (blob: Blob, name: string) => {
    saveBlob(blob, name);
    setDownload({ url: URL.createObjectURL(blob), name });
  };

  const handleConversion = async (e: FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      setError(conversion.multiple ? "Escolha pelo menos uma imagem." : "Escolha o arquivo que você quer converter.");
      return;
    }
    setLoading(true);
    setError(null);
    clearDownload();
    if (conversion.local) {
      setProgress(0);
      try {
        const { blob, name } = await conversion.local(files, setProgress);
        finish(blob, name);
      } catch (err: any) {
        setError(err?.message || "Não foi possível converter o arquivo.");
      } finally {
        setLoading(false);
      }
      return;
    }
    const formData = new FormData();
    if (conversion.multiple) files.forEach((file) => formData.append("files", file));
    else formData.append("file", files[0]);
    try {
      const res = await retryWhenServerWakes(
        API_URL,
        () => axios.post(`${API_URL}/convert/${selected}`, formData, { responseType: "blob" }),
        () => setWaking(true),
      );
      const name = filenameFromDisposition(res.headers["content-disposition"], `arquivo_convertido.${conversion.out}`);
      finish(new Blob([res.data], { type: String(res.headers["content-type"] ?? "") }), name);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Não foi possível converter o arquivo. Tente de novo em instantes."));
    } finally {
      setLoading(false);
      setWaking(false);
    }
  };

  return (
    <form onSubmit={handleConversion} className="space-y-5" noValidate>
      {!only && (
        <ChoiceCards
          label="Tipo de conversão"
          value={selected}
          onChange={selectConversion}
          options={CONVERSIONS.map((c) => ({ value: c.value, title: c.label, icon: c.icon }))}
        />
      )}

      <FileDrop
        key={selected}
        accept={conversion.accept}
        multiple={conversion.multiple}
        filter={conversion.test}
        onFiles={choose}
        label={files.length && conversion.multiple ? "Adicionar mais imagens" : files.length ? "Trocar arquivo" : conversion.pick}
        hint={conversion.hint}
        icon={conversion.icon}
        disabled={loading}
        testId="document-input"
      />

      {files.length > 0 && (
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface" aria-label="Arquivos escolhidos">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-3 px-4 py-2 text-sm">
              {conversion.multiple && <span className="w-5 shrink-0 text-center text-xs font-medium text-subtle">{i + 1}</span>}
              <span className="min-w-0 flex-1 truncate font-medium text-fg">{f.name}</span>
              <span className="shrink-0 text-muted">{formatBytes(f.size)}</span>
              {conversion.multiple && (
                <span className="flex shrink-0">
                  <button type="button" onClick={() => move(i, -1)} disabled={loading || i === 0} className={iconButton} aria-label={`Mover ${f.name} para cima`}><ArrowUp className="size-4" aria-hidden /></button>
                  <button type="button" onClick={() => move(i, 1)} disabled={loading || i === files.length - 1} className={iconButton} aria-label={`Mover ${f.name} para baixo`}><ArrowDown className="size-4" aria-hidden /></button>
                  <button type="button" onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))} disabled={loading} className={`${iconButton} hover:text-danger`} aria-label={`Remover ${f.name}`}><Trash className="size-4" aria-hidden /></button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <SubmitButton loading={loading} loadingText={
          waking
            ? "Acordando o servidor (pode levar até 1 minuto)..."
            : conversion.local && files.length > 1
              ? `Processando ${Math.min(progress + 1, files.length)} de ${files.length}...`
              : "Convertendo..."
        } icon={<Repeat className="size-5" aria-hidden />}>
        Converter {conversion.label.replace(/^.* para /, "para ")}
      </SubmitButton>

      <ErrorBox message={error} />

      {download && (
        <SuccessBox>
          <span className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Pronto! O download de <strong className="break-all">{download.name}</strong> começou.
            </span>
            <a
              href={download.url}
              download={download.name}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 font-medium text-accent-fg transition-colors hover:bg-accent-hover"
            >
              <Download className="size-4" aria-hidden />
              Baixar de novo
            </a>
          </span>
        </SuccessBox>
      )}

      {conversion.local ? (
        <PrivacyNote />
      ) : (
        <PrivacyNote>O arquivo é enviado ao servidor só para a conversão e não fica guardado lá.</PrivacyNote>
      )}
    </form>
  );
}
