import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cnpjIsValid,
  cpfIsValid,
  formatCnae,
  formatDate,
  formatPhone,
  formatRate,
  holidayDay,
  joinParts,
  maskCep,
  maskCnpj,
  maskCpf,
  parseNumber,
  stateName,
  yearsSince,
} from "../app/lib/format.ts";

test("máscaras enquanto digita", () => {
  assert.equal(maskCnpj("00000000000191"), "00.000.000/0001-91");
  assert.equal(maskCnpj("00000000"), "00.000.000");
  assert.equal(maskCnpj("000000"), "00.000.0");
  assert.equal(maskCnpj("00.000.000/0001-91 extra 99"), "00.000.000/0001-91");
  assert.equal(maskCnpj("12abc34501de35"), "12.345.013/5", "sem alnum, letras são descartadas");
  assert.equal(maskCnpj("12abc34501de35", true), "12.ABC.345/01DE-35");
  assert.equal(maskCpf("52998224725"), "529.982.247-25");
  assert.equal(maskCpf("5299822"), "529.982.2");
  assert.equal(maskCep("01310100"), "01310-100");
  assert.equal(maskCep("0131"), "0131");
});

test("CPF e CNPJ: dígitos verificadores (mesma regra do backend)", () => {
  assert.equal(cpfIsValid("529.982.247-25"), true);
  assert.equal(cpfIsValid("529.982.247-24"), false);
  assert.equal(cpfIsValid("111.111.111-11"), false);
  assert.equal(cpfIsValid("1234"), false);
  assert.equal(cnpjIsValid("00.000.000/0001-91"), true);
  assert.equal(cnpjIsValid("11.222.333/0001-81"), true);
  assert.equal(cnpjIsValid("11.222.333/0001-82"), false);
  assert.equal(cnpjIsValid("00000000000000"), false);
  assert.equal(cnpjIsValid("12.ABC.345/01DE-35"), true, "CNPJ alfanumérico (exemplo da Receita)");
  assert.equal(cnpjIsValid("12.abc.345/01de-35"), true, "minúsculas também");
  assert.equal(cnpjIsValid("12.ABC.345/01DE-36"), false);
  assert.equal(cnpjIsValid("12.ABC.345/01DE-3A"), false, "dígitos verificadores são sempre números");
});

test("datas, telefone, CNAE e endereço", () => {
  assert.equal(formatDate("1966-08-01"), "01/08/1966");
  assert.equal(formatDate(""), "");
  assert.equal(yearsSince("1966-08-01", new Date(2026, 11, 18)), 60);
  assert.equal(yearsSince("1966-12-19", new Date(2026, 11, 18)), 59, "ainda não fez aniversário");
  assert.equal(formatPhone("61 34939002"), "(61) 3493-9002");
  assert.equal(formatPhone("11987654321"), "(11) 98765-4321");
  assert.equal(formatPhone("0800 123"), "0800 123");
  assert.equal(formatCnae("6422100"), "64.22-1-00");
  assert.equal(joinParts(["QUADRA  SAUN", null, "", "SN"]), "QUADRA SAUN, SN");
});

test("números digitados do jeito brasileiro", () => {
  assert.equal(parseNumber("1.234,56"), 1234.56);
  assert.equal(parseNumber("1234,5"), 1234.5);
  assert.equal(parseNumber("1234.56"), 1234.56);
  assert.equal(parseNumber("1.000.000"), 1000000);
  assert.equal(parseNumber("1.000"), 1000);
  assert.equal(parseNumber("R$ 50"), 50);
  assert.ok(Number.isNaN(parseNumber("")));
  assert.ok(Number.isNaN(parseNumber("abc")));
});

test("feriados: dia da semana, feriadão e contagem", () => {
  const hoje = new Date(2026, 11, 18); // sexta-feira
  const natal = holidayDay("2026-12-25", hoje);
  assert.equal(natal.weekday, "sexta-feira");
  assert.equal(natal.longWeekend, "feriadao");
  assert.equal(natal.daysFromToday, 7);
  assert.equal(natal.month, "dez");
  assert.equal(holidayDay("2026-04-21", hoje).longWeekend, "ponte", "terça: dá para enforcar a segunda");
  assert.equal(holidayDay("2026-09-07", hoje).longWeekend, "feriadao", "segunda-feira");
  assert.equal(holidayDay("2026-11-15", hoje).longWeekend, null, "domingo");
  assert.ok(holidayDay("2026-01-01", hoje).daysFromToday < 0);
});

test("estado por extenso e cotação", () => {
  assert.equal(stateName("sp"), "São Paulo");
  assert.equal(stateName("DF"), "Distrito Federal");
  assert.equal(stateName("XX"), "XX");
  assert.equal(formatRate(5.6652), "5,6652");
  assert.equal(formatRate(5.5), "5,50");
  assert.equal(formatRate(0.176516), "0,1765");
  assert.equal(formatRate(0.0357142), "0,03571");
});
