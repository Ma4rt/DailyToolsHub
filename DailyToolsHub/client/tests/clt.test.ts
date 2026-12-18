import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularInss, calcularIrrf, calcularSalarioLiquido, calcularDecimoTerceiro, calcularFerias, calcularRescisao } from "../app/lib/clt.ts";

const v = (r: ReturnType<typeof calcularRescisao>, desc: string) => r.verbas.find((x) => x.descricao.startsWith(desc))?.valor;

test("INSS", () => {
  assert.equal(calcularInss(1621).total, 121.58);
  assert.equal(calcularInss(1700).total, 128.69);
  assert.equal(calcularInss(3000).total, 248.6);
  assert.equal(calcularInss(10000).total, 988.09); // teto
  assert.equal(calcularInss(10000).noTeto, true);
  assert.equal(calcularInss(0).total, 0);
});

test("IRRF e redução da Lei 15.270", () => {
  const s5 = calcularSalarioLiquido({ bruto: 5000 });
  assert.equal(s5.inss.total, 501.51);
  assert.equal(s5.irrf.impostoTabela, 312.89);
  assert.equal(s5.irrf.imposto, 0);
  const s6 = calcularSalarioLiquido({ bruto: 6000 });
  assert.equal(s6.inss.total, 641.51);
  assert.equal(s6.irrf.base, 5358.49);
  assert.equal(s6.irrf.impostoTabela, 564.85);
  assert.equal(s6.irrf.reducao, 179.75);
  assert.equal(s6.irrf.imposto, 385.1);
  assert.equal(s6.liquido, 4973.39);
  const s8 = calcularSalarioLiquido({ bruto: 8000 });
  assert.equal(s8.irrf.imposto, 1037.85);
  assert.equal(s8.irrf.reducao, 0);
  assert.equal(calcularSalarioLiquido({ bruto: 8000, dependentes: 2 }).irrf.imposto, 933.58);
  assert.equal(calcularSalarioLiquido({ bruto: 7350 }).irrf.reducao, 0);
  // simplificado escolhido quando é melhor
  assert.equal(calcularIrrf({ bruto: 3000, inss: 248.6 }).usouSimplificado, true);
  const vt = calcularSalarioLiquido({ bruto: 2000, valeTransporte: true });
  assert.equal(vt.valeTransporte, 120);
  assert.equal(vt.fgts, 160);
});

test("13º", () => {
  const d = calcularDecimoTerceiro({ salario: 6000, meses: 12 });
  assert.equal(d.primeiraParcela, 3000);
  assert.equal(d.inss.total, 641.51);
  assert.equal(d.irrf.usouSimplificado, false);
  assert.equal(d.irrf.imposto, 385.1);
  assert.equal(d.segundaParcela, 1973.39);
  assert.equal(calcularDecimoTerceiro({ salario: 3000, meses: 6 }).bruto, 1500);
});

test("férias", () => {
  const f = calcularFerias({ salario: 3000, diasGozo: 30 });
  assert.equal(f.tercoFerias, 1000);
  assert.equal(f.inss.total, 368.6);
  assert.equal(f.irrf.imposto, 0);
  assert.equal(f.liquido, 3631.4);
  const v = calcularFerias({ salario: 3000, diasGozo: 20, diasVendidos: 10 });
  assert.equal(v.ferias, 2000);
  assert.equal(v.tercoFerias, 666.67);
  assert.equal(v.abono, 1000);
  assert.equal(v.tercoAbono, 333.33);
  assert.equal(v.bruto, 4000);
  assert.equal(v.inss.total, 215.69);
  assert.equal(v.liquido, 3784.31);
});

test("rescisão: sem justa causa, aviso indenizado, virando o ano", () => {
  const r = calcularRescisao({ salario: 3000, admissao: "2023-03-10", saida: "2026-12-17", motivo: "sem_justa_causa", aviso: "indenizado" });
  assert.equal(r.anos, 3);
  assert.equal(r.diasAviso, 39);
  assert.equal(r.saidaProjetada, "25/01/2027");
  assert.equal(v(r, "Saldo de salário"), 1700);
  assert.equal(v(r, "Aviso prévio indenizado"), 3900);
  assert.equal(v(r, "13º salário proporcional (2026)"), 3000);
  assert.equal(v(r, "13º salário proporcional (2027)"), 250);
  assert.equal(r.avosFerias, 11);
  assert.equal(v(r, "Férias proporcionais"), 2750);
  assert.equal(v(r, "1/3 sobre férias proporcionais"), 916.67);
  assert.equal(r.proventos, 12516.67);
  assert.equal(v(r, "INSS sobre saldo"), 128.69);
  assert.equal(v(r, "INSS sobre 13º"), 278.6);
  assert.equal(v(r, "IR sobre"), undefined);
  assert.equal(r.liquido, 12109.38);
  assert.equal(r.fgts.depositoRescisao, 708);
  assert.equal(r.fgts.multaPercentual, 0.4);
  assert.equal(r.seguroDesemprego, true);
  const comSaldo = calcularRescisao({ salario: 3000, admissao: "2023-03-10", saida: "2026-12-17", motivo: "sem_justa_causa", aviso: "indenizado", saldoFgts: 10000 });
  assert.equal(comSaldo.fgts.saldo, 10708);
  assert.equal(comSaldo.fgts.multa, 4283.2);
  assert.equal(comSaldo.fgts.saque, 10708);
});

test("rescisão: pedido de demissão sem cumprir aviso não fica negativa", () => {
  const r = calcularRescisao({ salario: 2000, admissao: "2026-05-20", saida: "2026-08-10", motivo: "pedido_demissao", aviso: "nao_cumprido" });
  assert.equal(v(r, "Saldo de salário"), 666.67);
  assert.equal(v(r, "13º salário proporcional (2026)"), 333.33);
  assert.equal(r.avosFerias, 3);
  assert.equal(v(r, "Férias proporcionais"), 500);
  assert.equal(v(r, "Aviso prévio indenizado"), undefined);
  assert.equal(r.liquido, 0);
  assert.ok(v(r, "Aviso prévio não cumprido")! < 2000);
  assert.equal(r.fgts.multa, 0);
  assert.equal(r.fgts.saque, 0);
  assert.equal(r.seguroDesemprego, false);
});

test("rescisão: justa causa só recebe saldo e férias vencidas", () => {
  const r = calcularRescisao({ salario: 2500, admissao: "2024-01-15", saida: "2026-06-30", motivo: "justa_causa", aviso: "indenizado", feriasVencidas: 1 });
  assert.equal(v(r, "Saldo de salário"), 2500);
  assert.equal(v(r, "Férias vencidas"), 2500);
  assert.equal(v(r, "1/3 sobre férias vencidas"), 833.33);
  assert.equal(v(r, "13º"), undefined);
  assert.equal(v(r, "Férias proporcionais"), undefined);
  assert.equal(v(r, "INSS sobre saldo"), 200.69);
  assert.equal(r.liquido, 5632.64);
});

test("rescisão: acordo paga metade do aviso e multa de 20%", () => {
  const r = calcularRescisao({ salario: 4000, admissao: "2020-02-01", saida: "2026-02-28", motivo: "acordo", aviso: "indenizado", saldoFgts: 20000 });
  assert.equal(r.diasAviso, 48);
  assert.equal(v(r, "Aviso prévio indenizado"), 3200);
  assert.equal(r.saidaProjetada, "17/04/2026");
  assert.equal(v(r, "Saldo de salário"), 4000);
  assert.equal(v(r, "13º salário proporcional (2026)"), 1333.33);
  assert.equal(r.avosFerias, 3);
  assert.equal(r.fgts.multaPercentual, 0.2);
  assert.equal(r.fgts.depositoRescisao, 682.67); // 8% de (4000 + 3200 + 1333,33)
  assert.equal(r.fgts.saldo, 20682.67);
  assert.equal(r.fgts.multa, 4136.53);
  assert.equal(r.fgts.saque, 16546.14); // 80% do saldo
});

test("rescisão: aviso trabalhado indeniza só os dias extras", () => {
  const r = calcularRescisao({ salario: 3000, admissao: "2016-01-01", saida: "2026-03-31", motivo: "sem_justa_causa", aviso: "trabalhado" });
  assert.equal(r.anos, 10);
  assert.equal(r.diasAviso, 60);
  assert.equal(v(r, "Aviso prévio indenizado"), 3000); // 30 dias extras
  assert.equal(v(r, "Saldo de salário"), 3000);
  assert.equal(calcularRescisao({ salario: 3000, admissao: "2000-01-01", saida: "2026-03-31", motivo: "sem_justa_causa", aviso: "indenizado" }).diasAviso, 90);
});

test("rescisão: validações", () => {
  assert.throws(() => calcularRescisao({ salario: 3000, admissao: "2026-05-01", saida: "2026-04-01", motivo: "sem_justa_causa", aviso: "indenizado" }), /antes da admissão/);
  assert.throws(() => calcularRescisao({ salario: 0, admissao: "2026-01-01", saida: "2026-04-01", motivo: "sem_justa_causa", aviso: "indenizado" }), /salário/);
  assert.throws(() => calcularRescisao({ salario: 1000, admissao: "2026-02-30", saida: "2026-04-01", motivo: "sem_justa_causa", aviso: "indenizado" }), /datas/);
});
