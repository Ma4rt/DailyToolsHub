// "?? {}" deixa este módulo ser importado nos testes (node), onde import.meta.env não existe.
const env = import.meta.env ?? {};
export const DJANGO_API_URL = env.VITE_API_DJANGO_URL || "http://localhost:8000";
export const FLASK_API_URL = env.VITE_API_FLASK_URL || "http://localhost:5000";

/** Endereço leve que responde 200 em cada servidor (o mesmo healthCheckPath do render.yaml). */
const HEALTH_PATH: Record<string, string> = { [FLASK_API_URL]: "/health", [DJANGO_API_URL]: "/api/utilities/" };
const healthUrl = (base: string) => base + (HEALTH_PATH[base] ?? "/");

const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;

/**
 * Mensagem que o nosso servidor mandou ({"error": "..."}), ou null se a resposta não veio dele.
 * Com responseType "blob" o JSON de erro chega como Blob e precisa ser lido.
 */
async function serverMessage(err: any): Promise<string | null> {
  let data = err?.response?.data;
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    try {
      data = JSON.parse(await data.text());
    } catch {
      return null;
    }
  }
  return typeof data?.error === "string" && data.error ? data.error : null;
}

/**
 * O servidor não respondeu, ou o Render devolveu 502/503/504 no lugar dele (dormindo, reiniciando ou fora do ar).
 * Um 502/503 com {"error"} veio do nosso servidor (ex.: API externa fora do ar) e não conta.
 */
export async function serverUnavailable(err: any): Promise<boolean> {
  if (!err?.response) return true;
  if (![502, 503, 504].includes(err.response.status)) return false;
  return (await serverMessage(err)) === null;
}

const woken = new Set<string>();

/**
 * No plano grátis do Render os servidores dormem depois de 15 min sem uso e levam até 1 min para acordar.
 * Chamar ao abrir uma ferramenta que usa o servidor: ele acorda enquanto a pessoa escolhe o arquivo.
 */
export function wakeServer(base: string) {
  if (typeof fetch === "undefined" || woken.has(base)) return;
  woken.add(base);
  fetch(healthUrl(base), { cache: "no-store" }).catch(() => woken.delete(base));
}

/** Espera o servidor voltar a responder (por padrão, até 90 s). */
export async function waitForServer(base: string, timeoutMs = 90_000, intervalMs = 3_000): Promise<boolean> {
  const end = Date.now() + timeoutMs;
  for (;;) {
    try {
      if ((await fetch(healthUrl(base), { cache: "no-store" })).ok) return true;
    } catch {
      /* ainda acordando */
    }
    if (Date.now() + intervalMs > end) return false;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

/**
 * Faz a requisição. Se o servidor estiver indisponível (dormindo ou reiniciando), chama onWaiting, espera ele
 * voltar e tenta mais uma vez. Erros normais (arquivo inválido, muito grande...) voltam na hora, sem repetir.
 */
export async function retryWhenServerWakes<T>(
  base: string,
  request: () => Promise<T>,
  onWaiting?: () => void,
  wait: (base: string) => Promise<boolean> = waitForServer,
): Promise<T> {
  try {
    return await request();
  } catch (err) {
    if (offline() || !(await serverUnavailable(err))) throw err;
    onWaiting?.();
    if (!(await wait(base))) throw err;
    return await request();
  }
}

/** Mensagem de erro para mostrar à pessoa: a do servidor, se ele mandou uma, ou uma explicação do que houve. */
export async function getErrorMessage(err: any, fallback: string): Promise<string> {
  const message = await serverMessage(err);
  if (message) return message;
  if (await serverUnavailable(err)) {
    return offline()
      ? "Sem conexão com a internet. Confira a conexão e tente de novo."
      : "O servidor não respondeu agora (ele pode estar reiniciando). Tente de novo em 1 minuto.";
  }
  return fallback;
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
