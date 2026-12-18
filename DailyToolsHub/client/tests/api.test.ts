import { test } from "node:test";
import assert from "node:assert/strict";
import { getErrorMessage, retryWhenServerWakes, serverUnavailable, waitForServer } from "../app/lib/api.ts";

const http = (status: number, data: unknown = "") => ({ response: { status, data } });
const json = (body: object) => new Blob([JSON.stringify(body)], { type: "application/json" });

test("servidor indisponível: sem resposta ou 502/503/504 que não veio do nosso servidor", async () => {
  assert.equal(await serverUnavailable(new Error("Network Error")), true);
  assert.equal(await serverUnavailable(http(502, "<html>Bad Gateway</html>")), true);
  assert.equal(await serverUnavailable(http(503)), true);
  assert.equal(await serverUnavailable(http(504, new Blob(["timeout"]))), true);
  // 502/503 com {"error"} é do nosso servidor (ex.: API externa fora do ar): ele está no ar
  assert.equal(await serverUnavailable(http(502, { error: "Não foi possível obter a cotação desse par de moedas agora." })), false);
  assert.equal(await serverUnavailable(http(503, json({ error: "Serviço não configurado" }))), false);
  for (const status of [400, 404, 413, 500]) assert.equal(await serverUnavailable(http(status)), false);
});

test("mensagem de erro: a do servidor primeiro, depois a explicação", async () => {
  assert.equal(await getErrorMessage(http(400, json({ error: "Envie um PDF." })), "padrão"), "Envie um PDF.");
  assert.equal(await getErrorMessage(http(413, { error: "Arquivo muito grande. O limite é 200 MB." }), "padrão"), "Arquivo muito grande. O limite é 200 MB.");
  assert.equal(await getErrorMessage(http(502, { error: "Resposta inválida do serviço externo." }), "padrão"), "Resposta inválida do serviço externo.");
  assert.match(await getErrorMessage(http(502, "<html>"), "padrão"), /servidor não respondeu/);
  assert.match(await getErrorMessage(new Error("Network Error"), "padrão"), /servidor não respondeu/);
  assert.equal(await getErrorMessage(http(500, new Blob(["não é json"])), "padrão"), "padrão");
});

test("repete uma vez quando o servidor acorda", async () => {
  let calls = 0;
  let waited = 0;
  const result = await retryWhenServerWakes(
    "http://x",
    async () => {
      calls++;
      if (calls === 1) throw http(502, "<html>");
      return "ok";
    },
    () => waited++,
    async () => true,
  );
  assert.deepEqual([result, calls, waited], ["ok", 2, 1]);
});

test("não repete erro normal nem quando o servidor não volta", async () => {
  let calls = 0;
  const invalid = http(400, json({ error: "Envie um PDF." }));
  await assert.rejects(
    retryWhenServerWakes("http://x", async () => { calls++; throw invalid; }, undefined, async () => true),
    (e) => e === invalid,
  );
  assert.equal(calls, 1);

  calls = 0;
  const down = http(503);
  await assert.rejects(
    retryWhenServerWakes("http://x", async () => { calls++; throw down; }, undefined, async () => false),
    (e) => e === down,
  );
  assert.equal(calls, 1);
});

test("espera o servidor responder", async () => {
  const realFetch = globalThis.fetch;
  try {
    let n = 0;
    globalThis.fetch = (async () => {
      n++;
      if (n < 3) throw new TypeError("Failed to fetch");
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
    assert.equal(await waitForServer("http://x", 1000, 1), true);
    assert.equal(n, 3);

    globalThis.fetch = (async () => new Response("", { status: 502 })) as typeof fetch;
    assert.equal(await waitForServer("http://x", 20, 5), false);
  } finally {
    globalThis.fetch = realFetch;
  }
});
