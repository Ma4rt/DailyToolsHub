import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { CATEGORIES } from "../tools/registry";
import { openSearch } from "../lib/open-search";
import { ThemeMenu } from "./ThemeMenu";

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-lg font-semibold tracking-tight text-fg outline-none focus-visible:outline-2 focus-visible:outline-accent">
      <img src="/favicon.svg" alt="" width={32} height={32} className="size-8" />
      <span>DailyToolsHub</span>
    </Link>
  );
}

export function SiteHeader() {
  // "Ctrl K" no HTML gerado; no Mac troca para "⌘ K" depois de carregar
  const [shortcut, setShortcut] = useState("Ctrl K");
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setShortcut("⌘ K");
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Logo />
        <div className="flex-1" />
        <button
          type="button"
          onClick={openSearch}
          aria-label="Buscar ferramenta"
          aria-keyshortcuts="Control+K Meta+K"
          data-testid="search-button"
          className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-subtle shadow-sm transition-colors hover:border-line-strong hover:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-64"
        >
          <Search className="size-[18px] shrink-0" aria-hidden />
          <span className="hidden sm:inline">Buscar ferramenta...</span>
          <kbd className="ml-auto hidden rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-sans text-[11px] font-medium text-subtle sm:inline">
            {shortcut}
          </kbd>
        </button>
        <ThemeMenu />
      </div>
    </header>
  );
}

const footerLink = "text-muted transition-colors hover:text-fg";

const INSTITUCIONAL = [
  { to: "/sobre", label: "Sobre" },
  { to: "/contato", label: "Contato" },
  { to: "/privacidade", label: "Privacidade" },
  { to: "/termos", label: "Termos de uso" },
];

// Rodapé compacto: duas linhas no computador (marca + institucional, categorias + ©), sem colunas altas
export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface/60">
      <div className="mx-auto max-w-6xl px-4 py-6 text-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Logo />
            <span className="text-subtle">Ferramentas grátis, sem cadastro.</span>
          </div>
          <nav aria-label="Institucional">
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {INSTITUCIONAL.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className={footerLink}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Categorias">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
              {CATEGORIES.map((c) => (
                <li key={c.key}>
                  <Link to={`/#${c.key}`} className={footerLink}>
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="shrink-0 text-xs text-subtle">© {new Date().getFullYear()} DailyToolsHub</p>
        </div>
      </div>
    </footer>
  );
}
