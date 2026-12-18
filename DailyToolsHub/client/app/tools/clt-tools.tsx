import { Calculator } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  ANO_TABELAS,
  calcularDecimoTerceiro,
  calcularFerias,
  calcularRescisao,
  calcularSalarioLiquido,
  IRRF_DEDUCAO_DEPENDENTE,
  MOTIVOS_RESCISAO,
  type AvisoPrevio,
  type InssResultado,
  type IrrfResultado,
  type MotivoRescisao,
} from "../lib/clt";
import {
  BigResult,
  ErrorBox,
  Field,
  formatBRL,
  inputClass,
  MoneyInput,
  Note,
  parseReais,
  percent,
  SubmitButton,
  ValueTable,
  type ValueRow,
} from "../components/ui";

function lerSalario(texto: string) {
  const valor = parseReais(texto);
  if (!(valor > 0)) throw new Error("Informe o salário bruto, por exemplo 3.500,00.");
  if (valor > 10_000_000) throw new Error("Valor de salário muito alto.");
  return valor;
}

function lerOpcional(texto: string, nome: string) {
  if (!texto.trim()) return 0;
  const valor = parseReais(texto);
  if (Number.isNaN(valor)) throw new Error(`Valor inválido em "${nome}".`);
  return valor;
}

function DependentesField({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <Field id="dependentes" label="Dependentes para o IR" hint={`Cada dependente reduz a base do IR em ${formatBRL(IRRF_DEDUCAO_DEPENDENTE)}.`}>
      <input
        id="dependentes"
        type="number"
        min={0}
        max={20}
        value={value}
        onChange={(e) => onChange(Math.max(0, Math.min(20, Math.floor(Number(e.target.value) || 0))))}
        className={inputClass}
      />
    </Field>
  );
}

function TabelasNote() {
  return (
    <Note>
      Tabelas de INSS e IR de {ANO_TABELAS}, incluindo a isenção de IR até R$ 5.000 (Lei 15.270/2025). Simulação para
      orientação: convenções coletivas, horas extras, adicionais e faltas podem mudar os valores.
    </Note>
  );
}

function irDetalhe(ir: IrrfResultado) {
  if (ir.imposto === 0 && ir.impostoTabela > 0) return "Zerado pela redução da Lei 15.270/2025";
  if (ir.imposto === 0) return "Isento";
  const partes = [`Base ${formatBRL(ir.base)}, alíquota ${percent(ir.aliquota)}`];
  if (ir.reducao > 0) partes.push(`redução de ${formatBRL(ir.reducao)}`);
  return partes.join(", ");
}

function InssFaixas({ inss }: { inss: InssResultado }) {
  return (
    <table className="w-full text-xs text-muted mt-2">
      <thead>
        <tr className="text-left">
          <th className="py-1 font-medium">Faixa do salário</th>
          <th className="py-1 font-medium text-right">Alíquota</th>
          <th className="py-1 font-medium text-right">INSS</th>
        </tr>
      </thead>
      <tbody>
        {inss.faixas.map((f, i) => (
          <tr key={i} className="border-t border-line">
            <td className="py-1">
              {formatBRL(f.de)} a {formatBRL(f.ate)}
            </td>
            <td className="py-1 text-right">{percent(f.aliquota)}</td>
            <td className="py-1 text-right tabular-nums">{formatBRL(f.valor)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ComoFoiCalculado({ inss, ir }: { inss: InssResultado; ir: IrrfResultado }) {
  return (
    <details className="rounded-lg border border-line bg-surface p-4 text-sm">
      <summary className="cursor-pointer font-medium text-fg">Como o cálculo foi feito</summary>
      <div className="mt-3 space-y-3 text-muted">
        <div>
          <strong>INSS:</strong> cada alíquota vale só para a parte do salário dentro da faixa.
          {inss.noTeto && " O salário passou do teto, então o INSS é o máximo."} Alíquota efetiva: {percent(inss.aliquotaEfetiva)}.
          <InssFaixas inss={inss} />
        </div>
        <div>
          <strong>Imposto de Renda:</strong>{" "}
          {ir.usouSimplificado
            ? `foi usado o desconto simplificado de ${formatBRL(ir.deducoes)}, que dá um imposto menor que as deduções legais.`
            : `deduções de ${formatBRL(ir.deducoes)} (INSS, dependentes e pensão).`}{" "}
          Base de cálculo: {formatBRL(ir.base)}. Imposto pela tabela: {formatBRL(ir.impostoTabela)}
          {ir.reducao > 0 ? `, menos a redução da Lei 15.270/2025 de ${formatBRL(ir.reducao)}` : ""} = {formatBRL(ir.imposto)}.
        </div>
      </div>
    </details>
  );
}

// ------------------------------------------------------------------ Salário líquido
export function SalarioLiquido() {
  const [salario, setSalario] = useState("");
  const [dependentes, setDependentes] = useState(0);
  const [pensao, setPensao] = useState("");
  const [outros, setOutros] = useState("");
  const [vt, setVt] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReturnType<typeof calcularSalarioLiquido> | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      setResult(
        calcularSalarioLiquido({
          bruto: lerSalario(salario),
          dependentes,
          pensao: lerOpcional(pensao, "Pensão alimentícia"),
          outrosDescontos: lerOpcional(outros, "Outros descontos"),
          valeTransporte: vt,
        }),
      );
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    }
  };

  const rows: ValueRow[] = result
    ? [
        { label: "Salário bruto", value: result.bruto },
        { label: "INSS", value: result.inss.total, kind: "minus", detail: `Alíquota efetiva de ${percent(result.inss.aliquotaEfetiva)}` },
        { label: "Imposto de Renda", value: result.irrf.imposto, kind: "minus", detail: irDetalhe(result.irrf) },
        ...(result.pensao ? [{ label: "Pensão alimentícia", value: result.pensao, kind: "minus" as const }] : []),
        ...(result.valeTransporte ? [{ label: "Vale-transporte", value: result.valeTransporte, kind: "minus" as const, detail: "6% do salário" }] : []),
        ...(result.outrosDescontos ? [{ label: "Outros descontos", value: result.outrosDescontos, kind: "minus" as const }] : []),
        { label: "Salário líquido", value: result.liquido, kind: "total" },
      ]
    : [];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <form onSubmit={submit} className="space-y-4">
        <Field id="salario" label="Salário bruto">
          <MoneyInput id="salario" value={salario} onChange={setSalario} placeholder="3.500,00" />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <DependentesField value={dependentes} onChange={setDependentes} />
          <Field id="pensao" label="Pensão alimentícia (opcional)">
            <MoneyInput id="pensao" value={pensao} onChange={setPensao} />
          </Field>
        </div>
        <Field id="outros" label="Outros descontos (opcional)" hint="Plano de saúde, vale-refeição, empréstimo consignado etc.">
          <MoneyInput id="outros" value={outros} onChange={setOutros} />
        </Field>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={vt} onChange={(e) => setVt(e.target.checked)} className="w-4 h-4" />
          Descontar vale-transporte (6% do salário)
        </label>
        <SubmitButton icon={<Calculator className="size-5" aria-hidden />}>Calcular salário líquido</SubmitButton>
      </form>
      <ErrorBox message={error} />
      {result && (
        <div className="space-y-4">
          <BigResult label="Salário líquido" value={formatBRL(result.liquido)} />
          <ValueTable rows={rows} caption="Composição do salário líquido" />
          <ComoFoiCalculado inss={result.inss} ir={result.irrf} />
          <Note>
            A empresa também deposita {formatBRL(result.fgts)} de FGTS (8%) na sua conta do FGTS. Esse valor não é descontado do
            salário.
          </Note>
        </div>
      )}
      <TabelasNote />
    </div>
  );
}

// ------------------------------------------------------------------ 13º salário
export function DecimoTerceiro() {
  const [salario, setSalario] = useState("");
  const [meses, setMeses] = useState(12);
  const [dependentes, setDependentes] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReturnType<typeof calcularDecimoTerceiro> | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      setResult(calcularDecimoTerceiro({ salario: lerSalario(salario), meses, dependentes }));
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <form onSubmit={submit} className="space-y-4">
        <Field id="salario" label="Salário bruto">
          <MoneyInput id="salario" value={salario} onChange={setSalario} placeholder="3.500,00" />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="meses" label="Meses trabalhados no ano" hint="Conta o mês em que trabalhou 15 dias ou mais.">
            <select id="meses" value={meses} onChange={(e) => setMeses(Number(e.target.value))} className={inputClass}>
              {Array.from({ length: 12 }, (_, i) => 12 - i).map((m) => (
                <option key={m} value={m}>
                  {m} {m === 1 ? "mês" : "meses"}
                </option>
              ))}
            </select>
          </Field>
          <DependentesField value={dependentes} onChange={setDependentes} />
        </div>
        <SubmitButton icon={<Calculator className="size-5" aria-hidden />}>Calcular 13º salário</SubmitButton>
      </form>
      <ErrorBox message={error} />
      {result && (
        <div className="space-y-4">
          <BigResult label="13º salário líquido (1ª + 2ª parcela)" value={formatBRL(result.liquido)} />
          <ValueTable
            caption="Parcelas do 13º salário"
            rows={[
              { label: "13º salário bruto", value: result.bruto, detail: `${meses}/12 do salário` },
              { label: "1ª parcela (até 30 de novembro)", value: result.primeiraParcela, kind: "total", detail: "Metade do 13º, sem descontos" },
              { label: "INSS sobre o 13º", value: result.inss.total, kind: "minus" },
              { label: "Imposto de Renda sobre o 13º", value: result.irrf.imposto, kind: "minus", detail: irDetalhe(result.irrf) },
              { label: "2ª parcela (até 20 de dezembro)", value: result.segundaParcela, kind: "total", detail: "Restante, já com INSS e IR do 13º inteiro" },
            ]}
          />
          <ComoFoiCalculado inss={result.inss} ir={result.irrf} />
        </div>
      )}
      <TabelasNote />
    </div>
  );
}

// ------------------------------------------------------------------ Férias
export function Ferias() {
  const [salario, setSalario] = useState("");
  const [dias, setDias] = useState(30);
  const [vendidos, setVendidos] = useState(0);
  const [dependentes, setDependentes] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReturnType<typeof calcularFerias> | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      const bruto = lerSalario(salario);
      if (dias < 5 || dias > 30) throw new Error("Os dias de férias devem ficar entre 5 e 30.");
      if (vendidos > 10) throw new Error("Só é possível vender até 10 dias (1/3 das férias).");
      if (dias + vendidos > 30) throw new Error("Dias de férias mais dias vendidos não podem passar de 30.");
      setResult(calcularFerias({ salario: bruto, diasGozo: dias, diasVendidos: vendidos, dependentes }));
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <form onSubmit={submit} className="space-y-4">
        <Field id="salario" label="Salário bruto">
          <MoneyInput id="salario" value={salario} onChange={setSalario} placeholder="3.500,00" />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="dias" label="Dias de férias que vai tirar">
            <input
              id="dias"
              type="number"
              min={5}
              max={30}
              value={dias}
              onChange={(e) => setDias(Math.floor(Number(e.target.value) || 0))}
              className={inputClass}
            />
          </Field>
          <Field id="vendidos" label="Dias vendidos (abono)" hint="Até 10 dias. Ex.: tirar 20 e vender 10.">
            <select id="vendidos" value={vendidos} onChange={(e) => setVendidos(Number(e.target.value))} className={inputClass}>
              {Array.from({ length: 11 }, (_, i) => i).map((d) => (
                <option key={d} value={d}>
                  {d === 0 ? "Não vou vender" : `${d} dia(s)`}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <DependentesField value={dependentes} onChange={setDependentes} />
        <SubmitButton icon={<Calculator className="size-5" aria-hidden />}>Calcular férias</SubmitButton>
      </form>
      <ErrorBox message={error} />
      {result && (
        <div className="space-y-4">
          <BigResult label="Valor líquido das férias" value={formatBRL(result.liquido)} />
          <ValueTable
            caption="Composição das férias"
            rows={[
              { label: `Férias (${dias} dias)`, value: result.ferias },
              { label: "1/3 constitucional", value: result.tercoFerias },
              ...(result.abono
                ? [
                    { label: `Abono pecuniário (${vendidos} dias vendidos)`, value: result.abono, detail: "Sem INSS e sem IR" },
                    { label: "1/3 sobre o abono", value: result.tercoAbono },
                  ]
                : []),
              { label: "INSS", value: result.inss.total, kind: "minus" },
              { label: "Imposto de Renda", value: result.irrf.imposto, kind: "minus", detail: irDetalhe(result.irrf) },
              { label: "Total líquido", value: result.liquido, kind: "total" },
            ]}
          />
          <ComoFoiCalculado inss={result.inss} ir={result.irrf} />
          <Note>
            As férias devem ser pagas até 2 dias antes do início. Algumas empresas calculam o INSS e o IR das férias junto com o
            salário do mês, o que pode mudar um pouco os descontos.
          </Note>
        </div>
      )}
      <TabelasNote />
    </div>
  );
}

// ------------------------------------------------------------------ Rescisão
const AVISOS: Record<MotivoRescisao, { value: AvisoPrevio; label: string }[]> = {
  sem_justa_causa: [
    { value: "indenizado", label: "Indenizado (sem trabalhar)" },
    { value: "trabalhado", label: "Trabalhado" },
  ],
  acordo: [
    { value: "indenizado", label: "Indenizado (pago pela metade)" },
    { value: "trabalhado", label: "Trabalhado" },
  ],
  pedido_demissao: [
    { value: "trabalhado", label: "Vou trabalhar os 30 dias" },
    { value: "dispensado", label: "Dispensado pela empresa" },
    { value: "nao_cumprido", label: "Não vou cumprir (desconto)" },
  ],
  justa_causa: [{ value: "indenizado", label: "Não há aviso prévio" }],
};

export function Rescisao() {
  const [salario, setSalario] = useState("");
  const [admissao, setAdmissao] = useState("");
  const [saida, setSaida] = useState("");
  const [motivo, setMotivo] = useState<MotivoRescisao>("sem_justa_causa");
  const [aviso, setAviso] = useState<AvisoPrevio>("indenizado");
  const [vencidas, setVencidas] = useState(0);
  const [fgts, setFgts] = useState("");
  const [adiantamento, setAdiantamento] = useState("");
  const [dependentes, setDependentes] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReturnType<typeof calcularRescisao> | null>(null);

  const mudarMotivo = (novo: MotivoRescisao) => {
    setMotivo(novo);
    setAviso(AVISOS[novo][0].value);
    setResult(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      const saldoFgts = fgts.trim() ? lerOpcional(fgts, "Saldo do FGTS") : undefined;
      setResult(
        calcularRescisao({
          salario: lerSalario(salario),
          admissao,
          saida,
          motivo,
          aviso,
          feriasVencidas: vencidas,
          saldoFgts,
          adiantamento13: lerOpcional(adiantamento, "1ª parcela do 13º"),
          dependentes,
        }),
      );
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <form onSubmit={submit} className="space-y-4">
        <Field id="motivo" label="Motivo da saída">
          <select id="motivo" value={motivo} onChange={(e) => mudarMotivo(e.target.value as MotivoRescisao)} className={inputClass}>
            {MOTIVOS_RESCISAO.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="salario" label="Último salário bruto">
          <MoneyInput id="salario" value={salario} onChange={setSalario} placeholder="3.500,00" />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="admissao" label="Data de admissão">
            <input id="admissao" type="date" value={admissao} onChange={(e) => setAdmissao(e.target.value)} className={inputClass} required />
          </Field>
          <Field id="saida" label="Último dia trabalhado">
            <input id="saida" type="date" value={saida} onChange={(e) => setSaida(e.target.value)} className={inputClass} required />
          </Field>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {motivo !== "justa_causa" && (
            <Field id="aviso" label="Aviso prévio">
              <select id="aviso" value={aviso} onChange={(e) => setAviso(e.target.value as AvisoPrevio)} className={inputClass}>
                {AVISOS[motivo].map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field id="vencidas" label="Férias vencidas não tiradas" hint="Períodos de 12 meses completos em que não tirou férias.">
            <select id="vencidas" value={vencidas} onChange={(e) => setVencidas(Number(e.target.value))} className={inputClass}>
              <option value={0}>Nenhuma</option>
              <option value={1}>1 período</option>
              <option value={2}>2 períodos</option>
            </select>
          </Field>
        </div>
        <details className="rounded-lg border border-line p-4">
          <summary className="cursor-pointer text-sm font-medium text-fg">Mais opções (FGTS, 13º adiantado, dependentes)</summary>
          <div className="mt-4 space-y-4">
            <Field id="fgts" label="Saldo do FGTS (opcional)" hint="Veja no app FGTS. Sem ele, o saldo e a multa são estimados.">
              <MoneyInput id="fgts" value={fgts} onChange={setFgts} />
            </Field>
            <Field id="adiantamento" label="1ª parcela do 13º já recebida este ano (opcional)">
              <MoneyInput id="adiantamento" value={adiantamento} onChange={setAdiantamento} />
            </Field>
            <DependentesField value={dependentes} onChange={setDependentes} />
          </div>
        </details>
        <SubmitButton icon={<Calculator className="size-5" aria-hidden />}>Calcular rescisão</SubmitButton>
      </form>
      <ErrorBox message={error} />
      {result && (
        <div className="space-y-4">
          <BigResult label="Valor líquido da rescisão" value={formatBRL(result.liquido)} />
          <ValueTable
            caption="Verbas rescisórias"
            rows={[
              ...result.verbas.map((v) => ({
                label: v.descricao,
                value: v.valor,
                detail: v.detalhe,
                kind: v.tipo === "desconto" ? ("minus" as const) : ("plus" as const),
              })),
              { label: "Total líquido", value: result.liquido, kind: "total" },
            ]}
          />
          {(result.fgts.multa > 0 || result.fgts.saque > 0) && (
            <div className="space-y-1 rounded-xl border border-accent/25 bg-accent-soft p-4 text-sm text-fg">
              <p className="font-semibold">FGTS</p>
              <p>
                Saldo {result.fgts.saldoEstimado ? "estimado" : "informado"} com o depósito da rescisão: {formatBRL(result.fgts.saldo)}
              </p>
              <p>
                Multa de {percent(result.fgts.multaPercentual)} paga pela empresa: <strong>{formatBRL(result.fgts.multa)}</strong>
              </p>
              <p>
                Você pode sacar {result.fgts.saquePercentual < 1 ? "80% do saldo" : "todo o saldo"}: {formatBRL(result.fgts.saque)}
                {result.fgts.saquePercentual === 1 ? `, mais a multa (total de ${formatBRL(result.fgts.saque + result.fgts.multa)})` : ""}.
              </p>
              {result.fgts.saldoEstimado && (
                <p className="text-xs text-accent-text">
                  Estimativa sem correção e sem depósitos de horas extras. Para um valor exato, informe o saldo em &quot;Mais opções&quot;.
                </p>
              )}
              <p className="text-xs text-accent-text">Quem optou pelo saque-aniversário só saca a multa.</p>
            </div>
          )}
          <ul className="text-sm text-muted space-y-1 list-disc pl-5">
            <li>Tempo de casa: {result.anos} ano(s) completo(s).</li>
            {result.diasAviso > 0 && (
              <li>
                Aviso prévio de {result.diasAviso} dias
                {result.diasIndenizados > 0 ? `; os ${result.diasIndenizados} dias indenizados contam como tempo de serviço (saída projetada para ${result.saidaProjetada})` : ""}.
              </li>
            )}
            <li>{result.seguroDesemprego ? "Tem direito a pedir o seguro-desemprego, se cumprir os requisitos." : "Não dá direito ao seguro-desemprego."}</li>
            <li>A empresa tem até 10 dias depois do fim do contrato para pagar a rescisão.</li>
          </ul>
        </div>
      )}
      <TabelasNote />
    </div>
  );
}
