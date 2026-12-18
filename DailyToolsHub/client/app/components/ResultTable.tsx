const LABELS: Record<string, string> = {
  cnpj: "CNPJ",
  cpf: "CPF",
  cep: "CEP",
  ip: "IP",
  isp: "Provedor",
  asn: "ASN",
  ibge: "Código IBGE",
  razao_social: "Razão social",
  nome_fantasia: "Nome fantasia",
  natureza_juridica: "Natureza jurídica",
  natureza_juridica_codigo: "Código natureza jurídica",
  capital_social: "Capital social",
  data_inicio: "Data de abertura",
  porte: "Porte",
  tipo: "Tipo",
  telefone1: "Telefone",
  telefone2: "Telefone 2",
  email: "E-mail",
  situacao: "Situação",
  endereco: "Endereço",
  atividade_principal: "Atividade principal",
  atividades_secundarias: "Atividades secundárias",
  socios: "Sócios",
  simples: "Simples Nacional",
  mei: "MEI",
  state: "Estado",
  state_code: "UF",
  city: "Cidade",
  neighborhood: "Bairro",
  street: "Rua",
  complement: "Complemento",
  country: "País",
  country_code: "Código do país",
  continent: "Continente",
  time_zone: "Fuso horário",
  latitude: "Latitude",
  longitude: "Longitude",
  name: "Nome",
  phone: "Telefone",
  address: "Endereço",
  company: "Empresa",
  job: "Profissão",
  valid: "Válido",
  formatted: "Formatado",
  from: "De",
  to: "Para",
  amount: "Valor",
  rate: "Cotação",
  converted: "Convertido",
  source: "Fonte",
  text: "Texto",
  brand: "Marca",
  id: "ID",
};

function label(key: string) {
  return LABELS[key] ?? key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

function formatValue(value: unknown): React.ReactNode {
  if (value === null || value === undefined || value === "") return <span className="text-gray-400">—</span>;
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-gray-400">—</span>;
    return (
      <ul className="space-y-2">
        {value.map((item, i) => (
          <li key={i}>{typeof item === "object" ? <ResultTable data={item} nested /> : String(item)}</li>
        ))}
      </ul>
    );
  }
  if (typeof value === "object") return <ResultTable data={value as Record<string, unknown>} nested />;
  return String(value);
}

/** Mostra qualquer resposta JSON como tabela legível, inclusive objetos e listas aninhados. */
export function ResultTable({ data, nested = false }: { data: unknown; nested?: boolean }) {
  if (data === null || typeof data !== "object") return <>{formatValue(data)}</>;
  const entries = Array.isArray(data) ? data.map((v, i) => [String(i + 1), v] as const) : Object.entries(data);
  return (
    <div className={nested ? "pl-3 border-l-2 border-green-200" : "space-y-1 text-sm"}>
      {entries.map(([key, value]) => (
        <div key={key} className="flex flex-col sm:flex-row sm:justify-between gap-1 py-1 border-b border-green-100 last:border-b-0">
          <span className="font-medium text-green-700 sm:w-2/5 shrink-0">{label(key)}</span>
          <span className="text-green-900 sm:text-right break-words min-w-0">{formatValue(value)}</span>
        </div>
      ))}
    </div>
  );
}
