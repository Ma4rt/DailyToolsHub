import React, { useState } from "react";
import axios from "axios";
import { DJANGO_API_URL as API_URL, getErrorMessage, saveBlob } from "../lib/api";
import { ResultTable } from "../components/ResultTable";

// Componente para Consulta CNPJ
export function CnpjConsult() {
  const [cnpj, setCnpj] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cnpj.trim()) {
      setError("Digite um CNPJ válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/cnpj/`, {
        params: { cnpj: cnpj.replace(/\D/g, "") }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao consultar CNPJ."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="cnpj" className="block text-sm font-medium text-gray-700 mb-2">
            CNPJ
          </label>
          <input
            type="text"
            id="cnpj"
            value={cnpj}
            onChange={(e) => setCnpj(e.target.value)}
            placeholder="00.000.000/0000-00"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          />
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Consultando...
            </>
          ) : (
            <>
              <span className="text-xl">🔍</span>
              Consultar CNPJ
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            Resultado da Consulta
          </h3>
          <ResultTable data={result} />
        </div>
      )}
    </div>
  );
}

// Componente para Geração de Pessoa Fake
export function FakerGenerator() {
  const [fields, setFields] = useState("name,cpf");
  const [locale, setLocale] = useState("pt_BR");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/faker/`, {
        params: { fields, locale }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao gerar pessoa fake."));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickGenerate = (preset: string) => {
    setFields(preset);
    setLocale("pt_BR");
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Presets rápidos */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Presets Rápidos</label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleQuickGenerate("name,cpf")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            Nome + CPF
          </button>
          <button
            type="button"
            onClick={() => handleQuickGenerate("name,email,phone")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            Nome + Email + Telefone
          </button>
          <button
            type="button"
            onClick={() => handleQuickGenerate("name,cpf,email,phone,address")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            Completo
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="fields" className="block text-sm font-medium text-gray-700 mb-2">
            Campos (separados por vírgula)
          </label>
          <input
            type="text"
            id="fields"
            value={fields}
            onChange={(e) => setFields(e.target.value)}
            placeholder="name,cpf,email,phone"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          />
          <p className="text-xs text-gray-500 mt-1">
            Campos disponíveis: name, cpf, email, phone, address, company, job, etc.
          </p>
        </div>

        <div>
          <label htmlFor="locale" className="block text-sm font-medium text-gray-700 mb-2">
            Localização
          </label>
          <select
            id="locale"
            value={locale}
            onChange={(e) => setLocale(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          >
            <option value="pt_BR">Português (Brasil)</option>
            <option value="en_US">English (US)</option>
            <option value="es_ES">Español (España)</option>
          </select>
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Gerando...
            </>
          ) : (
            <>
              <span className="text-xl">🎲</span>
              Gerar Pessoa Fake
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            Pessoa Gerada
          </h3>
          <ResultTable data={result} />
        </div>
      )}
    </div>
  );
}

// Componente para Consulta IP
export function GeoIpConsult() {
  const [ip, setIp] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ip.trim()) {
      setError("Digite um IP válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/geoip/`, {
        params: { ip: ip.trim() }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao consultar IP."));
    } finally {
      setLoading(false);
    }
  };

  const handleMyIp = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/geoip/`, {
        params: { ip: "me" }
      });
      setResult(response.data);
      setIp("me");
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao obter seu IP."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="ip" className="block text-sm font-medium text-gray-700 mb-2">
            Endereço IP
          </label>
          <input
            type="text"
            id="ip"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder="192.168.1.1"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="animate-spin text-xl">🔄</span>
                Consultando...
              </>
            ) : (
              <>
                <span className="text-xl">🔍</span>
                Consultar IP
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleMyIp}
            className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all disabled:opacity-50"
            disabled={loading}
          >
            <span className="text-xl">📍</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            Informações do IP
          </h3>
          <ResultTable data={result} />
        </div>
      )}
    </div>
  );
}

// Componente para FIPE Marcas
export function FipeBrands() {
  const [brandId, setBrandId] = useState("1");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandId.trim()) {
      setError("Selecione um tipo de veículo.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/fipe/brands/`, {
        params: { id: brandId.trim() }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao consultar marca FIPE."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="brandId" className="block text-sm font-medium text-gray-700 mb-2">
            Tipo de veículo
          </label>
          <select
            id="brandId"
            value={brandId}
            onChange={(e) => setBrandId(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          >
            <option value="1">🚗 Carros</option>
            <option value="2">🏍️ Motos</option>
            <option value="3">🚚 Caminhões</option>
          </select>
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Consultando...
            </>
          ) : (
            <>
              <span className="text-xl">🔍</span>
              Listar Marcas
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            Marcas encontradas {Array.isArray(result) && `(${result.length})`}
          </h3>
          {Array.isArray(result) ? (
            <div className="flex flex-wrap gap-2 max-h-80 overflow-y-auto">
              {result.map((b: any) => (
                <span key={b.id} className="px-3 py-1 bg-white border border-green-200 rounded-full text-sm text-green-800">
                  {b.brand}
                </span>
              ))}
            </div>
          ) : (
            <ResultTable data={result} />
          )}
        </div>
      )}
    </div>
  );
}

const QR_PRINT_SIZES = [
  { cm: 5, label: "Pequeno (5 cm)" },
  { cm: 10, label: "Médio (10 cm)" },
  { cm: 15, label: "Grande (15 cm)" },
];

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Imprime só o QR Code (com legenda opcional), numa página A4 separada do site. */
function printQrCode(svg: string, sizeCm: number, caption: string) {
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

// Componente para QR Code
export function QrCodeGenerator() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [printSize, setPrintSize] = useState(10);
  const [caption, setCaption] = useState("");

  const downloadPng = async () => {
    if (result) saveBlob(await (await fetch(result)).blob(), "qr-code.png");
  };
  const downloadSvg = () => {
    if (svg) saveBlob(new Blob([svg], { type: "image/svg+xml" }), "qr-code.svg");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError("Digite um texto para gerar o QR Code.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setSvg(null);

    try {
      const response = await axios.get(`${API_URL}/api/qrcode/`, {
        params: { text: text.trim() }
      });
      setResult(response.data.url || response.data.qrcode || response.data);
      setSvg(typeof response.data.svg === "string" ? response.data.svg : null);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao gerar QR Code."));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickText = (quickText: string) => {
    setText(quickText);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Textos rápidos */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Textos Rápidos</label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleQuickText("https://www.google.com")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            Google
          </button>
          <button
            type="button"
            onClick={() => handleQuickText("Olá, mundo!")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            Olá Mundo
          </button>
          <button
            type="button"
            onClick={() => handleQuickText("+5511999999999")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            Telefone
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="qrText" className="block text-sm font-medium text-gray-700 mb-2">
            Texto ou URL
          </label>
          <textarea
            id="qrText"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Digite o texto ou URL para gerar o QR Code..."
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors resize-none text-gray-900 bg-white"
          />
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Gerando...
            </>
          ) : (
            <>
              <span className="text-xl">🔳</span>
              Gerar QR Code
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            QR Code Gerado
          </h3>
          <div className="text-center">
            {typeof result === "string" ? (
              <img 
                src={result} 
                alt="QR Code" 
                className="mx-auto max-w-48 h-auto border border-gray-200 rounded-lg shadow-sm"
              />
            ) : (
              <div className="text-red-600">
                <p>Erro: Formato de resposta inválido</p>
                <p className="text-xs mt-1">Resposta: {JSON.stringify(result)}</p>
              </div>
            )}
            <p className="text-sm text-gray-600 mt-2">
              Escaneie o QR Code com seu smartphone
            </p>
          </div>

          {typeof result === "string" && (
            <div className="mt-6 space-y-5">
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Baixar imagem</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={downloadPng}
                    className="flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors"
                  >
                    ⬇️ Baixar PNG
                  </button>
                  {svg && (
                    <button
                      type="button"
                      onClick={downloadSvg}
                      className="flex items-center justify-center gap-2 bg-white text-green-700 border border-green-600 py-3 px-4 rounded-lg hover:bg-green-100 transition-colors"
                    >
                      ⬇️ Baixar SVG
                    </button>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  PNG: para enviar no WhatsApp, redes sociais ou colar em documentos. SVG: vetor que fica nítido em
                  qualquer tamanho, ideal para gráficas, banners e adesivos.
                </p>
              </div>

              {svg && (
                <div className="border-t border-green-200 pt-5">
                  <p className="text-sm font-medium text-gray-700 mb-3">Imprimir</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="qrPrintSize" className="block text-xs text-gray-600 mb-1">Tamanho no papel</label>
                      <select
                        id="qrPrintSize"
                        value={printSize}
                        onChange={(e) => setPrintSize(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                      >
                        {QR_PRINT_SIZES.map((s) => (
                          <option key={s.cm} value={s.cm}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="qrCaption" className="block text-xs text-gray-600 mb-1">Texto abaixo (opcional)</label>
                      <input
                        id="qrCaption"
                        type="text"
                        value={caption}
                        maxLength={80}
                        onChange={(e) => setCaption(e.target.value)}
                        placeholder="Ex.: Escaneie para ver o cardápio"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => printQrCode(svg, printSize, caption.trim())}
                    className="mt-3 w-full flex items-center justify-center gap-2 bg-gray-800 text-white py-3 px-4 rounded-lg hover:bg-gray-900 transition-colors"
                  >
                    🖨️ Imprimir QR Code
                  </button>
                  <p className="text-xs text-gray-500 mt-2">
                    Na janela de impressão você também pode escolher &quot;Salvar como PDF&quot;.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Componente para Consulta CEP
export function CepConsult() {
  const [cep, setCep] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cep.trim()) {
      setError("Digite um CEP válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/cep/`, {
        params: { cep: cep.replace(/\D/g, "") }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao consultar CEP."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="cep" className="block text-sm font-medium text-gray-700 mb-2">
            CEP
          </label>
          <input
            type="text"
            id="cep"
            value={cep}
            onChange={(e) => setCep(e.target.value)}
            placeholder="00000-000"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          />
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Consultando...
            </>
          ) : (
            <>
              <span className="text-xl">🔍</span>
              Consultar CEP
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            Endereço Encontrado
          </h3>
          <ResultTable data={result} />
        </div>
      )}
    </div>
  );
}

// Componente para Feriados
export function HolidaysConsult() {
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!year.trim()) {
      setError("Digite um ano válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/holidays/`, {
        params: { year: year.trim() }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao consultar feriados."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="year" className="block text-sm font-medium text-gray-700 mb-2">
            Ano
          </label>
          <input
            type="number"
            id="year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="2024"
            min="1900"
            max="2100"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          />
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Consultando...
            </>
          ) : (
            <>
              <span className="text-xl">📅</span>
              Consultar Feriados
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            Feriados de {year}
          </h3>
          <div className="space-y-2 text-sm">
            {Array.isArray(result) ? result.map((holiday: any, index: number) => (
              <div key={index} className="flex justify-between gap-4 py-1 border-b border-green-100">
                <span className="font-medium text-green-700">
                  {holiday.name}
                  {holiday.type === "facultativo" && <span className="ml-2 text-xs text-gray-500">(ponto facultativo)</span>}
                </span>
                <span className="text-green-800 whitespace-nowrap">
                  {new Date(holiday.date + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}
                </span>
              </div>
            )) : <ResultTable data={result} />}
          </div>
        </div>
      )}
    </div>
  );
}

// Componente para Validação CPF
export function CpfValidator() {
  const [cpf, setCpf] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpf.trim()) {
      setError("Digite um CPF válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/validator/cpf/`, {
        params: { cpf: cpf.replace(/\D/g, "") }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao validar CPF."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="cpf" className="block text-sm font-medium text-gray-700 mb-2">
            CPF
          </label>
          <input
            type="text"
            id="cpf"
            value={cpf}
            onChange={(e) => setCpf(e.target.value)}
            placeholder="000.000.000-00"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          />
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Validando...
            </>
          ) : (
            <>
              <span className="text-xl">✅</span>
              Validar CPF
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className={`mt-6 border rounded-lg p-6 ${result.valid ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          <h3 className={`text-lg font-semibold mb-4 flex items-center gap-2 ${result.valid ? 'text-green-800' : 'text-red-800'}`}>
            <span className="text-xl">{result.valid ? '✅' : '❌'}</span>
            {result.valid ? 'CPF Válido' : 'CPF Inválido'}
          </h3>
          <p className={`text-lg font-mono ${result.valid ? 'text-green-800' : 'text-red-800'}`}>{result.formatted}</p>
        </div>
      )}
    </div>
  );
}

// Componente para Validação CNPJ
export function CnpjValidator() {
  const [cnpj, setCnpj] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cnpj.trim()) {
      setError("Digite um CNPJ válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/validator/cnpj/`, {
        params: { cnpj: cnpj.replace(/\D/g, "") }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao validar CNPJ."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="cnpj" className="block text-sm font-medium text-gray-700 mb-2">
            CNPJ
          </label>
          <input
            type="text"
            id="cnpj"
            value={cnpj}
            onChange={(e) => setCnpj(e.target.value)}
            placeholder="00.000.000/0000-00"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          />
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Validando...
            </>
          ) : (
            <>
              <span className="text-xl">✅</span>
              Validar CNPJ
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className={`mt-6 border rounded-lg p-6 ${result.valid ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          <h3 className={`text-lg font-semibold mb-4 flex items-center gap-2 ${result.valid ? 'text-green-800' : 'text-red-800'}`}>
            <span className="text-xl">{result.valid ? '✅' : '❌'}</span>
            {result.valid ? 'CNPJ Válido' : 'CNPJ Inválido'}
          </h3>
          <p className={`text-lg font-mono ${result.valid ? 'text-green-800' : 'text-red-800'}`}>{result.formatted}</p>
        </div>
      )}
    </div>
  );
}

// Componente para Conversão de Moeda
export function CurrencyConverter() {
  const [fromCurrency, setFromCurrency] = useState("BRL");
  const [toCurrency, setToCurrency] = useState("USD");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const currencies = [
    { code: "BRL", name: "Real Brasileiro" },
    { code: "USD", name: "Dólar Americano" },
    { code: "EUR", name: "Euro" },
    { code: "GBP", name: "Libra Esterlina" },
    { code: "JPY", name: "Iene Japonês" },
    { code: "CAD", name: "Dólar Canadense" },
    { code: "AUD", name: "Dólar Australiano" },
    { code: "CHF", name: "Franco Suíço" },
    { code: "CNY", name: "Yuan Chinês" },
    { code: "INR", name: "Rúpia Indiana" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount.trim() || isNaN(Number(amount))) {
      setError("Digite um valor válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/currency/`, {
        params: { 
          from: fromCurrency,
          to: toCurrency,
          amount: amount.trim()
        }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao converter moeda."));
    } finally {
      setLoading(false);
    }
  };

  const handleSwapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
              Valor
            </label>
            <input
              type="number"
              id="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="100.00"
              step="0.01"
              min="0"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
            />
          </div>

          <div>
            <label htmlFor="fromCurrency" className="block text-sm font-medium text-gray-700 mb-2">
              De
            </label>
            <select
              id="fromCurrency"
              value={fromCurrency}
              onChange={(e) => setFromCurrency(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
            >
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={handleSwapCurrencies}
              className="mb-2 p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
              title="Trocar moedas"
            >
              <span className="text-xl">🔄</span>
            </button>
            <label htmlFor="toCurrency" className="block text-sm font-medium text-gray-700 mb-2">
              Para
            </label>
            <select
              id="toCurrency"
              value={toCurrency}
              onChange={(e) => setToCurrency(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
            >
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Convertendo...
            </>
          ) : (
            <>
              <span className="text-xl">💱</span>
              Converter
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            Resultado da Conversão
          </h3>
          <ResultTable data={result} />
        </div>
      )}
    </div>
  );
}

// Componente para Número por Extenso
export function NumberToText() {
  const [number, setNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!number.trim() || isNaN(Number(number))) {
      setError("Digite um número válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/number/`, {
        params: { number: number.trim() }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao converter número."));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickNumber = (quickNumber: string) => {
    setNumber(quickNumber);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Números rápidos */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Números Rápidos</label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleQuickNumber("100")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            100
          </button>
          <button
            type="button"
            onClick={() => handleQuickNumber("1000")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            1.000
          </button>
          <button
            type="button"
            onClick={() => handleQuickNumber("1000000")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            1.000.000
          </button>
          <button
            type="button"
            onClick={() => handleQuickNumber("3.14")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            3,14
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="number" className="block text-sm font-medium text-gray-700 mb-2">
            Número
          </label>
          <input
            type="text"
            id="number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="Digite um número"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          />
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Convertendo...
            </>
          ) : (
            <>
              <span className="text-xl">🔢</span>
              Converter
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            Número por Extenso
          </h3>
          <ResultTable data={result} />
        </div>
      )}
    </div>
  );
}

// Componente para Código de Barras
export function BarcodeGenerator() {
  const [text, setText] = useState("");
  const [format, setFormat] = useState("code128");
  const hints: Record<string, string> = {
    code128: "Aceita letras, números e símbolos.",
    code39: "Letras maiúsculas, números e - . $ / + % espaço.",
    ean13: "12 ou 13 dígitos (padrão de produtos no varejo).",
    ean8: "7 ou 8 dígitos.",
    upca: "11 ou 12 dígitos.",
    upce: "6 a 8 dígitos.",
    itf14: "13 ou 14 dígitos (caixas de embarque).",
    databar: "Números (GS1 DataBar).",
  };
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const formats = [
    { code: "code128", name: "Code 128" },
    { code: "code39", name: "Code 39" },
    { code: "ean13", name: "EAN-13" },
    { code: "ean8", name: "EAN-8" },
    { code: "upca", name: "UPC-A" },
    { code: "upce", name: "UPC-E" },
    { code: "itf14", name: "ITF-14" },
    { code: "databar", name: "DataBar" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError("Digite um texto para gerar o código de barras.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await axios.get(`${API_URL}/api/barcode/`, {
        params: {
          text: text.trim(),
          type: format
        }
      });
      setResult(response.data);
    } catch (err: any) {
      setError(await getErrorMessage(err, "Erro ao gerar código de barras."));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickText = (quickText: string) => {
    setText(quickText);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Textos rápidos */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Textos Rápidos</label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleQuickText("123456789")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            123456789
          </button>
          <button
            type="button"
            onClick={() => handleQuickText("789123456")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            789123456
          </button>
          <button
            type="button"
            onClick={() => handleQuickText("PRODUTO001")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            PRODUTO001
          </button>
          <button
            type="button"
            onClick={() => handleQuickText("ABC123")}
            className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition-colors"
          >
            ABC123
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="text" className="block text-sm font-medium text-gray-700 mb-2">
            Texto
          </label>
          <input
            type="text"
            id="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Digite o texto para o código de barras"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          />
        </div>

        <div>
          <label htmlFor="format" className="block text-sm font-medium text-gray-700 mb-2">
            Formato
          </label>
          <select
            id="format"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white"
          >
            {formats.map((fmt) => (
              <option key={fmt.code} value={fmt.code}>
                {fmt.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">{hints[format]}</p>
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="animate-spin text-xl">🔄</span>
              Gerando...
            </>
          ) : (
            <>
              <span className="text-xl">🏷️</span>
              Gerar Código de Barras
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-red-700">
            <span className="text-xl">❌</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center gap-2">
            <span className="text-xl">✅</span>
            Código de Barras Gerado
          </h3>
          <div className="space-y-4">
            {result.image_base64 ? (
              <div className="text-center">
                <img
                  src={`data:${result.content_type || 'image/png'};base64,${result.image_base64}`}
                  alt="Código de Barras"
                  className="mx-auto max-w-full h-auto border border-gray-200 rounded"
                />
              </div>
            ) : (
              <div className="text-red-600">
                <p>Erro: Imagem não gerada</p>
                <p className="text-xs mt-1">Resposta: {JSON.stringify(result)}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
