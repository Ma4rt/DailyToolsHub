import axios from "axios";
import { ArrowDown, ArrowUp, Combine, FileText, Minimize2, Scissors, Trash } from "lucide-react";
import { useEffect, useState } from "react";
import { FileDrop, PrivacyNote } from "../components/files";
import { Busy, ChoiceCards, ErrorBox, Field, inputClass, primaryButton, SuccessBox, WarningBox } from "../components/ui";
import { FLASK_API_URL, filenameFromDisposition, getErrorMessage, retryWhenServerWakes, saveBlob, wakeServer } from "../lib/api";
import { baseName, formatBytes, loadPdfLib, openPdf, parsePageRanges, pdfBlob } from "../lib/pdf";

const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

function PdfDrop({ multiple, onFiles, label }: { multiple?: boolean; onFiles: (files: File[]) => void; label: string }) {
  return (
    <FileDrop
      accept=".pdf,application/pdf"
      multiple={multiple}
      filter={isPdf}
      onFiles={onFiles}
      label={label}
      hint={`ou arraste ${multiple ? "os arquivos" : "o arquivo"} para cá`}
      icon={<FileText className="size-6" strokeWidth={1.75} />}
    />
  );
}

function FileInfo({ name, detail }: { name: string; detail: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/60 px-4 py-3">
      <FileText className="size-5 shrink-0 text-accent-text" aria-hidden />
      <span className="min-w-0 flex-1 truncate font-medium text-fg">{name}</span>
      <span className="shrink-0 text-sm text-muted">{detail}</span>
    </div>
  );
}

const iconButton = "grid size-8 place-items-center rounded-lg text-subtle transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent";

// ---------------------------------------------------------------------------- Juntar

type MergeItem = { id: number; file: File; pages: number | null; error: string | null };
let nextId = 1;

export function MergePdf() {
  const [items, setItems] = useState<MergeItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const addFiles = async (files: File[]) => {
    setError(null);
    setDone(null);
    const added = files.map((file) => ({ id: nextId++, file, pages: null, error: null }) as MergeItem);
    setItems((prev) => [...prev, ...added]);
    for (const item of added) {
      try {
        const doc = await openPdf(item.file);
        const pages = doc.getPageCount();
        setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, pages } : i)));
      } catch (err: any) {
        setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, error: err.message } : i)));
      }
    }
  };

  const move = (index: number, delta: number) =>
    setItems((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const merge = async () => {
    setError(null);
    setDone(null);
    if (items.length < 2) return setError("Adicione pelo menos 2 PDFs para juntar.");
    if (items.some((i) => i.error)) return setError("Remova os arquivos com erro antes de juntar.");
    setBusy(true);
    try {
      const { PDFDocument } = await loadPdfLib();
      const output = await PDFDocument.create();
      for (const item of items) {
        const doc = await openPdf(item.file);
        const pages = await output.copyPages(doc, doc.getPageIndices());
        pages.forEach((page) => output.addPage(page));
      }
      const bytes = await output.save();
      saveBlob(pdfBlob(bytes), "pdf_unido.pdf");
      setDone(`PDF unido com ${output.getPageCount()} páginas (${formatBytes(bytes.length)}). O download começou.`);
    } catch (err: any) {
      setError(err.message || "Não foi possível juntar os PDFs.");
    } finally {
      setBusy(false);
    }
  };

  const totalPages = items.reduce((sum, i) => sum + (i.pages ?? 0), 0);

  return (
    <div className="space-y-5">
      <PdfDrop multiple onFiles={addFiles} label={items.length ? "Adicionar mais PDFs" : "Escolher PDFs"} />

      {items.length > 0 && (
        <ol className="space-y-2" aria-label="Ordem dos arquivos">
          {items.map((item, index) => (
            <li
              key={item.id}
              className={`flex items-center gap-3 rounded-xl border p-3 ${item.error ? "border-danger-line bg-danger-soft" : "border-line bg-surface"}`}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-semibold text-muted">{index + 1}</span>
              <span className="flex-1 min-w-0">
                <span className="block truncate font-medium text-fg">{item.file.name}</span>
                <span className={`block text-xs ${item.error ? "text-danger" : "text-subtle"}`}>
                  {item.error ?? (item.pages === null ? "lendo..." : `${item.pages} página(s) · ${formatBytes(item.file.size)}`)}
                </span>
              </span>
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className={iconButton} aria-label={`Mover ${item.file.name} para cima`}><ArrowUp className="size-4" aria-hidden /></button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} className={iconButton} aria-label={`Mover ${item.file.name} para baixo`}><ArrowDown className="size-4" aria-hidden /></button>
              <button type="button" onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))} className={`${iconButton} hover:text-danger`} aria-label={`Remover ${item.file.name}`}><Trash className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ol>
      )}

      <button type="button" className={primaryButton} disabled={busy || items.length < 2} onClick={merge}>
        <Busy busy={busy} busyText="Juntando..." icon={<Combine className="size-5" aria-hidden />}>
          {`Juntar ${items.length || ""} PDF${items.length === 1 ? "" : "s"}${totalPages ? ` (${totalPages} páginas)` : ""}`}
        </Busy>
      </button>
      <ErrorBox message={error} />
      {done && <SuccessBox>{done}</SuccessBox>}
      <PrivacyNote />
    </div>
  );
}

// ---------------------------------------------------------------------------- Dividir

export function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState(0);
  const [mode, setMode] = useState<"extract" | "each">("extract");
  const [ranges, setRanges] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const choose = async ([selected]: File[]) => {
    setError(null);
    setDone(null);
    setFile(null);
    setPages(0);
    try {
      const doc = await openPdf(selected);
      setFile(selected);
      setPages(doc.getPageCount());
      setRanges(`1-${doc.getPageCount()}`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const split = async () => {
    if (!file) return;
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      const { PDFDocument } = await loadPdfLib();
      const source = await openPdf(file);
      const name = baseName(file.name);
      if (mode === "extract") {
        const indices = parsePageRanges(ranges, pages);
        const output = await PDFDocument.create();
        (await output.copyPages(source, indices)).forEach((p) => output.addPage(p));
        saveBlob(pdfBlob(await output.save()), `${name}_paginas_${ranges.replace(/\s+/g, "").replace(/,/g, "_")}.pdf`);
        setDone(`Novo PDF com ${indices.length} página(s). O download começou.`);
      } else {
        const { zipSync } = await import("fflate");
        const files: Record<string, Uint8Array> = {};
        const digits = String(pages).length;
        for (let i = 0; i < pages; i++) {
          const output = await PDFDocument.create();
          const [page] = await output.copyPages(source, [i]);
          output.addPage(page);
          files[`${name}_pagina_${String(i + 1).padStart(digits, "0")}.pdf`] = await output.save();
        }
        const zip = zipSync(files, { level: 0 }); // PDFs já são comprimidos
        saveBlob(new Blob([zip as BlobPart], { type: "application/zip" }), `${name}_paginas.zip`);
        setDone(`${pages} arquivos PDF (um por página) em um arquivo .zip. O download começou.`);
      }
    } catch (err: any) {
      setError(err.message || "Não foi possível dividir o PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PdfDrop onFiles={choose} label={file ? "Trocar PDF" : "Escolher PDF"} />

      {file && (
        <>
          <FileInfo name={file.name} detail={`${pages} página(s) · ${formatBytes(file.size)}`} />

          <ChoiceCards
            label="Como dividir"
            value={mode}
            onChange={setMode}
            options={[
              { value: "extract", title: "Extrair páginas", hint: "Escolha quais páginas vão para um novo PDF" },
              { value: "each", title: "Uma página por arquivo", hint: "Cada página vira um PDF (baixa um .zip)" },
            ]}
          />

          {mode === "extract" && (
            <Field
              id="ranges"
              label="Páginas"
              hint={'Use vírgula para separar e hífen para intervalos. "8-" vai da página 8 até o fim. A ordem digitada é respeitada.'}
            >
              <input
                id="ranges"
                type="text"
                value={ranges}
                onChange={(e) => setRanges(e.target.value)}
                placeholder="Ex.: 1-3, 5, 8-"
                className={`${inputClass} font-mono`}
              />
            </Field>
          )}

          <button type="button" className={primaryButton} disabled={busy} onClick={split}>
            <Busy busy={busy} busyText="Dividindo..." icon={<Scissors className="size-5" aria-hidden />}>
              Dividir PDF
            </Busy>
          </button>
        </>
      )}
      <ErrorBox message={error} />
      {done && <SuccessBox>{done}</SuccessBox>}
      <PrivacyNote />
    </div>
  );
}

// ---------------------------------------------------------------------------- Comprimir (servidor)

const LEVELS = [
  { key: "leve", title: "Leve", hint: "Qualidade quase igual, redução menor" },
  { key: "recomendada", title: "Recomendada", hint: "Bom equilíbrio entre tamanho e qualidade" },
  { key: "forte", title: "Forte", hint: "Arquivo bem menor, imagens com menos qualidade" },
];

export function CompressPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState("recomendada");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ before: number; after: number } | null>(null);
  const [waking, setWaking] = useState(false);
  useEffect(() => wakeServer(FLASK_API_URL), []);

  const compress = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    const form = new FormData();
    form.append("file", file);
    form.append("level", level);
    try {
      const res = await retryWhenServerWakes(
        FLASK_API_URL,
        () => axios.post(`${FLASK_API_URL}/convert/compress-pdf`, form, { responseType: "blob" }),
        () => setWaking(true),
      );
      const before = Number(res.headers["x-original-size"]) || file.size;
      const after = Number(res.headers["x-compressed-size"]) || res.data.size;
      setResult({ before, after });
      if (after < before) {
        saveBlob(res.data, filenameFromDisposition(res.headers["content-disposition"], `${baseName(file.name)}_comprimido.pdf`));
      }
    } catch (err: any) {
      setError(await getErrorMessage(err, "Não foi possível comprimir o PDF."));
    } finally {
      setBusy(false);
      setWaking(false);
    }
  };

  const saved = result ? Math.round((1 - result.after / result.before) * 100) : 0;

  return (
    <div className="space-y-5">
      <PdfDrop
        onFiles={([f]) => {
          setFile(f);
          setResult(null);
          setError(null);
        }}
        label={file ? "Trocar PDF" : "Escolher PDF"}
      />
      {file && (
        <FileInfo name={file.name} detail={formatBytes(file.size)} />
      )}

      <ChoiceCards
        label="Nível de compressão"
        columns={3}
        value={level}
        onChange={setLevel}
        options={LEVELS.map((o) => ({ value: o.key, title: o.title, hint: o.hint }))}
      />

      <button type="button" className={primaryButton} disabled={busy || !file} onClick={compress}>
        <Busy busy={busy} busyText={waking ? "Acordando o servidor (pode levar até 1 minuto)..." : "Comprimindo..."} icon={<Minimize2 className="size-5" aria-hidden />}>
          Comprimir PDF
        </Busy>
      </button>
      <ErrorBox message={error} />
      {result &&
        (result.after < result.before ? (
          <SuccessBox>
            Reduzido de <strong>{formatBytes(result.before)}</strong> para <strong>{formatBytes(result.after)}</strong> ({saved}% menor). O download começou.
          </SuccessBox>
        ) : (
          <WarningBox>
            Este PDF já está otimizado: não foi possível reduzir mais sem perder conteúdo. PDFs só com texto costumam já ser pequenos;
            a compressão funciona melhor em PDFs com fotos e páginas escaneadas.
          </WarningBox>
        ))}
      <PrivacyNote>O arquivo é enviado ao servidor só para a compressão e apagado logo em seguida.</PrivacyNote>
    </div>
  );
}
