import { CornerDownLeft, History, Search, SearchX, Star, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { OPEN_SEARCH_EVENT } from "../lib/open-search";
import { searchTools } from "../lib/search";
import { useFavorites, useRecents } from "../lib/user-tools";
import { CATEGORIES, TOOLS, type ToolInfo } from "../tools/registry";
import { ToolIconTile } from "./ToolCard";

/** Sugestões quando a busca está vazia e a pessoa ainda não tem favoritas nem recentes suficientes. */
const POPULAR = ["juntar-pdf", "calculadora-salario-liquido", "heic-para-jpg", "gerador-pix-qr-code", "consulta-cnpj", "comprimir-imagem"];
const MAX_RESULTS = 8;

const bySlug = new Map(TOOLS.map((t) => [t.slug, t]));
const categoryLabel = new Map(CATEGORIES.map((c) => [c.key, c.label]));
const toTools = (slugs: string[]) => slugs.map((s) => bySlug.get(s)).filter((t): t is ToolInfo => !!t);

type Group = { label: string; icon: ReactNode; tools: ToolInfo[] };

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

export function CommandPalette() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const { favorites } = useFavorites();
  const recents = useRecents();

  // Atalhos: Ctrl+K (⌘K no Mac) de qualquer lugar; "/" quando não estiver digitando
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !isTyping(e.target)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
      input.current?.focus();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  const groups: Group[] = useMemo(() => {
    if (query.trim()) {
      return [{ label: "Resultados", icon: null, tools: searchTools(query, TOOLS).slice(0, MAX_RESULTS) }];
    }
    const fav = toTools(favorites);
    const rec = toTools(recents.filter((s) => !favorites.includes(s)));
    const shown = new Set([...fav, ...rec].map((t) => t.slug));
    const popular = toTools(POPULAR.filter((s) => !shown.has(s))).slice(0, Math.max(3, 6 - shown.size));
    return [
      { label: "Favoritas", icon: <Star className="size-3.5" aria-hidden />, tools: fav },
      { label: "Usadas recentemente", icon: <History className="size-3.5" aria-hidden />, tools: rec },
      { label: "Mais procuradas", icon: <TrendingUp className="size-3.5" aria-hidden />, tools: popular },
    ].filter((g) => g.tools.length > 0);
  }, [query, favorites, recents]);

  const flat = groups.flatMap((g) => g.tools);
  const activeIndex = Math.min(active, Math.max(0, flat.length - 1));

  useEffect(() => {
    document.getElementById(`busca-opcao-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const go = (tool: ToolInfo) => {
    setOpen(false);
    navigate(`/${tool.slug}`);
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!flat.length) return;
      const step = e.key === "ArrowDown" ? 1 : flat.length - 1;
      setActive((activeIndex + step) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (flat[activeIndex]) go(flat[activeIndex]);
    }
  };

  let index = -1;
  return (
    <dialog
      ref={dialog}
      aria-label="Buscar ferramenta"
      className="palette m-0 mx-auto mt-[10vh] w-[calc(100%-1.5rem)] max-w-xl overflow-hidden rounded-2xl border border-line bg-surface p-0 text-fg shadow-2xl shadow-black/20 backdrop:bg-transparent"
      onClose={() => {
        setOpen(false);
        // Limpa ao fechar (e não ao abrir): assim a busca já reabre vazia, sem mostrar a anterior por um instante
        setQuery("");
        setActive(0);
        document.documentElement.style.overflow = "";
      }}
      onClick={(e) => {
        // Clique fora da janela (no fundo escurecido) fecha
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) setOpen(false);
      }}
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-5 shrink-0 text-subtle" aria-hidden />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="busca-rapida-lista"
          aria-activedescendant={flat.length ? `busca-opcao-${activeIndex}` : undefined}
          aria-autocomplete="list"
          aria-label="Buscar ferramenta"
          autoComplete="off"
          spellCheck={false}
          placeholder="O que você precisa fazer?"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onInputKey}
          className="h-14 w-full bg-transparent text-base text-fg outline-none placeholder:text-subtle"
          data-testid="palette-input"
        />
        <kbd className="hidden shrink-0 rounded-md border border-line px-1.5 py-0.5 font-sans text-[11px] text-subtle sm:block">Esc</kbd>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="shrink-0 rounded-lg px-2 py-1 text-sm font-medium text-accent-text sm:hidden"
        >
          Fechar
        </button>
      </div>

      <div id="busca-rapida-lista" role="listbox" aria-label="Ferramentas" className="max-h-[min(60vh,26rem)] overflow-y-auto p-2">
        {flat.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted">
            <SearchX className="size-6 text-subtle" aria-hidden />
            Nenhuma ferramenta encontrada para “{query.trim()}”.
          </div>
        )}
        {groups.map((group) => (
          <div key={group.label} role="group" aria-label={group.label} className="mb-1 last:mb-0">
            <div className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-xs font-medium text-subtle">
              {group.icon}
              {group.label}
            </div>
            {group.tools.map((tool) => {
              index += 1;
              const i = index;
              const selected = i === activeIndex;
              return (
                <div
                  key={`${group.label}-${tool.slug}`}
                  id={`busca-opcao-${i}`}
                  role="option"
                  aria-selected={selected}
                  onMouseMove={() => active !== i && setActive(i)}
                  onClick={() => go(tool)}
                  className={`group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${selected ? "bg-surface-2" : ""}`}
                  data-testid="palette-option"
                >
                  <ToolIconTile slug={tool.slug} className="size-9 rounded-lg" iconClass="size-[18px]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-fg">{tool.name}</div>
                    <div className="truncate text-xs text-subtle">{categoryLabel.get(tool.category)}</div>
                  </div>
                  {selected && <CornerDownLeft className="size-4 shrink-0 text-subtle" aria-hidden />}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="hidden items-center gap-4 border-t border-line px-4 py-2.5 text-xs text-subtle sm:flex">
        <span>
          <kbd className="font-sans">↑</kbd> <kbd className="font-sans">↓</kbd> navegar
        </span>
        <span>
          <kbd className="font-sans">Enter</kbd> abrir
        </span>
        <span>
          <kbd className="font-sans">Esc</kbd> fechar
        </span>
      </div>
    </dialog>
  );
}
