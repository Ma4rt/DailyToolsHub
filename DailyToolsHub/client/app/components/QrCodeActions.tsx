import { Download, Printer } from "lucide-react";
import { useState } from "react";
import { saveBlob } from "../lib/api";
import { inputClass, secondaryButton } from "./ui";

const QR_PRINT_SIZES = [
  { cm: 5, label: "Pequeno (5 cm)" },
  { cm: 10, label: "Médio (10 cm)" },
  { cm: 15, label: "Grande (15 cm)" },
];

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Imprime só o QR Code (com legenda opcional), numa página A4 separada do site. */
export function printQrCode(svg: string, sizeCm: number, caption: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  frame.srcdoc = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>QR Code</title><style>
    @page { size: A4; margin: 15mm; }
    html, body { margin: 0; }
    body { display: flex; flex-direction: column; align-items: center; padding-top: 10mm; font-family: Arial, sans-serif; }
    svg { width: ${sizeCm}cm; height: ${sizeCm}cm; display: block; }
    p { margin: 6mm 0 0; font-size: ${Math.max(12, sizeCm * 2.4)}pt; text-align: center; max-width: 170mm; }
  </style></head><body>${svg}${caption ? `<p>${escapeHtml(caption)}</p>` : ""}</body></html>`;
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  document.body.appendChild(frame);
}

type QrCodeActionsProps = {
  /** Imagem PNG em data URL */
  png: string;
  /** SVG (vetor) do mesmo código; sem ele, só o PNG é oferecido */
  svg: string | null;
  /** Nome do arquivo baixado, sem extensão */
  fileName: string;
  /** Texto sugerido para imprimir abaixo do código */
  defaultCaption?: string;
};

/** Botões para baixar o QR Code (PNG/SVG) e imprimir com tamanho e legenda. */
export function QrCodeActions({ png, svg, fileName, defaultCaption = "" }: QrCodeActionsProps) {
  const [printSize, setPrintSize] = useState(10);
  const [caption, setCaption] = useState(defaultCaption);

  const downloadPng = async () => {
    saveBlob(await (await fetch(png)).blob(), `${fileName}.png`);
  };
  const downloadSvg = () => {
    if (svg) saveBlob(new Blob([svg], { type: "image/svg+xml" }), `${fileName}.svg`);
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-medium text-fg">Baixar imagem</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={downloadPng}
            className="flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 font-medium text-accent-fg transition-colors hover:bg-accent-hover"
          >
            <Download className="size-4" aria-hidden />
            Baixar PNG
          </button>
          {svg && (
            <button type="button" onClick={downloadSvg} className={`${secondaryButton} py-3 text-base`}>
              <Download className="size-4" aria-hidden />
              Baixar SVG
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-subtle">
          PNG: para enviar no WhatsApp, redes sociais ou colar em documentos. SVG: vetor que fica nítido em
          qualquer tamanho, ideal para gráficas, banners e adesivos.
        </p>
      </div>

      {svg && (
        <div className="border-t border-line pt-5">
          <p className="mb-3 text-sm font-medium text-fg">Imprimir</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="qrPrintSize" className="mb-1 block text-xs text-muted">Tamanho no papel</label>
              <select
                id="qrPrintSize"
                value={printSize}
                onChange={(e) => setPrintSize(Number(e.target.value))}
                className={`${inputClass} py-2`}
              >
                {QR_PRINT_SIZES.map((s) => (
                  <option key={s.cm} value={s.cm}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="qrCaption" className="mb-1 block text-xs text-muted">Texto abaixo (opcional)</label>
              <input
                id="qrCaption"
                type="text"
                value={caption}
                maxLength={80}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Ex.: Escaneie para ver o cardápio"
                className={`${inputClass} py-2`}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => printQrCode(svg, printSize, caption.trim())}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-fg px-4 py-3 font-medium text-canvas transition-opacity hover:opacity-85"
          >
            <Printer className="size-4" aria-hidden />
            Imprimir QR Code
          </button>
          <p className="mt-2 text-xs text-subtle">
            Na janela de impressão você também pode escolher &quot;Salvar como PDF&quot;.
          </p>
        </div>
      )}
    </div>
  );
}
