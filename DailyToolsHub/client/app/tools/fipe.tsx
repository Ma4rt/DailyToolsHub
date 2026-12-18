import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { DJANGO_API_URL, getErrorMessage } from "../lib/api";
import { BigResult, ErrorBox, Field, formatBRL, inputClass, Note } from "../components/ui";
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
  { value: "1", label: "🚗 Carros" },
  { value: "2", label: "🏍️ Motos" },
  { value: "3", label: "🚚 Caminhões" },
];

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function Carregando({ texto }: { texto: string }) {
  return (
    <p className="text-sm text-gray-600 flex items-center gap-2" role="status">
      <span className="animate-spin">🔄</span> {texto}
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
  const resultadoRef = useRef<HTMLDivElement>(null);
  // Ignora respostas que chegam depois de a pessoa já ter trocado a escolha
  const pedido = useRef(0);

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
    axios
      .get(`${DJANGO_API_URL}/api/fipe/brands/`, { params: { id: tipo } })
      .then((r) => id === pedido.current && setMarcas(r.data))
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
      const r = await axios.get(`${DJANGO_API_URL}/api/fipe/models/`, { params: { brand: id } });
      if (req === pedido.current) setModelos(r.data);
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
      const r = await axios.get(`${DJANGO_API_URL}/api/fipe/price/`, { params: { code: m.fipe_code } });
      if (req === pedido.current) {
        setPreco(r.data);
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
            className={`py-3 px-2 rounded-lg border text-sm font-medium transition-colors ${
              tipo === t.value ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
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
          <p className="mt-2 text-xs text-gray-500" aria-live="polite">
            {modelosFiltrados.length === modelos.length
              ? `${modelos.length} modelos na tabela`
              : `${modelosFiltrados.length} de ${modelos.length} modelos${ano ? ` vendidos em ${yearLabel(ano)}` : ""}`}
          </p>
          <ul className="mt-2 max-h-80 overflow-auto rounded-lg border border-gray-200 bg-white divide-y divide-gray-100" aria-label="Modelos">
            {modelosFiltrados.slice(0, 300).map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => escolherModelo(m)}
                  className={`w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors ${modelo?.id === m.id ? "bg-blue-50" : ""}`}
                >
                  <span className="block text-sm text-gray-900">{m.model}</span>
                  <span className="block text-xs text-gray-500">
                    {m.years} · código FIPE {m.fipe_code}
                  </span>
                </button>
              </li>
            ))}
            {modelosFiltrados.length === 0 && (
              <li className="px-4 py-3 text-sm text-gray-600">
                {ano && !filtro ? `Nenhum modelo desta marca em ${yearLabel(ano)}.` : "Nenhum modelo com esse nome."}
              </li>
            )}
            {modelosFiltrados.length > 300 && (
              <li className="px-4 py-3 text-xs text-gray-500">Mostrando 300 de {modelosFiltrados.length}. Digite para filtrar.</li>
            )}
          </ul>
        </div>
      )}

      {carregando === "preco" && <Carregando texto="Consultando o valor..." />}
      <ErrorBox message={error} />

      {preco && modelo && (
        <div ref={resultadoRef} className="rounded-lg border border-gray-200 bg-white p-5 space-y-4 scroll-mt-24" data-testid="fipe-resultado">
          <div>
            <p className="text-sm text-gray-600 font-medium">{preco.brand}</p>
            <h2 className="text-lg font-semibold text-gray-900">{preco.model}</h2>
            <p className="text-xs text-gray-500">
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
                <p className="text-sm text-amber-700" role="status">
                  Este modelo não tem a versão {yearLabel(ano)} na tabela. Escolha o ano acima.
                </p>
              )}
              <BigResult label={`Valor FIPE · ${rotuloAno(destaque)}`} value={formatBRL(destaque.price)} />
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-gray-200">
            <table className="w-full text-sm">
              <caption className="px-4 py-2 text-left text-xs font-medium text-gray-500 bg-gray-50">Todos os anos deste modelo</caption>
              <thead className="bg-gray-50 text-gray-600">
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
                      className={`border-t border-gray-100 cursor-pointer transition-colors ${atual ? "bg-green-50 font-semibold" : "hover:bg-gray-50"}`}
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
