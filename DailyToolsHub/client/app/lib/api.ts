export const DJANGO_API_URL = import.meta.env.VITE_API_DJANGO_URL || "http://localhost:8000";
export const FLASK_API_URL = import.meta.env.VITE_API_FLASK_URL || "http://localhost:5000";

/**
 * Extrai a mensagem de erro de uma resposta do axios.
 * Quando a requisição usa responseType "blob", o JSON de erro chega como Blob e precisa ser lido.
 */
export async function getErrorMessage(err: any, fallback: string): Promise<string> {
  const data = err?.response?.data;
  if (!err?.response) {
    return "Não foi possível conectar ao servidor. Verifique se o backend está rodando.";
  }
  if (data instanceof Blob) {
    try {
      const json = JSON.parse(await data.text());
      return json.error || fallback;
    } catch {
      return fallback;
    }
  }
  return data?.error || fallback;
}

/** Lê o nome do arquivo do cabeçalho Content-Disposition (inclui o formato filename*=UTF-8''...). */
export function filenameFromDisposition(disposition: string | null | undefined, fallback: string): string {
  if (!disposition) return fallback;
  const utf8 = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1]);
    } catch {
      /* ignora e tenta o formato simples */
    }
  }
  const plain = disposition.match(/filename="?([^";]+)"?/i);
  return plain ? plain[1] : fallback;
}

/** Dispara o download de um Blob no navegador. */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
