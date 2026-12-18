import { useCallback, useSyncExternalStore } from "react";

/**
 * Ferramentas favoritas e usadas recentemente. Ficam só no navegador da pessoa (localStorage),
 * sem cadastro. As funções sem "use" no nome são puras e têm testes em tests/user-tools.test.ts.
 */

export const FAVORITES_KEY = "dth-favoritas";
export const RECENTS_KEY = "dth-recentes";
export const MAX_RECENTS = 6;
export const MAX_FAVORITES = 24;

/** Lê a lista salva; qualquer coisa estranha (JSON quebrado, itens que não são texto) é ignorada. */
export function parseSlugList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((v): v is string => typeof v === "string" && /^[a-z0-9-]{1,60}$/.test(v)))];
  } catch {
    return [];
  }
}

/** Coloca a ferramenta no começo da lista de recentes, sem repetir. */
export function pushRecent(list: string[], slug: string, max = MAX_RECENTS): string[] {
  return [slug, ...list.filter((s) => s !== slug)].slice(0, max);
}

/** Marca ou desmarca como favorita. A mais nova fica por último, como a pessoa marcou. */
export function toggleSlug(list: string[], slug: string, max = MAX_FAVORITES): string[] {
  return list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug].slice(-max);
}

/* ------------------------------------------------------------------ */
/* Navegador                                                           */
/* ------------------------------------------------------------------ */

const EMPTY: string[] = [];
const listeners = new Set<() => void>();
// useSyncExternalStore exige o mesmo array enquanto nada mudar
const cache = new Map<string, { raw: string | null; list: string[] }>();

function read(key: string): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    // Armazenamento bloqueado: listas vazias
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.list;
  const list = parseSlugList(raw);
  cache.set(key, { raw, list });
  return list;
}

function write(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Sem armazenamento (navegação privada em alguns navegadores): não guarda, sem erro
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Mudança feita em outra aba
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAVORITES_KEY || e.key === RECENTS_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Lista guardada. No HTML gerado no build (e na primeira pintura) é vazia, para não divergir. */
function useSlugList(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY,
  );
}

export function useFavorites() {
  const favorites = useSlugList(FAVORITES_KEY);
  const toggle = useCallback((slug: string) => write(FAVORITES_KEY, toggleSlug(read(FAVORITES_KEY), slug)), []);
  return { favorites, toggle };
}

export function useRecents() {
  return useSlugList(RECENTS_KEY);
}

export function recordVisit(slug: string) {
  write(RECENTS_KEY, pushRecent(read(RECENTS_KEY), slug));
}
