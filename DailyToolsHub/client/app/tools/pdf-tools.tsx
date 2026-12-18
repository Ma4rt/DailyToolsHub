import React, { useRef, useState } from "react";
import axios from "axios";
import { FLASK_API_URL, filenameFromDisposition, getErrorMessage, saveBlob } from "../lib/api";
import { baseName, formatBytes, loadPdfLib, openPdf, parsePageRanges, pdfBlob } from "../lib/pdf";

const button =
  "w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg font-semibold";

function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 flex gap-2">
      <span aria-hidden>❌</span>
      <span>{message}</span>
    </div>
  );
}

function SuccessBox({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="bg-green-50 border border-green-200 rounded-lg p-4 text-green-800 flex gap-2">
      <span aria-hidden>✅</span>
      <span>{children}</span>
    </div>
  );
}

function PrivacyNote() {
  return (
    <p className="text-xs text-gray-500 text-center">
      🔒 Processado no seu navegador: seus arquivos não são enviados para nenhum servidor.
    </p>
  );
}

function FilePicker({
  multiple,
  onFiles,
  label,
}: {
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  label: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const pick = (list: FileList | null) => {
    const files = Array.from(list ?? []).filter((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name));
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
        accept=".pdf,application/pdf"
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = ""; // permite escolher o mesmo arquivo de novo
        }}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="inline-flex items-center gap-2 bg-gray-900 text-white px-5 py-2.5 rounded-lg hover:bg-gray-700"
      >
        📂 {label}
      </button>
      <p className="text-sm text-gray-500 mt-2">ou arraste {multiple ? "os arquivos" : "o arquivo"} para cá</p>
    </div>
  );
}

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
      <FilePicker multiple onFiles={addFiles} label={items.length ? "Adicionar mais PDFs" : "Escolher PDFs"} />

      {items.length > 0 && (
        <ol className="space-y-2" aria-label="Ordem dos arquivos">
          {items.map((item, index) => (
            <li
              key={item.id}
              className={`flex items-center gap-3 border rounded-lg p-3 ${item.error ? "border-red-300 bg-red-50" : "border-gray-200"}`}
            >
              <span className="w-6 text-center font-semibold text-gray-500">{index + 1}</span>
              <span className="flex-1 min-w-0">
                <span className="block truncate font-medium text-gray-800">{item.file.name}</span>
                <span className={`block text-xs ${item.error ? "text-red-600" : "text-gray-500"}`}>
                  {item.error ?? (item.pages === null ? "lendo..." : `${item.pages} página(s) · ${formatBytes(item.file.size)}`)}
                </span>
              </span>
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30" aria-label={`Mover ${item.file.name} para cima`}>⬆️</button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30" aria-label={`Mover ${item.file.name} para baixo`}>⬇️</button>
              <button type="button" onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))} className="p-1.5 rounded hover:bg-gray-100" aria-label={`Remover ${item.file.name}`}>🗑️</button>
            </li>
          ))}
        </ol>
      )}

      <button type="button" className={button} disabled={busy || items.length < 2} onClick={merge}>
        {busy ? "Juntando..." : `🔗 Juntar ${items.length || ""} PDF${items.length === 1 ? "" : "s"}${totalPages ? ` (${totalPages} páginas)` : ""}`}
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
      <FilePicker onFiles={choose} label={file ? "Trocar PDF" : "Escolher PDF"} />

      {file && (
        <>
          <p className="text-center text-gray-700">
            <strong>{file.name}</strong> · {pages} página(s) · {formatBytes(file.size)}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Como dividir">
            {[
              { key: "extract", title: "Extrair páginas", hint: "Escolha quais páginas vão para um novo PDF" },
              { key: "each", title: "Uma página por arquivo", hint: "Cada página vira um PDF (baixa um .zip)" },
            ].map((option) => (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={mode === option.key}
                onClick={() => setMode(option.key as "extract" | "each")}
                className={`text-left p-4 rounded-lg border-2 transition ${
                  mode === option.key ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-blue-300"
                }`}
              >
                <span className="block font-semibold text-gray-800">{option.title}</span>
                <span className="block text-sm text-gray-600">{option.hint}</span>
              </button>
            ))}
          </div>

          {mode === "extract" && (
            <div>
              <label htmlFor="ranges" className="block text-sm font-medium text-gray-700 mb-2">Páginas</label>
              <input
                id="ranges"
                type="text"
                value={ranges}
                onChange={(e) => setRanges(e.target.value)}
                placeholder="Ex.: 1-3, 5, 8-"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Use vírgula para separar e hífen para intervalos. "8-" vai da página 8 até o fim. A ordem digitada é respeitada.
              </p>
            </div>
          )}

          <button type="button" className={button} disabled={busy} onClick={split}>
            {busy ? "Dividindo..." : "✂️ Dividir PDF"}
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

  const compress = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    const form = new FormData();
    form.append("file", file);
    form.append("level", level);
    try {
      const res = await axios.post(`${FLASK_API_URL}/convert/compress-pdf`, form, { responseType: "blob" });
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
    }
  };

  const saved = result ? Math.round((1 - result.after / result.before) * 100) : 0;

  return (
    <div className="space-y-5">
      <FilePicker
        onFiles={([f]) => {
          setFile(f);
          setResult(null);
          setError(null);
        }}
        label={file ? "Trocar PDF" : "Escolher PDF"}
      />
      {file && (
        <p className="text-center text-gray-700">
          <strong>{file.name}</strong> · {formatBytes(file.size)}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Nível de compressão">
        {LEVELS.map((option) => (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={level === option.key}
            onClick={() => setLevel(option.key)}
            className={`text-left p-4 rounded-lg border-2 transition ${
              level === option.key ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-blue-300"
            }`}
          >
            <span className="block font-semibold text-gray-800">{option.title}</span>
            <span className="block text-sm text-gray-600">{option.hint}</span>
          </button>
        ))}
      </div>

      <button type="button" className={button} disabled={busy || !file} onClick={compress}>
        {busy ? "Comprimindo..." : "🗜️ Comprimir PDF"}
      </button>
      <ErrorBox message={error} />
      {result &&
        (result.after < result.before ? (
          <SuccessBox>
            Reduzido de <strong>{formatBytes(result.before)}</strong> para <strong>{formatBytes(result.after)}</strong> ({saved}% menor). O download começou.
          </SuccessBox>
        ) : (
          <div role="status" className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-800">
            Este PDF já está otimizado: não foi possível reduzir mais sem perder conteúdo. PDFs só com texto costumam já ser pequenos;
            a compressão funciona melhor em PDFs com fotos e páginas escaneadas.
          </div>
        ))}
      <p className="text-xs text-gray-500 text-center">
        O arquivo é enviado ao servidor só para a compressão e apagado logo em seguida.
      </p>
    </div>
  );
}
