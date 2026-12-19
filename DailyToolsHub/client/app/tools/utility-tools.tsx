import { Barcode, Download, QrCode } from "lucide-react";
import { useState, type FormEvent } from "react";
import { QrCodeActions } from "../components/QrCodeActions";
import { ResultCard } from "../components/results";
import { Chips, ErrorBox, Field, inputClass, Note, primaryButton, secondaryButton, SubmitButton } from "../components/ui";
import { saveBlob } from "../lib/api";
import { BARCODE_FORMATS, BarcodeError, checkBarcode, renderBarcode, type BarcodeFormat } from "../lib/barcode";
import { makeQrCode, QrError } from "../lib/qr";

/** Geradores de QR Code e de código de barras, feitos no navegador (nada vai para o servidor). */

const LOCAL_NOTE = "A imagem é gerada no seu navegador: o texto não é enviado para nenhum servidor.";

export function QrCodeGenerator() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ png: string; svg: string; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const value = text.trim();
      setResult({ ...makeQrCode(value), text: value });
    } catch (err) {
      setResult(null);
      setError(err instanceof QrError ? err.message : "Não foi possível gerar o QR Code. Tente de novo.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field id="qrText" label="Texto ou link">
          <textarea
            id="qrText"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="https://seusite.com.br ou qualquer texto"
            rows={3}
            className={`${inputClass} resize-none`}
          />
        </Field>
        <Chips
          label="Exemplos"
          options={[
            { value: "https://www.google.com", label: "Link" },
            { value: "Olá, mundo!", label: "Texto" },
            { value: "tel:+5511999999999", label: "Telefone" },
          ]}
          onPick={setText}
        />
        <SubmitButton icon={<QrCode className="size-5" aria-hidden />}>Gerar QR Code</SubmitButton>
      </form>

      <ErrorBox message={error} />

      {result && (
        <ResultCard icon={<QrCode className="size-5" />} title="QR Code pronto" subtitle="Teste apontando a câmera do celular para a tela.">
          {/* Fundo branco mesmo no modo escuro: leitores de QR precisam do contraste original. */}
          <div className="mx-auto w-fit rounded-xl border border-line bg-white p-3">
            <img src={result.png} alt={`QR Code de: ${result.text}`} className="h-auto w-48" />
          </div>
          <QrCodeActions png={result.png} svg={result.svg} fileName="qr-code" />
        </ResultCard>
      )}
      <Note>{LOCAL_NOTE}</Note>
    </div>
  );
}

type BarcodeImage = { png: string; svg: string; value: string; format: string; computed?: number };

export function BarcodeGenerator() {
  const [text, setText] = useState("");
  const [format, setFormat] = useState<BarcodeFormat>("code128");
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState<BarcodeImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = BARCODE_FORMATS.find((f) => f.code === format)!;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const checked = checkBarcode(format, text);
      const { png, svg } = await renderBarcode(checked);
      setImage({ png, svg, value: checked.value, format: checked.info.name, computed: checked.computedCheckDigit });
    } catch (err) {
      setImage(null);
      setError(err instanceof BarcodeError ? err.message : "Não foi possível gerar o código de barras. Tente de novo.");
    } finally {
      setLoading(false);
    }
  };

  const fileName = (ext: string) => `codigo-de-barras-${image!.value.replace(/[^\w-]+/g, "_").slice(0, 40)}.${ext}`;
  const downloadPng = async () => saveBlob(await (await fetch(image!.png)).blob(), fileName("png"));
  const downloadSvg = () => saveBlob(new Blob([image!.svg], { type: "image/svg+xml" }), fileName("svg"));

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field id="text" label="Texto ou número">
          <input
            id="text"
            type="text"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ex.: 7891234567895"
            className={`${inputClass} font-mono`}
          />
        </Field>
        <Chips
          label="Exemplos"
          options={["123456789", "7891234567895", "PRODUTO001"].map((v) => ({ value: v, label: v }))}
          onPick={setText}
        />
        <Field id="format" label="Formato" hint={current.hint}>
          <select id="format" value={format} onChange={(e) => setFormat(e.target.value as BarcodeFormat)} className={inputClass}>
            {BARCODE_FORMATS.map((f) => (
              <option key={f.code} value={f.code}>
                {f.name}
              </option>
            ))}
          </select>
        </Field>
        <SubmitButton loading={loading} loadingText="Gerando..." icon={<Barcode className="size-5" aria-hidden />}>
          Gerar código de barras
        </SubmitButton>
      </form>

      <ErrorBox message={error} />

      {image && (
        <ResultCard
          icon={<Barcode className="size-5" />}
          title="Código de barras pronto"
          subtitle={`${image.format} · ${image.value}`}
        >
          {/* Fundo branco mesmo no modo escuro: leitores precisam de barras pretas sobre branco. */}
          <div className="mx-auto w-fit max-w-full rounded-xl border border-line bg-white p-3">
            <img src={image.png} alt={`Código de barras ${image.format}: ${image.value}`} className="h-auto max-h-40 max-w-full" />
          </div>
          {image.computed !== undefined && (
            <p className="text-center text-sm text-muted" data-testid="verificador">
              Dígito verificador calculado: <strong className="font-mono text-fg">{image.computed}</strong>
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button type="button" onClick={downloadPng} className={primaryButton}>
              <Download className="size-4" aria-hidden />
              Baixar PNG
            </button>
            <button type="button" onClick={downloadSvg} className={secondaryButton}>
              <Download className="size-4" aria-hidden />
              Baixar SVG
            </button>
          </div>
          <Note>PNG: para etiquetas e documentos. SVG: vetor que fica nítido em qualquer tamanho, ideal para gráficas.</Note>
        </ResultCard>
      )}
      <Note>{LOCAL_NOTE}</Note>
    </div>
  );
}
