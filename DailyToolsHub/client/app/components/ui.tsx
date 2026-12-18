import { CircleAlert, Loader2 } from "lucide-react";
import type { ReactNode } from "react";

/** Peças de formulário e resultado usadas pelas calculadoras, consultas e geradores. */

export const inputClass =
  "w-full rounded-lg border border-line-strong bg-surface px-4 py-3 text-fg placeholder:text-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-fg transition-colors hover:border-line-strong hover:bg-surface-2 disabled:opacity-50";

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-subtle">{hint}</p>}
    </div>
  );
}

/** Aceita "3.500,50", "3500,5", "3500.50" ou "R$ 3.500". Vazio vira NaN. */
export function parseReais(texto: string): number {
  let t = texto.replace(/[R$\s]/g, "");
  if (!t) return NaN;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if ((t.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(t)) t = t.replace(/\./g, "");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

export function MoneyInput({
  id,
  value,
  onChange,
  placeholder = "0,00",
  required,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-subtle">R$</span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className={`${inputClass} pl-11`}
      />
    </div>
  );
}

/** Botão principal do formulário. Com loading, mostra o giro e o texto de espera. */
export function SubmitButton({
  children,
  disabled,
  loading = false,
  loadingText = "Aguarde...",
  icon,
}: {
  children: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      aria-busy={loading}
      className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 font-medium text-accent-fg shadow-sm transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <>
          <Loader2 className="size-5 animate-spin" aria-hidden />
          {loadingText}
        </>
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
}

/** Sugestões rápidas que preenchem o formulário (ou já consultam). */
export function Chips<T extends string>({
  label,
  options,
  onPick,
  active,
}: {
  label: string;
  options: { value: T; label: string }[];
  onPick: (value: T) => void;
  active?: T;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="text-xs font-medium text-subtle">{label}:</span>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onPick(o.value)}
          aria-pressed={active === undefined ? undefined : active === o.value}
          className={`rounded-full border px-3 py-1 text-sm transition-colors ${
            active === o.value
              ? "border-accent bg-accent-soft text-accent-text"
              : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="mt-4 flex gap-2.5 rounded-xl border border-danger-line bg-danger-soft p-4 text-sm text-danger">
      <CircleAlert className="mt-px size-5 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="text-xs leading-relaxed text-subtle">{children}</p>;
}

export type ValueRow = {
  label: ReactNode;
  value: number;
  detail?: ReactNode;
  /** plus = provento, minus = desconto, total = linha de total, info = só informação */
  kind?: "plus" | "minus" | "total" | "info";
};

export function formatBRL(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function ValueTable({ rows, caption }: { rows: ValueRow[]; caption?: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <table className="w-full text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <tbody>
          {rows.map((row, i) => {
            const kind = row.kind ?? "plus";
            const color = kind === "minus" ? "text-danger" : kind === "info" ? "text-muted" : "text-fg";
            return (
              <tr key={i} className={`border-b border-line last:border-0 ${kind === "total" ? "bg-surface-2 font-semibold" : ""}`}>
                <td className="px-4 py-3 align-top">
                  <div className={kind === "info" ? "text-muted" : "text-fg"}>{row.label}</div>
                  {row.detail && <div className="mt-0.5 text-xs text-subtle">{row.detail}</div>}
                </td>
                <td className={`whitespace-nowrap px-4 py-3 text-right align-top tabular-nums ${color}`}>
                  {kind === "minus" ? "− " : ""}
                  {formatBRL(row.value)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function BigResult({ label, value, tone = "green" }: { label: string; value: string; tone?: "green" | "blue" }) {
  const styles = tone === "green" ? "border-success-line bg-success-soft text-success" : "border-accent/30 bg-accent-soft text-accent-text";
  return (
    <div className={`rounded-xl border p-5 text-center motion-safe:animate-[result-in_0.25s_ease-out] ${styles}`} role="status">
      <div className="text-sm font-medium">{label}</div>
      <div className="mt-1 break-words text-3xl font-bold tabular-nums text-fg sm:text-4xl">{value}</div>
    </div>
  );
}

export function percent(valor: number) {
  return (valor * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%";
}
