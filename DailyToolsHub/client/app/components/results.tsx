import { Check, Copy, ExternalLink, MapPin } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { secondaryButton } from "./ui";

/** Peças para mostrar resultados de consultas: cartão, selo, lista de dados, copiar e mapa. */

export function ResultCard({
  title,
  subtitle,
  badge,
  icon,
  actions,
  children,
  testId = "resultado",
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  testId?: string;
}) {
  return (
    <section
      className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm motion-safe:animate-[result-in_0.25s_ease-out]"
      aria-live="polite"
      data-testid={testId}
    >
      <header className="flex flex-wrap items-start gap-3 border-b border-line bg-surface-2/60 px-5 py-4">
        {icon && (
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-text" aria-hidden>
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold leading-snug text-fg break-words">{title}</h3>
          {subtitle && <p className="mt-0.5 text-sm text-muted break-words">{subtitle}</p>}
        </div>
        {badge}
      </header>
      {children && <div className="space-y-5 px-5 py-5">{children}</div>}
      {actions && <footer className="flex flex-wrap gap-2 border-t border-line px-5 py-3">{actions}</footer>}
    </section>
  );
}

const TONES = {
  success: "border-success-line bg-success-soft text-success",
  danger: "border-danger-line bg-danger-soft text-danger",
  warning: "border-warning-line bg-warning-soft text-warning",
  neutral: "border-line bg-surface-2 text-muted",
} as const;

export type Tone = keyof typeof TONES;

export function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export type DataItem = {
  label: string;
  value: ReactNode;
  /** Texto copiado pelo botão ao lado (sem ele, não há botão). */
  copy?: string;
  /** Ocupa a linha inteira (textos longos). */
  wide?: boolean;
  mono?: boolean;
};

/** Pares rótulo/valor em grade. Itens sem valor não aparecem. */
export function DataList({ items, title }: { items: DataItem[]; title?: string }) {
  const visible = items.filter((i) => i.value !== null && i.value !== undefined && i.value !== "");
  if (visible.length === 0) return null;
  return (
    <div>
      {title && <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">{title}</h4>}
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {visible.map((item) => (
          <div key={item.label} className={`min-w-0 ${item.wide ? "sm:col-span-2" : ""}`}>
            <dt className="text-xs text-subtle">{item.label}</dt>
            <dd className={`mt-0.5 flex items-start gap-1.5 text-sm text-fg ${item.mono ? "font-mono tabular-nums" : ""}`}>
              <span className="min-w-0 break-words">{item.value}</span>
              {item.copy && <CopyButton text={item.copy} label={item.label} compact />}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Copia para a área de transferência e confirma por 1,5 s. */
export function CopyButton({ text, label, compact = false, children }: { text: string; label: string; compact?: boolean; children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    // Valores em reais vêm do toLocaleString com espaço não separável: na cópia vira espaço comum
    const plain = text.replace(/\u00a0|\u202f/g, " ");
    try {
      await navigator.clipboard.writeText(plain);
    } catch {
      // Navegador sem permissão: seleciona um campo temporário e usa o comando antigo
      const area = document.createElement("textarea");
      area.value = plain;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1500);
  };
  const Icon = copied ? Check : Copy;
  if (compact) {
    return (
      <button
        type="button"
        onClick={copy}
        title={copied ? "Copiado!" : `Copiar ${label.toLowerCase()}`}
        aria-label={copied ? "Copiado" : `Copiar ${label.toLowerCase()}`}
        className={`-my-0.5 grid size-6 shrink-0 place-items-center rounded-md transition-colors hover:bg-surface-2 ${copied ? "text-success" : "text-subtle hover:text-fg"}`}
      >
        <Icon className="size-3.5" aria-hidden />
      </button>
    );
  }
  return (
    <button type="button" onClick={copy} className={secondaryButton}>
      <Icon className={`size-4 ${copied ? "text-success" : ""}`} aria-hidden />
      <span aria-live="polite">{copied ? "Copiado!" : children ?? `Copiar ${label.toLowerCase()}`}</span>
    </button>
  );
}

/** Abre o lugar no Google Maps (endereço em texto ou coordenadas). */
export function MapLink({ query, children = "Ver no mapa" }: { query: string; children?: ReactNode }) {
  return (
    <a
      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={secondaryButton}
    >
      <MapPin className="size-4" aria-hidden />
      {children}
      <ExternalLink className="size-3.5 text-subtle" aria-hidden />
    </a>
  );
}
