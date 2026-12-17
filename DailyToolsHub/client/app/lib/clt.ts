/**
 * Cálculos trabalhistas (CLT): INSS, IRRF, salário líquido, 13º, férias e rescisão.
 *
 * ATUALIZAÇÃO ANUAL: todos os valores que mudam de um ano para o outro estão no
 * bloco "TABELAS" logo abaixo. Em janeiro, quando saírem o decreto do salário
 * mínimo e a portaria do INSS, basta atualizar esse bloco (e ANO_TABELAS).
 *
 * Fontes (2026):
 * - INSS: Portaria Interministerial MPS/MF nº 13, de 09/01/2026.
 * - IRRF: tabela mensal da Receita Federal a partir de jan/2026 e redução da
 *   Lei 15.270/2025 (art. 3º-A da Lei 9.250/1995), que também vale para o 13º.
 *
 * Arquivo sem dependências (nem de outros módulos do projeto) para poder ser
 * testado direto com Node.
 */

// ---------------------------------------------------------------- TABELAS
export const ANO_TABELAS = 2026;
export const SALARIO_MINIMO = 1621.0;

/** Faixas progressivas do INSS do empregado (alíquota aplicada só sobre a parte do salário em cada faixa). */
export const INSS_FAIXAS = [
  { ate: 1621.0, aliquota: 0.075 },
  { ate: 2902.84, aliquota: 0.09 },
  { ate: 4354.27, aliquota: 0.12 },
  { ate: 8475.55, aliquota: 0.14 },
];

/** Tabela progressiva mensal do IRRF. */
export const IRRF_FAIXAS = [
  { ate: 2428.8, aliquota: 0, deduzir: 0 },
  { ate: 2826.65, aliquota: 0.075, deduzir: 182.16 },
  { ate: 3751.05, aliquota: 0.15, deduzir: 394.16 },
  { ate: 4664.68, aliquota: 0.225, deduzir: 675.49 },
  { ate: Infinity, aliquota: 0.275, deduzir: 908.73 },
];
export const IRRF_DEDUCAO_DEPENDENTE = 189.59;
export const IRRF_DESCONTO_SIMPLIFICADO = 607.2;

/** Redução do IR (Lei 15.270/2025): zera o imposto até R$ 5.000 e diminui gradualmente até R$ 7.350. */
export const IRRF_REDUCAO = { isentoAte: 5000, reducaoMaxima: 312.89, ate: 7350, constante: 978.62, fator: 0.133145 };

export const FGTS_ALIQUOTA = 0.08;
// ------------------------------------------------------------ FIM TABELAS

export const INSS_TETO = INSS_FAIXAS[INSS_FAIXAS.length - 1].ate;

export function round2(value: number) {
  // + 1e-6: compensa o erro binário (128,685 é guardado como 128,68499999...) sem afetar outros valores
  return Math.round(value * 100 + 1e-6) / 100;
}

// ---------------------------------------------------------------- INSS
export type InssFaixa = { de: number; ate: number; aliquota: number; base: number; valor: number };
export type InssResultado = { total: number; faixas: InssFaixa[]; aliquotaEfetiva: number; noTeto: boolean };

export function calcularInss(salarioContribuicao: number): InssResultado {
  const base = Math.max(0, salarioContribuicao);
  const faixas: InssFaixa[] = [];
  let anterior = 0;
  let total = 0;
  for (const faixa of INSS_FAIXAS) {
    if (base <= anterior) break;
    const parte = Math.min(base, faixa.ate) - anterior;
    const valor = parte * faixa.aliquota;
    faixas.push({ de: anterior, ate: faixa.ate, aliquota: faixa.aliquota, base: round2(parte), valor: round2(valor) });
    total += valor;
    anterior = faixa.ate;
  }
  total = round2(total);
  return { total, faixas, aliquotaEfetiva: base > 0 ? total / base : 0, noTeto: base > INSS_TETO };
}

// ---------------------------------------------------------------- IRRF
export type IrrfEntrada = {
  /** Rendimento tributável bruto do mês (usado também para calcular a redução da Lei 15.270) */
  bruto: number;
  inss: number;
  dependentes?: number;
  pensao?: number;
  /** O desconto simplificado mensal não vale para o 13º (tributação exclusiva) */
  permitirSimplificado?: boolean;
};
export type IrrfResultado = {
  deducoes: number;
  usouSimplificado: boolean;
  base: number;
  aliquota: number;
  impostoTabela: number;
  reducao: number;
  imposto: number;
};

export function reducaoLei15270(rendimentoBruto: number, impostoTabela: number) {
  const r = IRRF_REDUCAO;
  let reducao = 0;
  if (rendimentoBruto <= r.isentoAte) reducao = r.reducaoMaxima;
  else if (rendimentoBruto <= r.ate) reducao = Math.max(0, r.constante - r.fator * rendimentoBruto);
  return round2(Math.min(impostoTabela, reducao));
}

export function calcularIrrf({ bruto, inss, dependentes = 0, pensao = 0, permitirSimplificado = true }: IrrfEntrada): IrrfResultado {
  const legais = inss + dependentes * IRRF_DEDUCAO_DEPENDENTE + pensao;
  const usouSimplificado = permitirSimplificado && IRRF_DESCONTO_SIMPLIFICADO > legais;
  const deducoes = round2(usouSimplificado ? IRRF_DESCONTO_SIMPLIFICADO : legais);
  const base = round2(Math.max(0, bruto - deducoes));
  const faixa = IRRF_FAIXAS.find((f) => base <= f.ate)!;
  const impostoTabela = round2(Math.max(0, base * faixa.aliquota - faixa.deduzir));
  const reducao = reducaoLei15270(bruto, impostoTabela);
  return {
    deducoes,
    usouSimplificado,
    base,
    aliquota: faixa.aliquota,
    impostoTabela,
    reducao,
    imposto: round2(impostoTabela - reducao),
  };
}

// ---------------------------------------------------------------- Salário líquido
export type SalarioEntrada = {
  bruto: number;
  dependentes?: number;
  pensao?: number;
  valeTransporte?: boolean;
  outrosDescontos?: number;
};

export function calcularSalarioLiquido({ bruto, dependentes = 0, pensao = 0, valeTransporte = false, outrosDescontos = 0 }: SalarioEntrada) {
  const inss = calcularInss(bruto);
  const irrf = calcularIrrf({ bruto, inss: inss.total, dependentes, pensao });
  // O desconto do vale-transporte é de até 6% do salário básico (se o custo das passagens for menor, desconta-se o custo)
  const vt = valeTransporte ? round2(bruto * 0.06) : 0;
  const totalDescontos = round2(inss.total + irrf.imposto + pensao + vt + outrosDescontos);
  return {
    bruto,
    inss,
    irrf,
    pensao,
    valeTransporte: vt,
    outrosDescontos,
    totalDescontos,
    liquido: round2(bruto - totalDescontos),
    fgts: round2(bruto * FGTS_ALIQUOTA),
  };
}

// ---------------------------------------------------------------- 13º salário
export function calcularDecimoTerceiro({ salario, meses, dependentes = 0 }: { salario: number; meses: number; dependentes?: number }) {
  const bruto = round2((salario * meses) / 12);
  // 1ª parcela (até 30/11): metade, sem descontos. 2ª parcela (até 20/12): o restante, com INSS e IR do 13º inteiro.
  const primeiraParcela = round2(bruto / 2);
  const inss = calcularInss(bruto);
  const irrf = calcularIrrf({ bruto, inss: inss.total, dependentes, permitirSimplificado: false });
  const segundaParcela = round2(bruto - primeiraParcela - inss.total - irrf.imposto);
  return { bruto, primeiraParcela, inss, irrf, segundaParcela, liquido: round2(primeiraParcela + segundaParcela) };
}

// ---------------------------------------------------------------- Férias
export function calcularFerias({
  salario,
  diasGozo,
  diasVendidos = 0,
  dependentes = 0,
}: { salario: number; diasGozo: number; diasVendidos?: number; dependentes?: number }) {
  const valorDia = salario / 30;
  const ferias = round2(valorDia * diasGozo);
  const tercoFerias = round2(ferias / 3);
  // Abono pecuniário (venda de até 1/3 das férias) e o 1/3 sobre ele não têm INSS nem IR
  const abono = round2(valorDia * diasVendidos);
  const tercoAbono = round2(abono / 3);
  const tributavel = round2(ferias + tercoFerias);
  const inss = calcularInss(tributavel);
  const irrf = calcularIrrf({ bruto: tributavel, inss: inss.total, dependentes });
  const bruto = round2(tributavel + abono + tercoAbono);
  return {
    ferias,
    tercoFerias,
    abono,
    tercoAbono,
    bruto,
    inss,
    irrf,
    liquido: round2(bruto - inss.total - irrf.imposto),
  };
}

// ---------------------------------------------------------------- Datas (UTC, sem fuso horário)
const DIA_MS = 24 * 60 * 60 * 1000;

/** "2026-03-15" -> dia em milissegundos UTC */
export function parseData(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const d = new Date(t);
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? t : NaN;
}

export function formatarData(t: number) {
  const d = new Date(t);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
}

function somarDias(t: number, dias: number) {
  return t + dias * DIA_MS;
}

/** Soma meses mantendo o dia (31/01 + 1 mês = 28 ou 29/02). */
function somarMeses(t: number, meses: number) {
  const d = new Date(t);
  const ano = d.getUTCFullYear();
  const mes = d.getUTCMonth() + meses;
  const ultimoDia = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  return Date.UTC(ano, mes, Math.min(d.getUTCDate(), ultimoDia));
}

function anosCompletos(inicio: number, fim: number) {
  let anos = new Date(fim).getUTCFullYear() - new Date(inicio).getUTCFullYear();
  if (somarMeses(inicio, anos * 12) > fim) anos--;
  return Math.max(0, anos);
}

/**
 * Avos de um período (inicio..fim, inclusive): cada mês completo conta 1/12 e a
 * fração final de 15 dias ou mais também conta (art. 146 da CLT).
 */
function avosPeriodo(inicio: number, fim: number) {
  if (fim < inicio) return 0;
  let meses = 0;
  while (meses < 12 && somarMeses(inicio, meses + 1) <= fim + DIA_MS) meses++;
  if (meses < 12) {
    const resto = Math.round((fim - somarMeses(inicio, meses)) / DIA_MS) + 1;
    if (resto >= 15) meses++;
  }
  return meses;
}

/** Avos do 13º num ano civil: meses do ano com 15 dias ou mais de trabalho (Lei 4.090/62). */
function avosDecimoTerceiro(inicioContrato: number, fim: number, ano: number) {
  let avos = 0;
  for (let mes = 0; mes < 12; mes++) {
    const inicioMes = Date.UTC(ano, mes, 1);
    const fimMes = Date.UTC(ano, mes + 1, 0);
    const de = Math.max(inicioMes, inicioContrato);
    const ate = Math.min(fimMes, fim);
    if (ate >= de && Math.round((ate - de) / DIA_MS) + 1 >= 15) avos++;
  }
  return avos;
}

// ---------------------------------------------------------------- Rescisão
export type MotivoRescisao = "sem_justa_causa" | "pedido_demissao" | "justa_causa" | "acordo";
export type AvisoPrevio = "indenizado" | "trabalhado" | "nao_cumprido" | "dispensado";

export const MOTIVOS_RESCISAO: { value: MotivoRescisao; label: string }[] = [
  { value: "sem_justa_causa", label: "Demissão sem justa causa" },
  { value: "pedido_demissao", label: "Pedido de demissão" },
  { value: "acordo", label: "Acordo entre as partes (art. 484-A)" },
  { value: "justa_causa", label: "Demissão por justa causa" },
];

export type RescisaoEntrada = {
  salario: number;
  admissao: string;
  /** Último dia trabalhado */
  saida: string;
  motivo: MotivoRescisao;
  aviso: AvisoPrevio;
  /** Períodos de férias completos que ainda não foram tirados (0, 1 ou 2) */
  feriasVencidas?: number;
  /** Saldo do FGTS para fins rescisórios; se não informado, é estimado */
  saldoFgts?: number;
  dependentes?: number;
  /** Valor da 1ª parcela do 13º deste ano já recebida (é descontada da rescisão) */
  adiantamento13?: number;
};

export type Verba = { descricao: string; detalhe?: string; valor: number; tipo: "provento" | "desconto" };

export function calcularRescisao(e: RescisaoEntrada) {
  const admissao = parseData(e.admissao);
  const saida = parseData(e.saida);
  if (!(e.salario > 0)) throw new Error("Informe o salário.");
  if (Number.isNaN(admissao) || Number.isNaN(saida)) throw new Error("Informe as datas de admissão e de saída.");
  if (saida < admissao) throw new Error("A data de saída não pode ser antes da admissão.");

  const salario = e.salario;
  const valorDia = salario / 30;
  const anos = anosCompletos(admissao, saida);
  const justaCausa = e.motivo === "justa_causa";
  const verbas: Verba[] = [];

  // Aviso prévio: 30 dias + 3 por ano completo, até 90 (Lei 12.506/2011), quando a empresa demite
  const diasAvisoEmpresa = Math.min(90, 30 + 3 * anos);
  let diasIndenizados = 0;
  let fatorAviso = 1;
  if (e.motivo === "sem_justa_causa") {
    diasIndenizados = e.aviso === "trabalhado" ? diasAvisoEmpresa - 30 : diasAvisoEmpresa;
  } else if (e.motivo === "acordo") {
    diasIndenizados = e.aviso === "trabalhado" ? diasAvisoEmpresa - 30 : diasAvisoEmpresa;
    fatorAviso = 0.5; // no acordo, o aviso indenizado é pago pela metade
  }
  // O aviso indenizado conta como tempo de serviço: projeta a data de saída (OJ 82 da SDI-1 do TST)
  const saidaProjetada = somarDias(saida, diasIndenizados);

  // Saldo de salário: dias trabalhados no mês da saída (mês cheio = 30 dias)
  const dSaida = new Date(saida);
  const inicioMes = Date.UTC(dSaida.getUTCFullYear(), dSaida.getUTCMonth(), 1);
  const ultimoDiaMes = Date.UTC(dSaida.getUTCFullYear(), dSaida.getUTCMonth() + 1, 0);
  const inicioSaldo = Math.max(inicioMes, admissao);
  let diasSaldo = Math.round((saida - inicioSaldo) / DIA_MS) + 1;
  if (inicioSaldo === inicioMes && saida === ultimoDiaMes) diasSaldo = 30;
  diasSaldo = Math.min(30, diasSaldo);
  const saldoSalario = round2(valorDia * diasSaldo);
  verbas.push({ descricao: "Saldo de salário", detalhe: `${diasSaldo} dia(s)`, valor: saldoSalario, tipo: "provento" });

  let avisoIndenizado = 0;
  if (diasIndenizados > 0) {
    avisoIndenizado = round2(valorDia * diasIndenizados * fatorAviso);
    verbas.push({
      descricao: "Aviso prévio indenizado",
      detalhe: `${diasIndenizados} dias${fatorAviso < 1 ? ", pela metade (acordo)" : ""}`,
      valor: avisoIndenizado,
      tipo: "provento",
    });
  }

  // 13º proporcional (perde-se na justa causa)
  let decimoTerceiro = 0;
  if (!justaCausa) {
    const anoInicial = new Date(saida).getUTCFullYear();
    const anoFinal = new Date(saidaProjetada).getUTCFullYear();
    for (let ano = anoInicial; ano <= anoFinal; ano++) {
      const avos = avosDecimoTerceiro(admissao, saidaProjetada, ano);
      if (avos === 0) continue;
      const valor = round2((salario * avos) / 12);
      decimoTerceiro += valor;
      verbas.push({ descricao: `13º salário proporcional (${ano})`, detalhe: `${avos}/12`, valor, tipo: "provento" });
    }
    decimoTerceiro = round2(decimoTerceiro);
  }

  // Férias vencidas + 1/3 (devidas em qualquer motivo, inclusive justa causa)
  const vencidas = Math.max(0, Math.min(2, Math.floor(e.feriasVencidas ?? 0)));
  let feriasIndenizadas = 0;
  if (vencidas > 0) {
    const valor = round2(salario * vencidas);
    feriasIndenizadas += valor + round2(valor / 3);
    verbas.push({ descricao: "Férias vencidas", detalhe: `${vencidas} período(s)`, valor, tipo: "provento" });
    verbas.push({ descricao: "1/3 sobre férias vencidas", valor: round2(valor / 3), tipo: "provento" });
  }

  // Férias proporcionais + 1/3 do período aquisitivo em andamento (perde-se na justa causa)
  let avosFerias = 0;
  if (!justaCausa) {
    const inicioPeriodo = somarMeses(admissao, anosCompletos(admissao, saidaProjetada) * 12);
    avosFerias = avosPeriodo(inicioPeriodo, saidaProjetada);
    if (avosFerias > 0) {
      const valor = round2((salario * avosFerias) / 12);
      feriasIndenizadas += valor + round2(valor / 3);
      verbas.push({ descricao: "Férias proporcionais", detalhe: `${avosFerias}/12`, valor, tipo: "provento" });
      verbas.push({ descricao: "1/3 sobre férias proporcionais", valor: round2(valor / 3), tipo: "provento" });
    }
  }
  feriasIndenizadas = round2(feriasIndenizadas);

  // Descontos
  const inssSalario = calcularInss(saldoSalario);
  const inss13 = calcularInss(decimoTerceiro);
  if (inssSalario.total > 0) verbas.push({ descricao: "INSS sobre saldo de salário", valor: inssSalario.total, tipo: "desconto" });
  if (inss13.total > 0) verbas.push({ descricao: "INSS sobre 13º salário", valor: inss13.total, tipo: "desconto" });
  // Aviso prévio indenizado e férias indenizadas não têm IR (Súmula 386 do STJ); o 13º é tributado em separado
  const irSalario = calcularIrrf({ bruto: saldoSalario, inss: inssSalario.total, dependentes: e.dependentes });
  const ir13 = calcularIrrf({ bruto: decimoTerceiro, inss: inss13.total, dependentes: e.dependentes, permitirSimplificado: false });
  if (irSalario.imposto > 0) verbas.push({ descricao: "IR sobre saldo de salário", valor: irSalario.imposto, tipo: "desconto" });
  if (ir13.imposto > 0) verbas.push({ descricao: "IR sobre 13º salário", valor: ir13.imposto, tipo: "desconto" });
  if (e.adiantamento13 && e.adiantamento13 > 0) {
    verbas.push({ descricao: "1ª parcela do 13º já recebida", valor: round2(e.adiantamento13), tipo: "desconto" });
  }
  const somar = (tipo: Verba["tipo"]) => round2(verbas.filter((v) => v.tipo === tipo).reduce((s, v) => s + v.valor, 0));
  if (e.motivo === "pedido_demissao" && e.aviso === "nao_cumprido") {
    // Desconto de 30 dias, limitado ao que há para receber (a rescisão não fica negativa)
    const disponivel = Math.max(0, round2(somar("provento") - somar("desconto")));
    const valor = round2(Math.min(salario, disponivel));
    if (valor > 0) {
      verbas.push({
        descricao: "Aviso prévio não cumprido",
        detalhe: valor < salario ? "30 dias, limitado ao valor a receber" : "30 dias",
        valor,
        tipo: "desconto",
      });
    }
  }

  const proventos = somar("provento");
  const descontos = somar("desconto");

  // FGTS: multa de 40% (sem justa causa) ou 20% (acordo) sobre o saldo, incluindo o depósito das verbas da rescisão
  const depositoRescisao = round2((saldoSalario + avisoIndenizado + decimoTerceiro) * FGTS_ALIQUOTA);
  const mesesContrato = Math.max(0, Math.round((saida - admissao) / DIA_MS / 30.4375) - 1);
  const saldoEstimado = e.saldoFgts === undefined || Number.isNaN(e.saldoFgts);
  // Estimativa sem correção: 8% por mês mais 8% do 13º de cada ano (1/12 por mês)
  const saldoBase = saldoEstimado ? round2(salario * FGTS_ALIQUOTA * mesesContrato * (13 / 12)) : e.saldoFgts!;
  const saldoFgts = round2(saldoBase + depositoRescisao);
  const multaPercentual = e.motivo === "sem_justa_causa" ? 0.4 : e.motivo === "acordo" ? 0.2 : 0;
  const multaFgts = round2(saldoFgts * multaPercentual);
  const saquePercentual = e.motivo === "sem_justa_causa" ? 1 : e.motivo === "acordo" ? 0.8 : 0;

  return {
    anos,
    diasAviso: e.motivo === "pedido_demissao" ? 30 : e.motivo === "justa_causa" ? 0 : diasAvisoEmpresa,
    diasIndenizados,
    saidaProjetada: formatarData(saidaProjetada),
    avosFerias,
    verbas,
    proventos,
    descontos,
    liquido: round2(proventos - descontos),
    fgts: {
      saldoEstimado,
      depositoRescisao,
      saldo: saldoFgts,
      multaPercentual,
      multa: multaFgts,
      saquePercentual,
      /** Saque do saldo (sem a multa): 100% na demissão sem justa causa, 80% no acordo */
      saque: round2(saldoFgts * saquePercentual),
    },
    seguroDesemprego: e.motivo === "sem_justa_causa",
  };
}

export function formatarReais(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
