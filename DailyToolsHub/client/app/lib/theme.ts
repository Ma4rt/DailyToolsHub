import { useSyncExternalStore } from "react";

/**
 * Tema claro ou escuro. "system" (padrão) segue o aparelho; claro e escuro ficam salvos no navegador.
 * A classe "dark" no <html> é aplicada pelo THEME_SCRIPT, que roda no <head> antes de a página
 * aparecer: assim quem usa o tema escuro não vê um clarão branco ao abrir o site.
 */

export type ThemePref = "light" | "dark" | "system";

export const THEME_KEY = "dth-tema";

/** Cor da barra do navegador no celular, em cada tema. */
export const THEME_COLORS = { light: "#fafbfc", dark: "#0f1115" } as const;

/** Mesma regra de applyTheme, em JavaScript puro, para rodar antes do React. */
export const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(THEME_KEY)});var d=p==="dark"||(p!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light"}catch(_){}})()`;

export function parseThemePref(value: string | null | undefined): ThemePref {
  return value === "light" || value === "dark" ? value : "system";
}

export function resolveTheme(pref: ThemePref, systemDark: boolean): "light" | "dark" {
  return pref === "system" ? (systemDark ? "dark" : "light") : pref;
}

const listeners = new Set<() => void>();
const systemQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

function readPref(): ThemePref {
  try {
    return parseThemePref(localStorage.getItem(THEME_KEY));
  } catch {
    return "system";
  }
}

function applyTheme(pref: ThemePref) {
  const theme = resolveTheme(pref, systemQuery().matches);
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

export function setThemePref(pref: ThemePref) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {
    // Navegação privada sem armazenamento: vale só para esta página
  }
  applyTheme(pref);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = systemQuery();
  // Segue o aparelho ao vivo (ex.: o celular troca para o escuro ao anoitecer)
  const onSystem = () => {
    if (readPref() === "system") applyTheme("system");
    listener();
  };
  // Outra aba trocou o tema
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_KEY) {
      applyTheme(readPref());
      listener();
    }
  };
  media.addEventListener("change", onSystem);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onSystem);
    window.removeEventListener("storage", onStorage);
  };
}

/** Preferência atual e tema em uso. No HTML gerado no build vale "system". */
export function useTheme() {
  const pref = useSyncExternalStore(subscribe, readPref, () => "system" as ThemePref);
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
  return { pref, theme: dark ? ("dark" as const) : ("light" as const) };
}
