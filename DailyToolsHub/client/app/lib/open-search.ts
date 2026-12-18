/** Evento que abre a busca rápida (Ctrl+K). Fica fora do componente para o Fast Refresh do Vite funcionar. */
export const OPEN_SEARCH_EVENT = "dth:abrir-busca";

/** Abre a busca rápida de qualquer lugar (botão do cabeçalho, atalhos). */
export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}
