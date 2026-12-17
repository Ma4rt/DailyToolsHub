import { test } from "node:test";
import assert from "node:assert/strict";
import { gerarPix, crc16, normalizarChavePix, textoPix } from "../app/lib/pix.ts";
import { pascoa, feriadosNacionais, contarDiasUteis, somarDiasUteis, formatarData } from "../app/lib/dias-uteis.ts";

test("Pix: exemplo oficial do Manual do BR Code (BCB)", () => {
  const esperado = "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D";
  const { payload } = gerarPix({ tipo: "aleatoria", chave: "123e4567-e12b-12d1-a456-426655440000", nome: "Fulano de Tal", cidade: "BRASILIA" });
  assert.equal(payload, esperado);
  assert.equal(crc16(esperado.slice(0, -4)), "1D3D");
});

test("Pix: valor, identificador, descrição e acentos", () => {
  const { payload, nome, cidade } = gerarPix({ tipo: "cpf", chave: "529.982.247-25", nome: "José Ação da Silva Júnior Neto", cidade: "São Paulo", valor: 10.5, identificador: "Pedido #123", descricao: "Café" });
  assert.equal(nome, "Jose Acao da Silva Junior");
  assert.equal(cidade, "Sao Paulo");
  assert.ok(payload.includes("011152998224725"));
  assert.ok(payload.includes("540510.50"));
  assert.ok(payload.includes("62130509Pedido123"));
  assert.ok(payload.includes("0204Cafe"));
  assert.equal(crc16(payload.slice(0, -4)), payload.slice(-4));
});

test("Pix: chaves", () => {
  assert.equal(normalizarChavePix("telefone", "(11) 99999-8888"), "+5511999998888");
  assert.equal(normalizarChavePix("telefone", "+55 11 99999-8888"), "+5511999998888");
  assert.equal(normalizarChavePix("email", " Fulano@Exemplo.com "), "fulano@exemplo.com");
  assert.equal(normalizarChavePix("cnpj", "11.222.333/0001-81"), "11222333000181");
  assert.throws(() => normalizarChavePix("cpf", "111.111.111-11"), /CPF inválido/);
  assert.throws(() => normalizarChavePix("cnpj", "11.222.333/0001-80"), /CNPJ inválido/);
  assert.throws(() => normalizarChavePix("telefone", "9999"), /Celular inválido/);
  assert.throws(() => normalizarChavePix("aleatoria", "abc"), /aleatória inválida/);
  assert.throws(() => gerarPix({ tipo: "email", chave: "a@b.com", nome: "", cidade: "X" }), /nome/);
  assert.equal(textoPix("Ünïcödé ✓ ok", 25), "Unicode ok");
});

test("Páscoa e feriados", () => {
  assert.equal(formatarData(pascoa(2024)), "31/03/2024");
  assert.equal(formatarData(pascoa(2025)), "20/04/2025");
  assert.equal(formatarData(pascoa(2026)), "05/04/2026");
  assert.equal(formatarData(pascoa(2027)), "28/03/2027");
  const f26 = feriadosNacionais(2026).map((f) => `${formatarData(f.data)} ${f.nome}`);
  assert.ok(f26.includes("03/04/2026 Sexta-feira Santa"));
  assert.ok(f26.includes("16/02/2026 Carnaval (segunda-feira)"));
  assert.ok(f26.includes("04/06/2026 Corpus Christi"));
  assert.ok(f26.includes("20/11/2026 Dia Nacional de Zumbi e da Consciência Negra"));
  assert.equal(feriadosNacionais(2023).some((f) => f.nome.includes("Zumbi")), false);
});

test("contar dias úteis", () => {
  assert.equal(contarDiasUteis("2026-12-01", "2026-12-31").uteis, 22);
  assert.equal(contarDiasUteis("2026-01-01", "2026-12-31").uteis, 252);
  assert.equal(contarDiasUteis("2026-01-01", "2026-12-31", { facultativos: true }).uteis, 249);
  const ano = contarDiasUteis("2026-01-01", "2026-12-31");
  assert.equal(ano.corridos, 365);
  assert.equal(ano.fimsDeSemana, 104);
  assert.equal(ano.feriados.length, 9);
  // sábado útil: 52 sábados a mais
  assert.equal(contarDiasUteis("2026-01-01", "2026-12-31", { sabadoUtil: true }).uteis, 252 + 52);
  assert.equal(contarDiasUteis("2026-12-31", "2026-12-01").invertido, true);
  assert.equal(contarDiasUteis("2026-12-25", "2026-12-25").uteis, 0);
});

test("somar dias úteis", () => {
  assert.equal(formatarData(somarDiasUteis("2026-12-23", 3).data), "29/12/2026");
  assert.equal(formatarData(somarDiasUteis("2026-12-31", 1).data), "04/01/2027");
  assert.equal(formatarData(somarDiasUteis("2026-02-13", 1).data), "16/02/2026");
  assert.equal(formatarData(somarDiasUteis("2026-02-13", 1, { facultativos: true }).data), "18/02/2026");
  assert.throws(() => somarDiasUteis("2026-01-01", 0), /entre 1 e 5000/);
});
