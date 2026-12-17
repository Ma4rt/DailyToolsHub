import type { ReactNode } from "react";

/** Peças de formulário e resultado usadas pelas calculadoras e geradores. */

export const inputClass =
  "w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 bg-white";

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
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
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">R$</span>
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

export function SubmitButton({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
    >
      {children}
    </button>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 flex gap-2">
      <span aria-hidden>❌</span>
      <span>{message}</span>
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="text-xs text-gray-500 leading-relaxed">{children}</p>;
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
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <tbody>
          {rows.map((row, i) => {
            const kind = row.kind ?? "plus";
            const color = kind === "minus" ? "text-red-600" : kind === "total" ? "text-gray-900" : kind === "info" ? "text-gray-600" : "text-gray-900";
            return (
              <tr key={i} className={`border-b border-gray-100 last:border-0 ${kind === "total" ? "bg-gray-50 font-semibold" : ""}`}>
                <td className="px-4 py-3 align-top">
                  <div className={kind === "info" ? "text-gray-600" : "text-gray-800"}>{row.label}</div>
                  {row.detail && <div className="text-xs text-gray-500 mt-0.5">{row.detail}</div>}
                </td>
                <td className={`px-4 py-3 text-right whitespace-nowrap align-top tabular-nums ${color}`}>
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
  const styles = tone === "green" ? "bg-green-50 border-green-200 text-green-800" : "bg-blue-50 border-blue-200 text-blue-800";
  return (
    <div className={`rounded-lg border p-5 text-center ${styles}`} role="status">
      <div className="text-sm font-medium">{label}</div>
      <div className="text-3xl sm:text-4xl font-bold mt-1 tabular-nums break-words">{value}</div>
    </div>
  );
}

export function percent(valor: number) {
  return (valor * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%";
}
