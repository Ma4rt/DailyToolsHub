import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { DJANGO_API_URL, getErrorMessage } from "../lib/api";
import { ErrorBox, Field, formatBRL, inputClass, Note } from "../components/ui";

type Marca = { id: number; brand: string };
type Modelo = { id: number; fipe_code: string; model: string; years: string };
type Preco = {
  brand: string;
  model: string;
  reference: string;
  years: { year_id: string; model_year: string; fuel: string; price: number }[];
};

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

  const modelosFiltrados = useMemo(() => {
    const termos = normalizar(filtro).split(/\s+/).filter(Boolean);
    return modelos.filter((m) => {
      const texto = normalizar(`${m.model} ${m.fipe_code}`);
      return termos.every((t) => texto.includes(t));
    });
  }, [modelos, filtro]);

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
          <Field id="filtro" label={`Modelo (${modelos.length} na tabela)`}>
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
            {modelosFiltrados.length === 0 && <li className="px-4 py-3 text-sm text-gray-600">Nenhum modelo com esse nome.</li>}
            {modelosFiltrados.length > 300 && (
              <li className="px-4 py-3 text-xs text-gray-500">Mostrando 300 de {modelosFiltrados.length}. Digite para filtrar.</li>
            )}
          </ul>
        </div>
      )}

      {carregando === "preco" && <Carregando texto="Consultando o valor..." />}
      <ErrorBox message={error} />

      {preco && modelo && (
        <div ref={resultadoRef} className="rounded-lg border border-green-200 bg-green-50 p-5 space-y-3 scroll-mt-24">
          <div>
            <p className="text-sm text-green-800 font-medium">{preco.brand}</p>
            <h2 className="text-lg font-semibold text-gray-900">{preco.model}</h2>
            <p className="text-xs text-gray-600">
              Código FIPE {modelo.fipe_code} · referência de {preco.reference}
            </p>
          </div>
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Ano modelo</th>
                  <th className="px-4 py-2 text-left font-medium">Combustível</th>
                  <th className="px-4 py-2 text-right font-medium">Valor FIPE</th>
                </tr>
              </thead>
              <tbody>
                {preco.years.map((y) => (
                  <tr key={y.year_id} className="border-t border-gray-100">
                    <td className="px-4 py-2">{y.model_year}</td>
                    <td className="px-4 py-2">{y.fuel}</td>
                    <td className="px-4 py-2 text-right font-semibold tabular-nums">{formatBRL(y.price)}</td>
                  </tr>
                ))}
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
