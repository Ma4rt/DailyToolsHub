import axios from "axios";
import { Barcode, Download, QrCode } from "lucide-react";
import { useState, type FormEvent } from "react";
import { QrCodeActions } from "../components/QrCodeActions";
import { ResultCard } from "../components/results";
import { Chips, ErrorBox, Field, inputClass, secondaryButton, SubmitButton } from "../components/ui";
import { DJANGO_API_URL as API_URL, getErrorMessage, saveBlob } from "../lib/api";

/** Geradores de QR Code e de código de barras (imagem feita no backend Django). */

export function QrCodeGenerator() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [png, setPng] = useState<string | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError("Digite um texto ou link para gerar o QR Code.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await axios.get(`${API_URL}/api/qrcode/`, { params: { text: text.trim() } });
      const image = data?.url || data?.qrcode;
      if (typeof image !== "string") throw new Error("sem imagem");
      setPng(image);
      setSvg(typeof data.svg === "string" ? data.svg : null);
    } catch (err) {
      setPng(null);
      setSvg(null);
      setError(await getErrorMessage(err, "Não foi possível gerar o QR Code agora. Tente de novo em instantes."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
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
        <SubmitButton loading={loading} loadingText="Gerando..." icon={<QrCode className="size-5" aria-hidden />}>
          Gerar QR Code
        </SubmitButton>
      </form>

      <ErrorBox message={error} />

      {png && (
        <ResultCard icon={<QrCode className="size-5" />} title="QR Code pronto" subtitle="Teste apontando a câmera do celular para a tela.">
          {/* Fundo branco mesmo no modo escuro: leitores de QR precisam do contraste original. */}
          <div className="mx-auto w-fit rounded-xl border border-line bg-white p-3">
            <img src={png} alt={`QR Code de: ${text.trim()}`} className="h-auto w-48" />
          </div>
          <QrCodeActions png={png} svg={svg} fileName="qr-code" />
        </ResultCard>
      )}
    </div>
  );
}

const BARCODE_FORMATS = [
  { code: "code128", name: "Code 128", hint: "Aceita letras, números e símbolos." },
  { code: "code39", name: "Code 39", hint: "Letras maiúsculas, números e - . $ / + % espaço." },
  { code: "ean13", name: "EAN-13", hint: "12 ou 13 dígitos (padrão de produtos no varejo)." },
  { code: "ean8", name: "EAN-8", hint: "7 ou 8 dígitos." },
  { code: "upca", name: "UPC-A", hint: "11 ou 12 dígitos." },
  { code: "upce", name: "UPC-E", hint: "6 a 8 dígitos." },
  { code: "itf14", name: "ITF-14", hint: "13 ou 14 dígitos (caixas de embarque)." },
  { code: "databar", name: "DataBar", hint: "Números (GS1 DataBar)." },
];

type BarcodeImage = { src: string; type: string; text: string; format: string };

export function BarcodeGenerator() {
  const [text, setText] = useState("");
  const [format, setFormat] = useState("code128");
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState<BarcodeImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = BARCODE_FORMATS.find((f) => f.code === format)!;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError("Digite o texto ou número do código de barras.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await axios.get(`${API_URL}/api/barcode/`, { params: { text: text.trim(), type: format } });
      if (!data?.image_base64) throw new Error("sem imagem");
      const type = data.content_type || "image/png";
      setImage({ src: `data:${type};base64,${data.image_base64}`, type, text: text.trim(), format: current.name });
    } catch (err) {
      setImage(null);
      setError(await getErrorMessage(err, "Não foi possível gerar o código de barras agora. Tente de novo em instantes."));
    } finally {
      setLoading(false);
    }
  };

  const download = async () => {
    if (!image) return;
    const ext = image.type.includes("svg") ? "svg" : "png";
    const name = `codigo-de-barras-${image.text.replace(/[^\w-]+/g, "_").slice(0, 40)}.${ext}`;
    saveBlob(await (await fetch(image.src)).blob(), name);
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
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
          <select id="format" value={format} onChange={(e) => setFormat(e.target.value)} className={inputClass}>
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
          subtitle={`${image.format} · ${image.text}`}
          actions={
            <button type="button" onClick={download} className={secondaryButton}>
              <Download className="size-4" aria-hidden />
              Baixar imagem
            </button>
          }
        >
          {/* Fundo branco mesmo no modo escuro: leitores precisam de barras pretas sobre branco. */}
          <div className="mx-auto w-fit max-w-full rounded-xl border border-line bg-white p-3">
            <img src={image.src} alt={`Código de barras ${image.format}: ${image.text}`} className="h-auto max-w-full" />
          </div>
        </ResultCard>
      )}
    </div>
  );
}
