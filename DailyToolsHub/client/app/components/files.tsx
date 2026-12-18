import { Lock, Upload } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

/** Peças das ferramentas que recebem arquivos: área de soltar, aviso de privacidade e barra de progresso. */

/**
 * Área para escolher ou arrastar arquivos. A área inteira abre o seletor; o botão é o alvo do teclado.
 * `filter` descarta o que não serve (ex.: só PDFs) antes de chamar `onFiles`.
 */
export function FileDrop({
  accept,
  multiple = false,
  filter = () => true,
  onFiles,
  label,
  hint,
  icon,
  disabled = false,
  testId,
}: {
  accept: string;
  multiple?: boolean;
  filter?: (file: File) => boolean;
  onFiles: (files: File[]) => void;
  label: string;
  hint: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  testId?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const pick = (list: FileList | null) => {
    const files = Array.from(list ?? []).filter(filter);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };
  return (
    <div
      onClick={() => !disabled && input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!disabled) pick(e.dataTransfer.files);
      }}
      className={`group flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
        dragging ? "border-accent bg-accent-soft" : "border-line-strong hover:border-accent/50 hover:bg-surface-2/60"
      } ${disabled ? "pointer-events-none opacity-60" : ""}`}
      data-dragging={dragging || undefined}
    >
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        data-testid={testId}
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = ""; // permite escolher o mesmo arquivo de novo
        }}
      />
      <span
        className={`mb-3 grid size-12 place-items-center rounded-xl transition-colors ${
          dragging ? "bg-accent text-accent-fg" : "bg-accent-soft text-accent-text group-hover:bg-accent group-hover:text-accent-fg"
        }`}
        aria-hidden
      >
        {icon ?? <Upload className="size-6" strokeWidth={1.75} />}
      </span>
      <button
        type="button"
        disabled={disabled}
        className="rounded-lg bg-fg px-5 py-2.5 font-medium text-canvas transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
      >
        {label}
      </button>
      <p className="mt-2 text-sm text-subtle">{dragging ? "Pode soltar" : hint}</p>
    </div>
  );
}

export function PrivacyNote({ children = "Processado no seu navegador: seus arquivos não são enviados para nenhum servidor." }: { children?: ReactNode }) {
  return (
    <p className="flex items-center justify-center gap-1.5 text-center text-xs text-subtle">
      <Lock className="size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** Barra de progresso; sem `value` fica animada (tempo indeterminado). */
export function ProgressBar({ value, label }: { value?: number; label: string }) {
  const pct = value === undefined ? undefined : Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct === undefined ? undefined : Math.round(pct)}
      className="h-2 w-full overflow-hidden rounded-full bg-line"
    >
      <div
        className={`h-full rounded-full bg-accent transition-[width] duration-300 ${pct === undefined ? "w-1/3 animate-[indeterminate_1.2s_ease-in-out_infinite]" : ""}`}
        style={pct === undefined ? undefined : { width: `${pct}%` }}
      />
    </div>
  );
}
