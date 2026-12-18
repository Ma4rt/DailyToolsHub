import { CalendarDays } from "lucide-react";
import { useState, type FormEvent } from "react";
import { contarDiasUteis, formatarData, somarDiasUteis, type Feriado } from "../lib/dias-uteis";
import { BigResult, ErrorBox, Field, inputClass, Note, SubmitButton } from "../components/ui";

type Modo = "contar" | "somar";

function ListaFeriados({ feriados }: { feriados: Feriado[] }) {
  if (feriados.length === 0) return <p className="text-sm text-muted">Nenhum feriado nacional em dia de semana nesse período.</p>;
  return (
    <div>
      <p className="text-sm font-medium text-fg mb-2">Feriados descontados ({feriados.length})</p>
      <ul className="text-sm text-muted divide-y divide-line rounded-lg border border-line bg-surface max-h-72 overflow-auto">
        {feriados.map((f) => (
          <li key={f.data} className="px-4 py-2 flex justify-between gap-4">
            <span>
              {f.nome}
              {f.facultativo && <span className="text-xs text-subtle"> (ponto facultativo)</span>}
            </span>
            <span className="tabular-nums whitespace-nowrap text-muted">{formatarData(f.data)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DiasUteis() {
  const [modo, setModo] = useState<Modo>("contar");
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [dias, setDias] = useState(10);
  const [sabadoUtil, setSabadoUtil] = useState(false);
  const [facultativos, setFacultativos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contagem, setContagem] = useState<ReturnType<typeof contarDiasUteis> | null>(null);
  const [soma, setSoma] = useState<ReturnType<typeof somarDiasUteis> | null>(null);

  const trocarModo = (novo: Modo) => {
    setModo(novo);
    setError(null);
    setContagem(null);
    setSoma(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setContagem(null);
    setSoma(null);
    try {
      const opcoes = { sabadoUtil, facultativos };
      if (modo === "contar") setContagem(contarDiasUteis(inicio, fim, opcoes));
      else setSoma(somarDiasUteis(inicio, dias, opcoes));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const tabClass = (ativo: boolean) =>
    `flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${ativo ? "bg-surface shadow text-accent-text" : "text-muted hover:text-fg"}`;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex gap-1 bg-surface-2 p-1 rounded-lg" role="tablist">
        <button type="button" role="tab" aria-selected={modo === "contar"} className={tabClass(modo === "contar")} onClick={() => trocarModo("contar")}>
          Contar entre datas
        </button>
        <button type="button" role="tab" aria-selected={modo === "somar"} className={tabClass(modo === "somar")} onClick={() => trocarModo("somar")}>
          Somar dias úteis
        </button>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="inicio" label="Data inicial">
            <input id="inicio" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className={inputClass} required />
          </Field>
          {modo === "contar" ? (
            <Field id="fim" label="Data final">
              <input id="fim" type="date" value={fim} onChange={(e) => setFim(e.target.value)} className={inputClass} required />
            </Field>
          ) : (
            <Field id="dias" label="Quantidade de dias úteis">
              <input
                id="dias"
                type="number"
                min={1}
                max={5000}
                value={dias}
                onChange={(e) => setDias(Math.floor(Number(e.target.value) || 0))}
                className={inputClass}
              />
            </Field>
          )}
        </div>
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={sabadoUtil} onChange={(e) => setSabadoUtil(e.target.checked)} className="w-4 h-4" />
            Contar sábado como dia útil
          </label>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={facultativos} onChange={(e) => setFacultativos(e.target.checked)} className="w-4 h-4" />
            Descontar também Carnaval e Corpus Christi (pontos facultativos; bancos fecham no Carnaval)
          </label>
        </div>
        <SubmitButton icon={<CalendarDays className="size-5" aria-hidden />}>{modo === "contar" ? "Contar dias úteis" : "Calcular data"}</SubmitButton>
      </form>
      <ErrorBox message={error} />

      {contagem && (
        <div className="space-y-4">
          <BigResult label="Dias úteis" value={String(contagem.uteis)} tone="blue" />
          <p className="text-sm text-muted text-center">
            {contagem.corridos} dias corridos, {contagem.fimsDeSemana} {sabadoUtil ? "domingos" : "dias de fim de semana"} e{" "}
            {contagem.feriados.length} feriado(s). As duas datas entram na contagem.
            {contagem.invertido && " (As datas foram invertidas para fazer a conta.)"}
          </p>
          <ListaFeriados feriados={contagem.feriados} />
        </div>
      )}

      {soma && (
        <div className="space-y-4">
          <BigResult label={`${dias} dia(s) útil(eis) depois`} value={formatarData(soma.data, true)} tone="blue" />
          <p className="text-sm text-muted text-center">
            {soma.corridos} dias corridos. A data inicial não conta: a contagem começa no dia seguinte, como nos prazos.
          </p>
          <ListaFeriados feriados={soma.feriados} />
        </div>
      )}

      <Note>
        Considera os feriados nacionais (inclusive o Dia da Consciência Negra, nacional desde 2024). Feriados estaduais e
        municipais não entram na conta.
      </Note>
    </div>
  );
}
