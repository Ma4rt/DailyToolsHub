import { useState, type FormEvent } from "react";
import axios from "axios";
import { DJANGO_API_URL, getErrorMessage } from "../lib/api";
import { gerarPix, PIX_CIDADE_MAX, PIX_NOME_MAX, TIPOS_CHAVE_PIX, type TipoChavePix } from "../lib/pix";
import { QrCode } from "lucide-react";
import { QrCodeActions } from "../components/QrCodeActions";
import { CopyButton, ResultCard } from "../components/results";
import { ErrorBox, Field, formatBRL, inputClass, MoneyInput, Note, parseReais, SubmitButton } from "../components/ui";

type Resultado = { payload: string; png: string; svg: string | null; nome: string; cidade: string; valor: number };

export function PixQrCode() {
  const [tipo, setTipo] = useState<TipoChavePix>("cpf");
  const [chave, setChave] = useState("");
  const [nome, setNome] = useState("");
  const [cidade, setCidade] = useState("");
  const [valor, setValor] = useState("");
  const [descricao, setDescricao] = useState("");
  const [identificador, setIdentificador] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Resultado | null>(null);

  const tipoInfo = TIPOS_CHAVE_PIX.find((t) => t.value === tipo)!;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    let pix: ReturnType<typeof gerarPix>;
    let valorNumero = 0;
    try {
      if (valor.trim()) {
        valorNumero = parseReais(valor);
        if (!(valorNumero > 0)) throw new Error("Valor inválido. Deixe em branco para a pessoa digitar o valor.");
      }
      pix = gerarPix({ tipo, chave, nome, cidade, valor: valorNumero || undefined, descricao, identificador });
    } catch (err) {
      setError((err as Error).message);
      return;
    }
    setLoading(true);
    try {
      const response = await axios.get(`${DJANGO_API_URL}/api/qrcode/`, { params: { text: pix.payload } });
      setResult({
        payload: pix.payload,
        png: response.data.url,
        svg: typeof response.data.svg === "string" ? response.data.svg : null,
        nome: pix.nome,
        cidade: pix.cidade,
        valor: valorNumero,
      });
    } catch (err) {
      setError(await getErrorMessage(err, "Não foi possível desenhar o QR Code. Tente novamente."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-4">
          <Field id="tipo" label="Tipo de chave">
            <select
              id="tipo"
              value={tipo}
              onChange={(e) => {
                setTipo(e.target.value as TipoChavePix);
                setChave("");
              }}
              className={inputClass}
            >
              {TIPOS_CHAVE_PIX.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field id="chave" label="Chave Pix">
              <input
                id="chave"
                type={tipo === "email" ? "email" : "text"}
                inputMode={tipo === "cpf" || tipo === "cnpj" || tipo === "telefone" ? "numeric" : undefined}
                autoComplete="off"
                value={chave}
                onChange={(e) => setChave(e.target.value)}
                placeholder={tipoInfo.placeholder}
                className={inputClass}
                required
              />
            </Field>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="nome" label="Nome de quem recebe" hint={`Até ${PIX_NOME_MAX} letras, sem acentos (são removidos).`}>
            <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} className={inputClass} required />
          </Field>
          <Field id="cidade" label="Cidade" hint={`Até ${PIX_CIDADE_MAX} letras.`}>
            <input id="cidade" value={cidade} onChange={(e) => setCidade(e.target.value)} maxLength={40} className={inputClass} required />
          </Field>
        </div>
        <Field id="valor" label="Valor (opcional)" hint="Em branco, quem paga digita o valor no app do banco.">
          <MoneyInput id="valor" value={valor} onChange={setValor} />
        </Field>
        <details className="rounded-xl border border-line bg-surface-2/40 p-4">
          <summary className="cursor-pointer text-sm font-medium text-fg">Mais opções (mensagem e identificador)</summary>
          <div className="mt-4 space-y-4">
            <Field id="descricao" label="Mensagem (opcional)" hint="Alguns bancos mostram essa mensagem para quem paga.">
              <input id="descricao" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={40} className={inputClass} />
            </Field>
            <Field id="identificador" label="Identificador do pagamento (opcional)" hint="Até 25 letras e números, sem espaços. Ex.: PEDIDO123">
              <input
                id="identificador"
                value={identificador}
                onChange={(e) => setIdentificador(e.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 25))}
                className={inputClass}
              />
            </Field>
          </div>
        </details>
        <SubmitButton loading={loading} loadingText="Gerando..." icon={<QrCode className="size-5" aria-hidden />}>
          Gerar QR Code Pix
        </SubmitButton>
      </form>
      <ErrorBox message={error} />
      {result && (
        <ResultCard
          icon={<QrCode className="size-5" />}
          title="QR Code Pix pronto"
          subtitle={`${result.nome} · ${result.cidade} · ${result.valor ? formatBRL(result.valor) : "valor livre (quem paga digita)"}`}
        >
          {/* Fundo branco mesmo no modo escuro: leitores de QR precisam do contraste original. */}
          <div className="mx-auto w-fit rounded-xl border border-line bg-white p-3">
            <img src={result.png} alt="QR Code Pix" className="size-56" />
          </div>
          <div>
            <label htmlFor="copiaecola" className="mb-1.5 block text-sm font-medium text-fg">
              Pix copia e cola
            </label>
            <textarea
              id="copiaecola"
              readOnly
              value={result.payload}
              rows={3}
              onFocus={(e) => e.target.select()}
              className={`${inputClass} resize-none break-all font-mono text-xs`}
            />
            <div className="mt-2">
              <CopyButton text={result.payload} label="código Pix">
                Copiar código Pix
              </CopyButton>
            </div>
          </div>
          <QrCodeActions png={result.png} svg={result.svg} fileName="pix-qr-code" defaultCaption="Pague com Pix" />
          <Note>
            Antes de imprimir, faça um teste: leia o código com o app do seu banco e confira se aparecem o seu nome e a chave
            certa. O dinheiro cai direto na sua conta; o DailyToolsHub não participa do pagamento.
          </Note>
        </ResultCard>
      )}
      <Note>
        O código Pix é montado no seu navegador, seguindo o padrão BR Code do Banco Central. Funciona com o app de qualquer
        banco.
      </Note>
    </div>
  );
}
