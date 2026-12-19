import { Car, Loader2, Motorbike, Truck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { DJANGO_API_URL, getErrorMessage, serverRequest } from "../lib/api";
import { BigResult, ErrorBox, Field, formatBRL, inputClass, Note, ServerWaking } from "../components/ui";
import { modelHasYear, pickPriceYear, yearLabel, yearOptions, ZERO_KM } from "../lib/fipe";

type Marca = { id: number; brand: string };
type Modelo = { id: number; fipe_code: string; model: string; years: string };
type PrecoAno = { year_id: string; model_year: string; fuel: string; price: number };
type Preco = {
  brand: string;
  model: string;
  reference: string;
  years: PrecoAno[];
};

/** "2015 · Gasolina" ou "Zero Km (novo) · Flex" */
function rotuloAno(y: PrecoAno) {
  const ano = /zero\s*km/i.test(y.model_year) ? yearLabel(ZERO_KM) : y.model_year;
  return `${ano} · ${y.fuel}`;
}

const TIPOS = [
  { value: "1", label: "Carros", Icon: Car },
  { value: "2", label: "Motos", Icon: Motorbike },
  { value: "3", label: "Caminhões", Icon: Truck },
];

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function Carregando({ texto }: { texto: string }) {
  return (
    <p className="text-sm text-muted flex items-center gap-2" role="status">
      <Loader2 className="size-4 animate-spin text-accent-text" aria-hidden /> {texto}
    </p>
  );
}

export function FipeLookup() {
  const [tipo, setTipo] = useState("1");
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [marca, setMarca] = useState("");
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [filtro, setFiltro] = useState("");
  /** Ano escolhido antes do modelo ("" = todos). Filtra a lista e define o ano destacado no resultado. */
  const [ano, setAno] = useState("");
  /** Linha do preço em destaque (year_id); a pessoa pode trocar no resultado. */
  const [anoPreco, setAnoPreco] = useState<string | null>(null);
  const [modelo, setModelo] = useState<Modelo | null>(null);
  const [preco, setPreco] = useState<Preco | null>(null);
  const [carregando, setCarregando] = useState<"marcas" | "modelos" | "preco" | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** O servidor grátis estava dormindo e ainda está acordando */
  const [acordando, setAcordando] = useState(false);
  const resultadoRef = useRef<HTMLDivElement>(null);
  // Ignora respostas que chegam depois de a pessoa já ter trocado a escolha
  const pedido = useRef(0);

  /** GET no Django avisando quando ele está acordando; o aviso some quando a resposta chega. */
  const buscar = async <T,>(req: number, path: string, params: Record<string, string>): Promise<T> => {
    setAcordando(false);
    try {
      const r = await serverRequest(
        DJANGO_API_URL,
        () => axios.get<T>(`${DJANGO_API_URL}${path}`, { params }),
        () => req === pedido.current && setAcordando(true),
      );
      return r.data;
    } finally {
      if (req === pedido.current) setAcordando(false);
    }
  };

  useEffect(() => {
    const id = ++pedido.current;
    setMarcas([]);
    setMarca("");
    setAno("");
    setModelos([]);
    setModelo(null);
    setPreco(null);
    setError(null);
    setCarregando("marcas");
    buscar<Marca[]>(id, "/api/fipe/brands/", { id: tipo })
      .then((data) => id === pedido.current && setMarcas(data))
      .catch(async (err) => id === pedido.current && setError(await getErrorMessage(err, "Não foi possível carregar as marcas.")))
      .finally(() => id === pedido.current && setCarregando(null));
  }, [tipo]);

  const escolherMarca = async (id: string) => {
    const req = ++pedido.current;
    setMarca(id);
    setModelos([]);
    setModelo(null);
    setPreco(null);
    setFiltro("");
    setAno("");
    setError(null);
    if (!id) return;
    setCarregando("modelos");
    try {
      const data = await buscar<Modelo[]>(req, "/api/fipe/models/", { brand: id });
      if (req === pedido.current) setModelos(data);
    } catch (err) {
      if (req === pedido.current) setError(await getErrorMessage(err, "Não foi possível carregar os modelos."));
    } finally {
      if (req === pedido.current) setCarregando(null);
    }
  };

  const escolherModelo = async (m: Modelo) => {
    const req = ++pedido.current;
    setModelo(m);
    setPreco(null);
    setError(null);
    setCarregando("preco");
    try {
      const data = await buscar<Preco>(req, "/api/fipe/price/", { code: m.fipe_code });
      if (req === pedido.current) {
        setPreco(data);
        requestAnimationFrame(() => resultadoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    } catch (err) {
      if (req === pedido.current) setError(await getErrorMessage(err, "Não foi possível consultar o valor."));
    } finally {
      if (req === pedido.current) setCarregando(null);
    }
  };

  const anoAtual = new Date().getFullYear();
  const anos = useMemo(() => yearOptions(modelos.map((m) => m.years), anoAtual), [modelos, anoAtual]);

  const modelosFiltrados = useMemo(() => {
    const termos = normalizar(filtro).split(/\s+/).filter(Boolean);
    return modelos.filter((m) => {
      const texto = normalizar(`${m.model} ${m.fipe_code}`);
      return termos.every((t) => texto.includes(t)) && modelHasYear(m.years, ano, anoAtual);
    });
  }, [modelos, filtro, ano, anoAtual]);

  // Ao chegar o preço (ou trocar o ano lá em cima), destaca o ano escolhido
  const escolha = useMemo(() => (preco ? pickPriceYear(preco.years, ano) : null), [preco, ano]);
  useEffect(() => setAnoPreco(escolha?.yearId ?? null), [escolha]);
  const destaque = preco?.years.find((y) => y.year_id === anoPreco) ?? null;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tipo de veículo">
        {TIPOS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={tipo === t.value}
            onClick={() => setTipo(t.value)}
            className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-sm font-medium transition-colors sm:flex-row sm:justify-center ${
              tipo === t.value ? "border-accent bg-accent-soft text-accent-text ring-1 ring-accent" : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg"
            }`}
          >
            <t.Icon className="size-5" aria-hidden strokeWidth={1.75} />
            {t.label}
          </button>
        ))}
      </div>

      <Field id="marca" label="Marca">
        <select
          id="marca"
          value={marca}
          onChange={(e) => escolherMarca(e.target.value)}
          className={inputClass}
          disabled={carregando === "marcas" || marcas.length === 0}
        >
          <option value="">{carregando === "marcas" ? "Carregando marcas..." : "Escolha a marca"}</option>
          {marcas.map((m) => (
            <option key={m.id} value={m.id}>
              {m.brand}
            </option>
          ))}
        </select>
      </Field>

      <ServerWaking show={acordando} />
      {carregando === "modelos" && <Carregando texto="Carregando modelos..." />}

      {modelos.length > 0 && (
        <div>
          <div className="grid gap-3 sm:grid-cols-[11rem_1fr]">
            <Field id="ano" label="Ano do carro">
              <select id="ano" value={ano} onChange={(e) => setAno(e.target.value)} className={inputClass}>
                <option value="">Todos os anos</option>
                {anos.map((a) => (
                  <option key={a} value={a}>
                    {yearLabel(a)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="filtro" label="Modelo">
              <input
                id="filtro"
                type="search"
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                placeholder="Filtre pelo nome, ex.: gol 1.0"
                autoComplete="off"
                className={inputClass}
              />
            </Field>
          </div>
          <p className="mt-2 text-xs text-subtle" aria-live="polite">
            {modelosFiltrados.length === modelos.length
              ? `${modelos.length} modelos na tabela`
              : `${modelosFiltrados.length} de ${modelos.length} modelos${ano ? ` vendidos em ${yearLabel(ano)}` : ""}`}
          </p>
          <ul className="mt-2 max-h-80 overflow-auto rounded-lg border border-line bg-surface divide-y divide-line" aria-label="Modelos">
            {modelosFiltrados.slice(0, 300).map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => escolherModelo(m)}
                  className={`w-full text-left px-4 py-3 hover:bg-accent-soft transition-colors ${modelo?.id === m.id ? "bg-accent-soft" : ""}`}
                >
                  <span className="block text-sm text-fg">{m.model}</span>
                  <span className="block text-xs text-subtle">
                    {m.years} · código FIPE {m.fipe_code}
                  </span>
                </button>
              </li>
            ))}
            {modelosFiltrados.length === 0 && (
              <li className="px-4 py-3 text-sm text-muted">
                {ano && !filtro ? `Nenhum modelo desta marca em ${yearLabel(ano)}.` : "Nenhum modelo com esse nome."}
              </li>
            )}
            {modelosFiltrados.length > 300 && (
              <li className="px-4 py-3 text-xs text-subtle">Mostrando 300 de {modelosFiltrados.length}. Digite para filtrar.</li>
            )}
          </ul>
        </div>
      )}

      {carregando === "preco" && <Carregando texto="Consultando o valor..." />}
      <ErrorBox message={error} />

      {preco && modelo && (
        <div ref={resultadoRef} className="rounded-lg border border-line bg-surface p-5 space-y-4 scroll-mt-24" data-testid="fipe-resultado">
          <div>
            <p className="text-sm text-muted font-medium">{preco.brand}</p>
            <h2 className="text-lg font-semibold text-fg">{preco.model}</h2>
            <p className="text-xs text-subtle">
              Código FIPE {modelo.fipe_code} · referência de {preco.reference}
            </p>
          </div>

          {destaque && (
            <div className="space-y-3">
              <Field id="ano-preco" label="Ano do seu carro">
                <select id="ano-preco" value={anoPreco ?? ""} onChange={(e) => setAnoPreco(e.target.value)} className={inputClass}>
                  {preco.years.map((y) => (
                    <option key={y.year_id} value={y.year_id}>
                      {rotuloAno(y)}
                    </option>
                  ))}
                </select>
              </Field>
              {ano && escolha && !escolha.exact && (
                <p className="text-sm text-warning" role="status">
                  Este modelo não tem a versão {yearLabel(ano)} na tabela. Escolha o ano acima.
                </p>
              )}
              <BigResult label={`Valor FIPE · ${rotuloAno(destaque)}`} value={formatBRL(destaque.price)} />
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-line">
            <table className="w-full text-sm">
              <caption className="px-4 py-2 text-left text-xs font-medium text-subtle bg-surface-2">Todos os anos deste modelo</caption>
              <thead className="bg-surface-2 text-muted">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Ano modelo</th>
                  <th className="px-4 py-2 text-left font-medium">Combustível</th>
                  <th className="px-4 py-2 text-right font-medium">Valor FIPE</th>
                </tr>
              </thead>
              <tbody>
                {preco.years.map((y) => {
                  const atual = y.year_id === anoPreco;
                  return (
                    <tr
                      key={y.year_id}
                      onClick={() => setAnoPreco(y.year_id)}
                      aria-current={atual ? "true" : undefined}
                      className={`border-t border-line cursor-pointer transition-colors ${atual ? "bg-success-soft font-semibold" : "hover:bg-surface-2"}`}
                    >
                      <td className="px-4 py-2">{y.model_year}</td>
                      <td className="px-4 py-2">{y.fuel}</td>
                      <td className="px-4 py-2 text-right font-semibold tabular-nums">{formatBRL(y.price)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Note>
        A Tabela FIPE é o preço médio de venda anunciado no mercado, atualizado todo mês. Serve de referência para seguro,
        financiamento e IPVA; o valor de um veículo específico depende do estado de conservação e da quilometragem.
      </Note>
    </div>
  );
}
