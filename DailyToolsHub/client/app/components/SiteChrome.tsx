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

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Ferramentas grátis para o dia a dia: PDF, imagens, vídeo, cálculos trabalhistas, consultas e mais. Sem cadastro, no
            celular ou no computador.
          </p>
        </div>
        <nav aria-label="Categorias">
          <h2 className="text-sm font-semibold text-fg">Ferramentas</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {CATEGORIES.map((c) => (
              <li key={c.key}>
                <Link to={`/#${c.key}`} className={footerLink}>
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Institucional">
          <h2 className="text-sm font-semibold text-fg">Institucional</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/sobre" className={footerLink}>
                Sobre
              </Link>
            </li>
            <li>
              <Link to="/contato" className={footerLink}>
                Contato
              </Link>
            </li>
            <li>
              <Link to="/privacidade" className={footerLink}>
                Privacidade
              </Link>
            </li>
            <li>
              <Link to="/termos" className={footerLink}>
                Termos de uso
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-subtle">© {new Date().getFullYear()} DailyToolsHub · ferramentas gratuitas</p>
      </div>
    </footer>
  );
}
