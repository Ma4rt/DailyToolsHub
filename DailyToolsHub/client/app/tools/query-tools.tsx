import axios from "axios";
import {
  ArrowLeftRight,
  Building2,
  CalendarDays,
  CircleCheck,
  CircleX,
  Globe,
  LocateFixed,
  MapPin,
  PartyPopper,
  RefreshCw,
  Search,
  UserRound,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { CopyButton, DataList, MapLink, ResultCard, StatusBadge, type DataItem, type Tone } from "../components/results";
import { Chips, ErrorBox, Field, inputClass, Note, secondaryButton, ServerWaking, SubmitButton } from "../components/ui";
import { DJANGO_API_URL as API_URL, getErrorMessage, serverRequest, wakeServer } from "../lib/api";
import { calendarioFeriados, isoData } from "../lib/dias-uteis";
import { ExtensoError, formatarReais, lerValorReais, reaisPorExtenso } from "../lib/extenso";
import {
  cleanCnpj,
  cnpjIsValid,
  cpfIsValid,
  formatCnae,
  formatDate,
  formatMoney,
  formatPhone,
  formatRate,
  holidayDay,
  joinParts,
  maskCep,
  maskCnpj,
  maskCpf,
  onlyDigits,
  parseNumber,
  stateName,
  yearsSince,
} from "../lib/format";

/**
 * Consultas que passam pelo backend Django (CNPJ, CEP, IP, feriados, moedas, extenso, dados fictícios)
 * e os validadores de CPF/CNPJ, que rodam no navegador. Cada resultado tem um cartão próprio.
 */

// ------------------------------------------------------------------ peças comuns

/**
 * Faz a consulta e ignora respostas antigas quando outra já foi disparada. Acorda o servidor ao abrir a
 * ferramenta e avisa (waking) quando ele ainda está acordando.
 */
function useApi<T>() {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [waking, setWaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  // O servidor grátis dorme sem uso: acorda enquanto a pessoa digita
  useEffect(() => wakeServer(API_URL), []);

  const run = useCallback(async (path: string, params: Record<string, string>, fallback: string) => {
    const id = ++seq.current;
    setLoading(true);
    setWaking(false);
    setError(null);
    try {
      const res = await serverRequest(
        API_URL,
        () => axios.get<T>(`${API_URL}${path}`, { params }),
        () => id === seq.current && setWaking(true),
      );
      if (id === seq.current) setData(res.data);
    } catch (err) {
      const message = await getErrorMessage(err, fallback);
      if (id === seq.current) {
        setError(message);
        setData(null);
      }
    } finally {
      if (id === seq.current) {
        setLoading(false);
        setWaking(false);
      }
    }
  }, []);

  /** Erro do próprio formulário (antes de chamar a API). */
  const fail = useCallback((message: string) => {
    seq.current++;
    setError(message);
    setData(null);
    setLoading(false);
    setWaking(false);
  }, []);

  return { data, loading, waking, error, run, fail };
}

function Shell({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-2xl">{children}</div>;
}

/** Enquanto uma nova consulta carrega, o resultado anterior fica esmaecido. */
function Results({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <div aria-busy={loading} className={`transition-opacity ${loading ? "pointer-events-none opacity-50" : ""}`}>
      {children}
    </div>
  );
}

const sim = (flag: string | null | undefined) => (flag ?? "").toUpperCase() === "S";

// ------------------------------------------------------------------ Consulta CNPJ

type CnpjData = {
  cnpj: string;
  razao_social: string;
  nome_fantasia?: string | null;
  natureza_juridica?: string | null;
  capital_social?: string | number | null;
  data_inicio?: string | null;
  porte?: string | null;
  tipo?: string | null;
  telefone1?: string | null;
  telefone2?: string | null;
  email?: string | null;
  situacao?: { nome?: string | null; data?: string | null; motivo?: string | null } | null;
  endereco?: {
    tipo_logradouro?: string | null;
    logradouro?: string | null;
    numero?: string | null;
    complemento?: string | null;
    bairro?: string | null;
    cep?: string | null;
    uf?: string | null;
    municipio?: string | null;
  } | null;
  simples?: { optante_simples?: string | null; data_opcao?: string | null } | null;
  mei?: { optante_mei?: string | null; data_opcao?: string | null } | null;
  socios?: { nome: string; cpf_cnpj?: string | null; data_entrada?: string | null; qualificacao?: string | null }[] | null;
  atividade_principal?: { codigo?: string | null; descricao?: string | null } | null;
  atividades_secundarias?: { codigo?: string | null; descricao?: string | null }[] | null;
};

function statusTone(status: string): Tone {
  if (/ativa/i.test(status)) return "success";
  if (/suspens/i.test(status)) return "warning";
  return status ? "danger" : "neutral";
}

export function CnpjConsult() {
  const [cnpj, setCnpj] = useState("");
  const q = useApi<CnpjData>();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const digits = onlyDigits(cnpj);
    if (!digits) return q.fail("Digite o CNPJ que você quer consultar.");
    if (digits.length !== 14) return q.fail(`O CNPJ tem 14 dígitos e você digitou ${digits.length}.`);
    if (!cnpjIsValid(digits)) {
      return q.fail("Esse CNPJ é inválido: os dois últimos dígitos não conferem com os anteriores. Confira se digitou certo.");
    }
    q.run("/api/cnpj/", { cnpj: digits }, "Não foi possível consultar o CNPJ agora.");
  };

  return (
    <Shell>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field id="cnpj" label="CNPJ" hint="Pode colar com ou sem pontuação.">
          <input
            id="cnpj"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={cnpj}
            onChange={(e) => setCnpj(maskCnpj(e.target.value))}
            placeholder="00.000.000/0000-00"
            className={`${inputClass} font-mono tracking-wide`}
          />
        </Field>
        <SubmitButton loading={q.loading} loadingText="Consultando..." icon={<Search className="size-5" aria-hidden />}>
          Consultar CNPJ
        </SubmitButton>
      </form>
      <ServerWaking show={q.waking} />
      <ErrorBox message={q.error} />
      <Results loading={q.loading}>{q.data && <CnpjCard d={q.data} />}</Results>
    </Shell>
  );
}

const SOCIOS_VISIBLE = 6;

function CnpjCard({ d }: { d: CnpjData }) {
  const [allSocios, setAllSocios] = useState(false);
  const status = d.situacao?.nome ?? "";
  const end = d.endereco ?? {};
  const numero = end.numero && /^(SN|S\/N)$/i.test(end.numero.trim()) ? "s/n" : end.numero;
  const rua = joinParts([joinParts([end.tipo_logradouro, end.logradouro], " "), numero]);
  const cidade = joinParts([end.municipio, end.uf], " - ");
  const cep = end.cep ? maskCep(end.cep) : "";
  const enderecoCompleto = joinParts([rua, end.complemento, end.bairro, cidade, cep && `CEP ${cep}`]);
  const capital = Number(d.capital_social);
  const idade = d.data_inicio ? yearsSince(d.data_inicio) : null;
  const motivo = d.situacao?.motivo && !/sem motivo/i.test(d.situacao.motivo) ? d.situacao.motivo : "";
  const telefones = [d.telefone1, d.telefone2].map(formatPhone).filter(Boolean);
  const email = d.email?.toLowerCase() ?? "";
  const socios = d.socios ?? [];
  const secundarias = (d.atividades_secundarias ?? []).filter((a) => a.descricao);
  const principal = d.atividade_principal?.descricao ? d.atividade_principal : null;
  const cnpjFmt = maskCnpj(d.cnpj);

  const resumo = [
    `Razão social: ${d.razao_social}`,
    d.nome_fantasia && `Nome fantasia: ${d.nome_fantasia}`,
    `CNPJ: ${cnpjFmt}`,
    status && `Situação: ${status}`,
    d.data_inicio && `Abertura: ${formatDate(d.data_inicio)}`,
    enderecoCompleto && `Endereço: ${enderecoCompleto}`,
    telefones.length > 0 && `Telefone: ${telefones.join(" / ")}`,
    email && `E-mail: ${email}`,
    principal && `Atividade principal: ${formatCnae(principal.codigo)} ${principal.descricao}`,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <ResultCard
      icon={<Building2 className="size-5" />}
      title={d.razao_social}
      subtitle={joinParts([d.nome_fantasia, d.tipo], " · ")}
      badge={status && <StatusBadge tone={statusTone(status)}>{status}</StatusBadge>}
      actions={<CopyButton text={resumo} label="resumo">Copiar resumo</CopyButton>}
    >
      <DataList
        items={[
          { label: "CNPJ", value: cnpjFmt, copy: cnpjFmt, mono: true },
          {
            label: "Abertura",
            value: d.data_inicio && `${formatDate(d.data_inicio)}${idade !== null ? ` (${idade === 1 ? "1 ano" : `${idade} anos`})` : ""}`,
          },
          { label: "Situação desde", value: d.situacao?.data && `${formatDate(d.situacao.data)}${motivo ? ` · ${motivo}` : ""}` },
          { label: "Porte", value: d.porte },
          { label: "Natureza jurídica", value: d.natureza_juridica },
          { label: "Capital social", value: Number.isFinite(capital) && capital > 0 ? formatMoney(capital) : null },
          {
            label: "Simples Nacional",
            value: d.simples && (sim(d.simples.optante_simples) ? `Optante desde ${formatDate(d.simples.data_opcao)}` : "Não optante"),
          },
          { label: "MEI", value: d.mei && (sim(d.mei.optante_mei) ? `Sim, desde ${formatDate(d.mei.data_opcao)}` : "Não") },
        ]}
      />

      <DataList
        title="Contato"
        items={[
          ...telefones.map<DataItem>((t, i) => ({
            label: i === 0 ? "Telefone" : "Telefone 2",
            value: (
              <a className="text-accent-text hover:underline" href={`tel:+55${onlyDigits(t)}`}>
                {t}
              </a>
            ),
            copy: t,
          })),
          email && {
            label: "E-mail",
            value: (
              <a className="text-accent-text hover:underline" href={`mailto:${email}`}>
                {email}
              </a>
            ),
            copy: email,
          },
        ].filter((i): i is DataItem => Boolean(i))}
      />

      {enderecoCompleto && (
        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">Endereço</h4>
          <p className="text-sm text-fg">{joinParts([rua, end.complemento], " · ")}</p>
          <p className="text-sm text-muted">{joinParts([end.bairro, cidade, cep && `CEP ${cep}`], " · ")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyButton text={enderecoCompleto} label="endereço" />
            <MapLink query={joinParts([rua, end.bairro, cidade, cep])} />
          </div>
        </div>
      )}

      {principal && (
        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">Atividade principal</h4>
          <Activity code={principal.codigo} text={principal.descricao!} />
          {secundarias.length > 0 && (
            <details className="group mt-3">
              <summary className="cursor-pointer text-sm font-medium text-accent-text hover:underline">
                {secundarias.length === 1 ? "1 atividade secundária" : `${secundarias.length} atividades secundárias`}
              </summary>
              <ul className="mt-2 space-y-2">
                {secundarias.map((a, i) => (
                  <li key={`${a.codigo}-${i}`}>
                    <Activity code={a.codigo} text={a.descricao!} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {socios.length > 0 && (
        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">
            Quadro de sócios e administradores ({socios.length})
          </h4>
          <ul className="divide-y divide-line rounded-xl border border-line" data-testid="socios">
            {(allSocios ? socios : socios.slice(0, SOCIOS_VISIBLE)).map((s, i) => (
              <li key={`${s.nome}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-4 py-2.5">
                <span className="text-sm font-medium text-fg">{s.nome}</span>
                <span className="text-xs text-muted">
                  {joinParts([s.qualificacao, s.data_entrada && `desde ${formatDate(s.data_entrada)}`], " · ")}
                </span>
              </li>
            ))}
          </ul>
          {socios.length > SOCIOS_VISIBLE && (
            <button type="button" onClick={() => setAllSocios((v) => !v)} className={`${secondaryButton} mt-2`}>
              {allSocios ? "Mostrar menos" : `Mostrar todos os ${socios.length}`}
            </button>
          )}
        </div>
      )}
    </ResultCard>
  );
}

function Activity({ code, text }: { code?: string | null; text: string }) {
  return (
    <p className="flex gap-2 text-sm text-fg">
      {code && <span className="shrink-0 rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-muted">{formatCnae(code)}</span>}
      <span>{text}</span>
    </p>
  );
}

// ------------------------------------------------------------------ Consulta CEP

type CepData = { cep: string; state: string; city: string; neighborhood?: string; street?: string; complement?: string; ibge?: string };

export function CepConsult() {
  const [cep, setCep] = useState("");
  const q = useApi<CepData>();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const digits = onlyDigits(cep);
    if (!digits) return q.fail("Digite o CEP que você quer consultar.");
    if (digits.length !== 8) return q.fail(`O CEP tem 8 dígitos e você digitou ${digits.length}.`);
    q.run("/api/cep/", { cep: digits }, "Não foi possível consultar o CEP agora.");
  };

  return (
    <Shell>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field id="cep" label="CEP">
          <input
            id="cep"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            value={cep}
            onChange={(e) => setCep(maskCep(e.target.value))}
            placeholder="00000-000"
            className={`${inputClass} font-mono tracking-wide`}
          />
        </Field>
        <SubmitButton loading={q.loading} loadingText="Consultando..." icon={<Search className="size-5" aria-hidden />}>
          Consultar CEP
        </SubmitButton>
      </form>
      <ServerWaking show={q.waking} />
      <ErrorBox message={q.error} />
      <Results loading={q.loading}>{q.data && <CepCard d={q.data} />}</Results>
    </Shell>
  );
}

function CepCard({ d }: { d: CepData }) {
  const cep = maskCep(d.cep);
  const cidade = joinParts([d.city, d.state], " - ");
  const endereco = joinParts([d.street, d.neighborhood, cidade, cep]);
  return (
    <ResultCard
      icon={<MapPin className="size-5" />}
      title={d.street || `CEP geral de ${d.city}`}
      subtitle={joinParts([d.neighborhood, cidade], " · ")}
      actions={
        <>
          <CopyButton text={endereco} label="endereço" />
          <MapLink query={endereco} />
        </>
      }
    >
      <DataList
        items={[
          { label: "CEP", value: cep, copy: cep, mono: true },
          { label: "Logradouro", value: d.street, copy: d.street },
          { label: "Complemento", value: d.complement },
          { label: "Bairro", value: d.neighborhood },
          { label: "Cidade", value: d.city },
          { label: "Estado", value: d.state && `${stateName(d.state)} (${d.state.toUpperCase()})` },
          { label: "Código IBGE do município", value: d.ibge, copy: d.ibge, mono: true },
        ]}
      />
      {!d.street && <Note>Este é um CEP único para a cidade toda: as ruas não têm CEP próprio.</Note>}
    </ResultCard>
  );
}

// ------------------------------------------------------------------ Meu IP / Consulta IP

type IpData = {
  ip: string;
  city?: string | null;
  state?: string | null;
  state_code?: string | null;
  country?: string | null;
  country_code?: string | null;
  continent?: string | null;
  time_zone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isp?: string | null;
  asn?: number | string | null;
};

export function GeoIpConsult() {
  const [ip, setIp] = useState("");
  const [mine, setMine] = useState(false);
  const q = useApi<IpData>();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = ip.trim();
    if (!value) return q.fail("Digite um IP ou clique em Ver meu IP.");
    setMine(false);
    q.run("/api/geoip/", { ip: value }, "Não foi possível consultar esse IP agora.");
  };

  const myIp = () => {
    setMine(true);
    q.run("/api/geoip/", { ip: "me" }, "Não foi possível descobrir o seu IP agora.");
  };

  return (
    <Shell>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field id="ip" label="Endereço IP" hint="IPv4 (8.8.8.8) ou IPv6.">
          <input
            id="ip"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder="Ex.: 8.8.8.8"
            className={`${inputClass} font-mono`}
          />
        </Field>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <SubmitButton loading={q.loading && !mine} loadingText="Consultando..." disabled={q.loading} icon={<Search className="size-5" aria-hidden />}>
            Consultar IP
          </SubmitButton>
          <button type="button" onClick={myIp} disabled={q.loading} className={`${secondaryButton} px-5 py-3 text-base`} data-testid="my-ip">
            <LocateFixed className={`size-5 ${q.loading && mine ? "animate-pulse" : ""}`} aria-hidden />
            Ver meu IP
          </button>
        </div>
      </form>
      <ServerWaking show={q.waking} />
      <ErrorBox message={q.error} />
      <Results loading={q.loading}>{q.data && <IpCard d={q.data} mine={mine} />}</Results>
    </Shell>
  );
}

function localTime(timeZone: string) {
  try {
    return new Intl.DateTimeFormat("pt-BR", { timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date());
  } catch {
    return "";
  }
}

function IpCard({ d, mine }: { d: IpData; mine: boolean }) {
  const lugar = joinParts([d.city, d.state_code || d.state, d.country]);
  const temCoordenadas = typeof d.latitude === "number" && typeof d.longitude === "number";
  const coords = temCoordenadas ? `${d.latitude!.toFixed(4)}, ${d.longitude!.toFixed(4)}` : "";
  const hora = d.time_zone ? localTime(d.time_zone) : "";
  return (
    <ResultCard
      icon={<Globe className="size-5" />}
      title={<span className="font-mono">{d.ip}</span>}
      subtitle={mine ? `Seu IP público${lugar ? ` · ${lugar}` : ""}` : lugar || "Localização não identificada"}
      badge={d.country_code && <StatusBadge tone="neutral">{d.country_code}</StatusBadge>}
      actions={
        <>
          <CopyButton text={d.ip} label="IP" />
          {temCoordenadas && <MapLink query={`${d.latitude},${d.longitude}`}>Ver região no mapa</MapLink>}
        </>
      }
    >
      <DataList
        items={[
          { label: "Cidade", value: d.city },
          { label: "Estado", value: d.state },
          { label: "País", value: d.country },
          { label: "Continente", value: d.continent },
          { label: "Fuso horário", value: d.time_zone && `${d.time_zone}${hora ? ` · agora ${hora}` : ""}` },
          { label: "Provedor", value: d.isp },
          { label: "ASN", value: d.asn ? `AS${d.asn}` : null, mono: true },
          { label: "Coordenadas aproximadas", value: coords, copy: coords, mono: true },
        ]}
      />
      <Note>
        A localização por IP é aproximada: indica a região do provedor de internet, nunca o endereço de uma pessoa.
      </Note>
    </ResultCard>
  );
}

// ------------------------------------------------------------------ Validar CPF / CNPJ (no navegador)

const DOCS = {
  cpf: {
    label: "CPF",
    size: 11,
    unit: "dígitos",
    placeholder: "000.000.000-00",
    clean: onlyDigits,
    mask: maskCpf,
    isValid: cpfIsValid,
    inputMode: "numeric" as const,
    hint: "O resultado aparece assim que os 11 dígitos estiverem completos.",
  },
  cnpj: {
    label: "CNPJ",
    size: 14,
    unit: "caracteres",
    placeholder: "00.000.000/0000-00",
    clean: (t: string) => cleanCnpj(t),
    mask: (t: string) => maskCnpj(t, true),
    isValid: cnpjIsValid,
    inputMode: "text" as const,
    hint: "Aceita também o CNPJ alfanumérico (com letras), emitido desde julho de 2026.",
  },
};

function DocValidator({ kind }: { kind: keyof typeof DOCS }) {
  const doc = DOCS[kind];
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const clean = doc.clean(value);
  const complete = clean.length === doc.size;

  let error: string | null = null;
  if (submitted && !complete) {
    const falta = doc.size - clean.length;
    error = clean.length === 0 ? `Digite o ${doc.label} que você quer validar.` : `Faltam ${falta} ${falta === 1 ? doc.unit.slice(0, -1) : doc.unit}.`;
  }

  return (
    <Shell>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
        className="space-y-4"
        noValidate
      >
        <Field id={kind} label={doc.label} hint={doc.hint}>
          <input
            id={kind}
            type="text"
            inputMode={doc.inputMode}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={value}
            onChange={(e) => {
              setValue(doc.mask(e.target.value));
              setSubmitted(false);
            }}
            placeholder={doc.placeholder}
            className={`${inputClass} font-mono tracking-wide`}
          />
        </Field>
        <SubmitButton icon={<CircleCheck className="size-5" aria-hidden />}>Validar {doc.label}</SubmitButton>
      </form>
      <ErrorBox message={error} />
      <div aria-live="polite">{complete && <DocVerdict kind={kind} clean={clean} />}</div>
      <div className="mt-4">
        <Note>
          A verificação é feita no seu navegador: o número não é enviado a nenhum servidor. Ela confere a matemática dos
          dígitos verificadores; não diz se o {doc.label} está ativo na Receita Federal nem a quem pertence.
        </Note>
      </div>
    </Shell>
  );
}

function DocVerdict({ kind, clean }: { kind: keyof typeof DOCS; clean: string }) {
  const doc = DOCS[kind];
  const valid = doc.isValid(clean);
  const formatted = doc.mask(clean);
  let reason: ReactNode;
  if (valid) {
    reason =
      kind === "cnpj" && /[A-Z]/.test(clean)
        ? "Os dígitos verificadores conferem. É um CNPJ alfanumérico, o formato novo da Receita."
        : "Os dígitos verificadores conferem.";
  } else if (/^(\w)\1+$/.test(clean)) {
    reason = `Sequências de um só caractere (como ${doc.mask("1".repeat(doc.size))}) não são válidas.`;
  } else if (kind === "cnpj" && !/\d{2}$/.test(clean)) {
    reason = "Os dois últimos caracteres do CNPJ são sempre números.";
  } else {
    reason = "Os dois dígitos finais não batem com o cálculo dos anteriores: provavelmente há um erro de digitação.";
  }
  const Icon = valid ? CircleCheck : CircleX;
  return (
    <section
      data-testid="resultado"
      data-valid={valid}
      className={`mt-6 rounded-2xl border p-6 text-center motion-safe:animate-[result-in_0.25s_ease-out] ${
        valid ? "border-success-line bg-success-soft" : "border-danger-line bg-danger-soft"
      }`}
    >
      <Icon className={`mx-auto size-10 ${valid ? "text-success" : "text-danger"}`} aria-hidden />
      <p className={`mt-2 text-xl font-semibold ${valid ? "text-success" : "text-danger"}`}>
        {doc.label} {valid ? "válido" : "inválido"}
      </p>
      <p className="mt-1 break-all font-mono text-2xl tabular-nums text-fg">{formatted}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{reason}</p>
      {valid && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <CopyButton text={formatted} label={doc.label}>
            Copiar com pontuação
          </CopyButton>
          <CopyButton text={clean} label={`${doc.label} sem pontuação`}>
            Copiar sem pontuação
          </CopyButton>
        </div>
      )}
    </section>
  );
}

export const CpfValidator = () => <DocValidator kind="cpf" />;
export const CnpjValidator = () => <DocValidator kind="cnpj" />;

// ------------------------------------------------------------------ Gerador de dados fictícios

const FAKE_FIELDS = [
  { key: "name", label: "Nome" },
  { key: "cpf", label: "CPF", brOnly: true },
  { key: "cnpj", label: "CNPJ", brOnly: true },
  { key: "email", label: "E-mail" },
  { key: "birth_date", label: "Data de nascimento" },
  { key: "company", label: "Empresa" },
  { key: "username", label: "Usuário" },
  { key: "password", label: "Senha" },
] as const;

type FakeKey = (typeof FAKE_FIELDS)[number]["key"];

const FAKE_PRESETS: Record<string, { label: string; fields: FakeKey[] }> = {
  pessoa: { label: "Pessoa", fields: ["name", "cpf", "email", "birth_date"] },
  empresa: { label: "Empresa", fields: ["company", "cnpj", "email"] },
  login: { label: "Cadastro com login", fields: ["name", "email", "username", "password"] },
};

const LOCALES = [
  { value: "pt_BR", label: "Português (Brasil)" },
  { value: "en_US", label: "Inglês (EUA)" },
  { value: "es_ES", label: "Espanhol (Espanha)" },
];

export function FakerGenerator() {
  const [fields, setFields] = useState<FakeKey[]>(FAKE_PRESETS.pessoa.fields);
  const [locale, setLocale] = useState("pt_BR");
  const q = useApi<Partial<Record<FakeKey, string>>>();
  const br = locale === "pt_BR";
  const chosen = FAKE_FIELDS.filter((f) => fields.includes(f.key) && (br || !("brOnly" in f))).map((f) => f.key);
  const preset = Object.entries(FAKE_PRESETS).find(
    ([, p]) => p.fields.length === fields.length && p.fields.every((f) => fields.includes(f)),
  )?.[0];

  const generate = () => {
    if (chosen.length === 0) return q.fail("Escolha pelo menos um campo para gerar.");
    q.run("/api/faker/", { fields: chosen.join(","), locale }, "Não foi possível gerar os dados agora.");
  };

  const toggle = (key: FakeKey) => setFields((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));

  return (
    <Shell>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          generate();
        }}
        className="space-y-5"
      >
        <Chips
          label="Modelos"
          options={Object.entries(FAKE_PRESETS).map(([value, p]) => ({ value, label: p.label }))}
          active={preset}
          onPick={(v) => setFields(FAKE_PRESETS[v].fields)}
        />
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-fg">Campos</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FAKE_FIELDS.map((f) => {
              const off = "brOnly" in f && !br;
              return (
                <label
                  key={f.key}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/30 ${
                    off ? "cursor-not-allowed border-line opacity-50" : "border-line hover:border-line-strong"
                  }`}
                  title={off ? "Só existe nos dados do Brasil" : undefined}
                >
                  <input
                    type="checkbox"
                    name="fields"
                    value={f.key}
                    checked={fields.includes(f.key) && !off}
                    disabled={off}
                    onChange={() => toggle(f.key)}
                    className="size-4 accent-[var(--accent)]"
                  />
                  <span className="text-fg">{f.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <Field id="locale" label="Dados de qual país" hint={br ? undefined : "CPF e CNPJ só existem nos dados do Brasil."}>
          <select id="locale" value={locale} onChange={(e) => setLocale(e.target.value)} className={inputClass}>
            {LOCALES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
        <SubmitButton loading={q.loading} loadingText="Gerando..." icon={<UserRound className="size-5" aria-hidden />}>
          Gerar dados
        </SubmitButton>
      </form>
      <ServerWaking show={q.waking} />
      <ErrorBox message={q.error} />
      <Results loading={q.loading}>{q.data && <FakeCard d={q.data} onAgain={generate} />}</Results>
    </Shell>
  );
}

function FakeCard({ d, onAgain }: { d: Partial<Record<FakeKey, string>>; onAgain: () => void }) {
  const present = FAKE_FIELDS.filter((f) => d[f.key]);
  const text = present.map((f) => `${f.label}: ${d[f.key]}`).join("\n");
  const idade = d.birth_date ? yearsSince(d.birth_date) : null;
  const isCompany = !d.name && !!d.company;
  return (
    <ResultCard
      icon={isCompany ? <Building2 className="size-5" /> : <UserRound className="size-5" />}
      title={d.name || d.company || d.username || "Dados gerados"}
      subtitle="Dados fictícios para teste: não pertencem a ninguém"
      actions={
        <>
          <button type="button" onClick={onAgain} className={secondaryButton}>
            <RefreshCw className="size-4" aria-hidden />
            Gerar outro
          </button>
          <CopyButton text={text} label="tudo">
            Copiar tudo
          </CopyButton>
          <CopyButton text={JSON.stringify(d, null, 2)} label="JSON">
            Copiar como JSON
          </CopyButton>
        </>
      }
    >
      <DataList
        items={present.map((f) => ({
          label: f.label,
          value:
            f.key === "birth_date"
              ? `${formatDate(d.birth_date)}${idade !== null ? ` (${idade} anos)` : ""}`
              : d[f.key],
          copy: f.key === "birth_date" ? formatDate(d.birth_date) : d[f.key],
          mono: f.key === "cpf" || f.key === "cnpj" || f.key === "password" || f.key === "username",
        }))}
      />
    </ResultCard>
  );
}

// ------------------------------------------------------------------ Feriados nacionais

type Holiday = { date: string; name: string; type: "feriado" | "facultativo"; obs?: string };

/** Calculado no navegador (Páscoa, datas fixas e leis): não depende de servidor. */
function holidaysOf(year: number): Holiday[] {
  return calendarioFeriados(year).map((f) => ({
    date: isoData(f.data),
    name: f.nome,
    type: f.facultativo ? "facultativo" : "feriado",
    obs: f.obs,
  }));
}

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function HolidaysConsult() {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(String(thisYear));
  const [list, setList] = useState<Holiday[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = (value: string) => {
    const n = Number(value);
    if (!/^\d{4}$/.test(value.trim()) || n < 1900 || n > 2100) {
      setList(null);
      return setError("Digite um ano entre 1900 e 2100.");
    }
    setError(null);
    setList(holidaysOf(n));
  };

  return (
    <Shell>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          query(year);
        }}
        className="space-y-4"
        noValidate
      >
        <Field id="year" label="Ano">
          <input
            id="year"
            type="number"
            inputMode="numeric"
            min={1900}
            max={2100}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Chips
          label="Atalhos"
          options={[thisYear, thisYear + 1].map((y) => ({ value: String(y), label: String(y) }))}
          onPick={(y) => {
            setYear(y);
            query(y);
          }}
        />
        <SubmitButton icon={<CalendarDays className="size-5" aria-hidden />}>Consultar feriados</SubmitButton>
      </form>
      <ErrorBox message={error} />
      {list && <HolidaysCard key={list[0]?.date} list={list} />}
    </Shell>
  );
}

function HolidaysCard({ list }: { list: Holiday[] }) {
  const today = new Date();
  const days = list.map((h) => ({ ...h, info: holidayDay(h.date, today) }));
  const year = list[0]?.date.slice(0, 4) ?? "";
  const feriados = days.filter((h) => h.type !== "facultativo");
  const facultativos = days.length - feriados.length;
  const longos = feriados.filter((h) => h.info.longWeekend === "feriadao").length;
  const next = days.find((h) => h.type !== "facultativo" && h.info.daysFromToday >= 0);
  const quando = (n: number) => (n === 0 ? "é hoje" : n === 1 ? "é amanhã" : `daqui a ${n} dias`);

  return (
    <ResultCard
      icon={<CalendarDays className="size-5" />}
      title={`Feriados nacionais de ${year}`}
      subtitle={joinParts(
        [
          `${feriados.length} feriados`,
          facultativos > 0 && `${facultativos} pontos facultativos`,
          longos > 0 && `${longos} ${longos === 1 ? "feriadão" : "feriadões"}`,
        ],
        " · ",
      )}
      testId="resultado"
    >
      {next && (
        <div className="flex items-center gap-3 rounded-xl border border-accent/25 bg-accent-soft p-4" data-testid="proximo-feriado">
          <PartyPopper className="size-6 shrink-0 text-accent-text" aria-hidden />
          <p className="text-sm text-fg">
            <span className="font-semibold">Próximo feriado: {next.name}</span>
            <span className="text-muted">
              {" "}
              · {next.info.weekday}, {next.info.day} {next.info.month} · {quando(next.info.daysFromToday)}
            </span>
          </p>
        </div>
      )}
      <ul className="-my-2 divide-y divide-line">
        {days.map((h) => {
          const past = h.info.daysFromToday < 0;
          const feriado = h.type !== "facultativo";
          const weekend = h.info.weekday === "sábado" || h.info.weekday === "domingo";
          return (
            <li key={`${h.date}-${h.name}`} className={`flex items-center gap-4 py-3 ${past ? "opacity-55" : ""}`}>
              <div className="w-12 shrink-0 rounded-lg border border-line bg-surface-2 py-1 text-center" aria-hidden>
                <div className="text-lg font-bold leading-tight tabular-nums text-fg">{h.info.day}</div>
                <div className="text-[11px] uppercase tracking-wide text-subtle">{h.info.month}</div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-fg">
                  <span className="sr-only">
                    {h.info.day} {h.info.month}:{" "}
                  </span>
                  {h.name}
                </p>
                <p className="text-sm text-muted">
                  {capitalize(h.info.weekday)}
                  {h.obs && ` · ${h.obs}`}
                </p>
              </div>
              <div className="flex flex-wrap justify-end gap-1.5">
                {!feriado && <StatusBadge tone="neutral">Ponto facultativo</StatusBadge>}
                {feriado && h.info.longWeekend === "feriadao" && <StatusBadge tone="success">Feriadão</StatusBadge>}
                {feriado && h.info.longWeekend === "ponte" && <StatusBadge tone="warning">Dá para emendar</StatusBadge>}
                {feriado && weekend && <StatusBadge tone="neutral">No fim de semana</StatusBadge>}
              </div>
            </li>
          );
        })}
      </ul>
      <Note>
        Só feriados nacionais: estaduais e municipais variam conforme a cidade. Os pontos facultativos seguem o costume do
        governo federal, e a portaria de cada ano pode mudar datas e horários. Para contar prazos, use a{" "}
        <Link to="/calculadora-dias-uteis" className="text-accent-text hover:underline">
          calculadora de dias úteis
        </Link>
        .
      </Note>
    </ResultCard>
  );
}

// ------------------------------------------------------------------ Conversor de moedas

const CURRENCIES = [
  { code: "BRL", name: "Real" },
  { code: "USD", name: "Dólar americano" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "Libra esterlina" },
  { code: "JPY", name: "Iene japonês" },
  { code: "CAD", name: "Dólar canadense" },
  { code: "AUD", name: "Dólar australiano" },
  { code: "CHF", name: "Franco suíço" },
  { code: "CNY", name: "Yuan chinês" },
  { code: "INR", name: "Rúpia indiana" },
];

type CurrencyData = { from: string; to: string; amount: number; rate: number; converted: number; source?: string };

export function CurrencyConverter() {
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("BRL");
  const q = useApi<CurrencyData>();

  const convert = (f = from, t = to) => {
    const value = parseNumber(amount);
    if (!Number.isFinite(value) || value <= 0) return q.fail("Digite um valor maior que zero, como 100 ou 1.250,50.");
    if (f === t) return q.fail("Escolha duas moedas diferentes.");
    q.run("/api/currency/", { from: f, to: t, amount: String(value) }, "Não foi possível obter a cotação agora.");
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
    if (q.data) convert(to, from);
  };

  const select = (id: string, value: string, set: (v: string) => void) => (
    <select id={id} value={value} onChange={(e) => set(e.target.value)} className={inputClass}>
      {CURRENCIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.code} · {c.name}
        </option>
      ))}
    </select>
  );

  return (
    <Shell>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          convert();
        }}
        className="space-y-4"
        noValidate
      >
        <Field id="amount" label="Valor">
          <input
            id="amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="100,00"
            className={`${inputClass} text-lg tabular-nums`}
          />
        </Field>
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <Field id="fromCurrency" label="De">
            {select("fromCurrency", from, setFrom)}
          </Field>
          <button
            type="button"
            onClick={swap}
            aria-label="Inverter moedas"
            title="Inverter moedas"
            className="mx-auto grid size-11 place-items-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:text-fg sm:mb-0.5"
          >
            <ArrowLeftRight className="size-5 rotate-90 sm:rotate-0" aria-hidden />
          </button>
          <Field id="toCurrency" label="Para">
            {select("toCurrency", to, setTo)}
          </Field>
        </div>
        <SubmitButton loading={q.loading} loadingText="Convertendo...">
          Converter
        </SubmitButton>
      </form>
      <ServerWaking show={q.waking} />
      <ErrorBox message={q.error} />
      <Results loading={q.loading}>{q.data && <CurrencyCard d={q.data} />}</Results>
    </Shell>
  );
}

function CurrencyCard({ d }: { d: CurrencyData }) {
  const plain = d.converted.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <section
      data-testid="resultado"
      aria-live="polite"
      className="mt-6 rounded-2xl border border-line bg-surface p-6 text-center shadow-sm motion-safe:animate-[result-in_0.25s_ease-out]"
    >
      <p className="text-sm text-muted">{formatMoney(d.amount, d.from)} =</p>
      <p className="mt-1 break-words text-3xl font-bold tabular-nums text-fg sm:text-4xl">{formatMoney(d.converted, d.to)}</p>
      <p className="mt-3 text-sm text-muted tabular-nums">
        1 {d.from} = {formatRate(d.rate)} {d.to}
        <span className="mx-2 text-line-strong">|</span>1 {d.to} = {formatRate(1 / d.rate)} {d.from}
      </p>
      <div className="mt-4 flex justify-center">
        <CopyButton text={plain} label="valor" />
      </div>
      <p className="mx-auto mt-4 max-w-md text-xs text-subtle">
        Cotação comercial{d.source && d.source !== "-" ? ` (fonte: ${d.source})` : ""}, sem IOF nem taxa de banco ou cartão. Na
        compra de moeda em espécie ou no cartão de crédito, o valor final é maior.
      </p>
    </section>
  );
}

// ------------------------------------------------------------------ Valor por extenso

export function NumberToText() {
  const [number, setNumber] = useState("");
  const [result, setResult] = useState<{ text: string; money: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Feito no navegador: o resultado sai na hora, sem esperar servidor
  const convert = (raw: string) => {
    try {
      const valor = lerValorReais(raw);
      setResult({ text: reaisPorExtenso(valor), money: formatarReais(valor) });
      setError(null);
    } catch (err) {
      setResult(null);
      setError(err instanceof ExtensoError ? err.message : "Não foi possível escrever esse valor por extenso.");
    }
  };

  return (
    <Shell>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          convert(number);
        }}
        className="space-y-4"
        noValidate
      >
        <Field id="number" label="Valor em reais" hint="Use vírgula para os centavos: 1.234,56.">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-subtle">R$</span>
            <input
              id="number"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="0,00"
              className={`${inputClass} pl-11 text-lg tabular-nums`}
            />
          </div>
        </Field>
        <Chips
          label="Exemplos"
          options={["100", "1.000", "1.234,56", "1.000.000"].map((v) => ({ value: v, label: v }))}
          onPick={(v) => {
            setNumber(v);
            convert(v);
          }}
        />
        <SubmitButton>Escrever por extenso</SubmitButton>
      </form>
      <ErrorBox message={error} />
      {result && <ExtensoCard key={result.money} text={result.text} money={result.money} />}
    </Shell>
  );
}

function ExtensoCard({ text, money }: { text: string; money: string }) {
  return (
    <section
      data-testid="resultado"
      aria-live="polite"
      className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-sm motion-safe:animate-[result-in_0.25s_ease-out]"
    >
      <p className="text-sm text-muted">{money} por extenso</p>
      <p className="mt-2 text-xl font-medium leading-relaxed text-fg sm:text-2xl">{capitalize(text)}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <CopyButton text={text} label="texto">
          Copiar texto
        </CopyButton>
        <CopyButton text={`${money} (${text})`} label="valor e extenso">
          Copiar como em contrato
        </CopyButton>
      </div>
      <p className="mt-3 text-xs text-subtle">
        &quot;Como em contrato&quot; copia: {money} ({text})
      </p>
    </section>
  );
}
