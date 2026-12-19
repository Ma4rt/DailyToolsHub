import { test } from "node:test";
import assert from "node:assert/strict";
import { formatarReais, inteiroPorExtenso, lerValorReais, reaisPorExtenso } from "../app/lib/extenso.ts";
import { calendarioFeriados, feriadosNacionais, isoData } from "../app/lib/dias-uteis.ts";

const ext = (t: string) => reaisPorExtenso(lerValorReais(t));

test("Extenso: mesmos resultados da API antiga nos casos comuns", () => {
  const casos: [string, string][] = [
    ["0", "zero real"],
    ["1", "um real"],
    ["2", "dois reais"],
    ["1,5", "um real e cinquenta centavos"],
    ["21", "vinte e um reais"],
    ["100", "cem reais"],
    ["101", "cento e um reais"],
    ["200", "duzentos reais"],
    ["1.000", "mil reais"],
    ["1100", "mil e cem reais"],
    ["1110", "mil cento e dez reais"],
    ["2001", "dois mil e um reais"],
    ["10000", "dez mil reais"],
    ["1.234,56", "mil duzentos e trinta e quatro reais e cinquenta e seis centavos"],
    ["1.000.000", "um milhão de reais"],
    ["1000001", "um milhão e um reais"],
    ["1000100", "um milhão e cem reais"],
    ["2000000,01", "dois milhões de reais e um centavo"],
    ["1000000000", "um bilhão de reais"],
    ["1000000000000", "um trilhão de reais"],
    ["123456789012,34", "cento e vinte e três bilhões quatrocentos e cinquenta e seis milhões setecentos e oitenta e nove mil e doze reais e trinta e quatro centavos"],
  ];
  for (const [entrada, esperado] of casos) assert.equal(ext(entrada), esperado, entrada);
});

test("Extenso: corrige o que a API antiga errava", () => {
  assert.equal(ext("1.001.000"), "um milhão e mil reais"); // API: "um milhão e um mil reais"
  assert.equal(ext("0,50"), "cinquenta centavos"); // API: "cinquenta centavos de real"
  assert.equal(ext("0,01"), "um centavo");
  // API: "...novecentos e noventa e nove reais e quatro centavos" (erro de arredondamento)
  assert.equal(
    ext("999.999.999.999.999,99"),
    "novecentos e noventa e nove trilhões novecentos e noventa e nove bilhões novecentos e noventa e nove milhões novecentos e noventa e nove mil novecentos e noventa e nove reais e noventa e nove centavos",
  );
});

test("Extenso: casos de borda", () => {
  assert.equal(inteiroPorExtenso(14), "quatorze");
  assert.equal(inteiroPorExtenso(110), "cento e dez");
  assert.equal(inteiroPorExtenso(1_001_000_000_000), "um trilhão e um bilhão");
  assert.equal(inteiroPorExtenso(2_500_000), "dois milhões e quinhentos mil");
  assert.equal(ext("R$ 1.000.000,10"), "um milhão de reais e dez centavos");
  assert.equal(ext("1234.5"), "mil duzentos e trinta e quatro reais e cinquenta centavos");
});

test("Extenso: leitura do valor e erros", () => {
  assert.deepEqual(lerValorReais("1.234,5"), { reais: 1234, centavos: 50 });
  assert.equal(formatarReais(lerValorReais("1234567,8")), "R$ 1.234.567,80");
  assert.throws(() => lerValorReais(""), /Digite um valor/);
  assert.throws(() => lerValorReais("abc"), /Digite um valor/);
  assert.throws(() => lerValorReais("-5"), /Digite um valor/);
  assert.throws(() => lerValorReais("1,234"), /duas casas/);
  assert.throws(() => lerValorReais("1000000000000000"), /999 trilhões/);
});

// Datas e tipos que a API antiga (Invertexto) devolvia
const API: Record<number, string> = {
  2026: "01-01 F,02-16 P,02-17 P,02-18 P,04-03 F,04-21 F,05-01 F,06-04 P,09-07 F,10-12 F,10-28 P,11-02 F,11-15 F,11-20 F,12-24 P,12-25 F,12-31 P",
  2025: "01-01 F,03-03 P,03-04 P,03-05 P,04-18 F,04-21 F,05-01 F,06-19 P,09-07 F,10-12 F,10-28 P,11-02 F,11-15 F,11-20 F,12-24 P,12-25 F,12-31 P",
  2023: "01-01 F,02-20 P,02-21 P,02-22 P,04-07 F,04-21 F,05-01 F,06-08 P,09-07 F,10-12 F,10-28 P,11-02 F,11-15 F,12-24 P,12-25 F,12-31 P",
};

test("Feriados: calendário igual ao da API antiga (2023, 2025, 2026)", () => {
  for (const [ano, lista] of Object.entries(API)) {
    const nosso = calendarioFeriados(Number(ano)).map((f) => `${isoData(f.data).slice(5)} ${f.facultativo ? "P" : "F"}`);
    assert.equal(nosso.join(","), lista, ano);
  }
});

test("Feriados: horários dos pontos facultativos e leis por ano", () => {
  const c = calendarioFeriados(2026);
  assert.equal(c.find((f) => f.nome === "Quarta-feira de Cinzas")?.obs, "até as 14h");
  assert.equal(c.find((f) => f.nome === "Véspera de Natal")?.obs, "a partir das 14h");
  assert.equal(c.find((f) => f.nome === "Natal")?.obs, undefined);
  // Aparecida: feriado desde 1980. A contagem de dias úteis segue sem os facultativos novos.
  assert.ok(!feriadosNacionais(1979).some((f) => f.nome === "Nossa Senhora Aparecida"));
  assert.ok(feriadosNacionais(1980).some((f) => f.nome === "Nossa Senhora Aparecida"));
  assert.equal(feriadosNacionais(2026).length, 13);
});
