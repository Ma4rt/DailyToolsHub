/**
 * Gera o código "Pix copia e cola" (BR Code estático) seguindo o Manual do BR Code
 * do Banco Central: campos no formato EMV (ID + tamanho + valor) e CRC16 no final.
 * Tudo acontece no navegador. Arquivo sem dependências, para poder ser testado com Node.
 */

export type TipoChavePix = "cpf" | "cnpj" | "telefone" | "email" | "aleatoria";

export const TIPOS_CHAVE_PIX: { value: TipoChavePix; label: string; placeholder: string }[] = [
  { value: "cpf", label: "CPF", placeholder: "000.000.000-00" },
  { value: "cnpj", label: "CNPJ", placeholder: "00.000.000/0000-00" },
  { value: "telefone", label: "Celular", placeholder: "(11) 99999-9999" },
  { value: "email", label: "E-mail", placeholder: "voce@exemplo.com" },
  { value: "aleatoria", label: "Chave aleatória", placeholder: "123e4567-e89b-12d3-a456-426614174000" },
];

export const PIX_NOME_MAX = 25;
export const PIX_CIDADE_MAX = 15;
export const PIX_IDENTIFICADOR_MAX = 25;

function digitos(valor: string) {
  return valor.replace(/\D/g, "");
}

export function cpfValido(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  for (const tamanho of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (tamanho + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(cpf[tamanho])) return false;
  }
  return true;
}

export function cnpjValido(cnpj: string) {
  if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
  for (const tamanho of [12, 13]) {
    const pesos = tamanho === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((s, peso, i) => s + Number(cnpj[i]) * peso, 0);
    const resto = soma % 11;
    if ((resto < 2 ? 0 : 11 - resto) !== Number(cnpj[tamanho])) return false;
  }
  return true;
}

/** Converte a chave para o formato exigido pelo Pix ou lança um erro com a explicação. */
export function normalizarChavePix(tipo: TipoChavePix, valor: string): string {
  const texto = valor.trim();
  if (!texto) throw new Error("Informe a chave Pix.");
  switch (tipo) {
    case "cpf": {
      const cpf = digitos(texto);
      if (!cpfValido(cpf)) throw new Error("CPF inválido. Confira os números.");
      return cpf;
    }
    case "cnpj": {
      const cnpj = digitos(texto);
      if (!cnpjValido(cnpj)) throw new Error("CNPJ inválido. Confira os números.");
      return cnpj;
    }
    case "telefone": {
      let tel = digitos(texto);
      if (tel.length === 10 || tel.length === 11) tel = "55" + tel;
      if (!/^55\d{10,11}$/.test(tel)) throw new Error("Celular inválido. Use DDD + número, por exemplo (11) 99999-9999.");
      return "+" + tel;
    }
    case "email": {
      const email = texto.toLowerCase();
      if (email.length > 77 || !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) throw new Error("E-mail inválido.");
      return email;
    }
    case "aleatoria": {
      const chave = texto.toLowerCase();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(chave)) {
        throw new Error("Chave aleatória inválida. Ela tem 32 letras e números separados por hífens (copie do app do banco).");
      }
      return chave;
    }
  }
}

/** Remove acentos e caracteres fora do padrão aceito pelos bancos. */
export function textoPix(valor: string, max: number) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 .,\-/]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

function campo(id: string, valor: string) {
  if (valor.length > 99) throw new Error("Informação longa demais para o código Pix.");
  return id + String(valor.length).padStart(2, "0") + valor;
}

/** CRC-16/CCITT-FALSE (polinômio 0x1021, valor inicial 0xFFFF), como pede o BR Code. */
export function crc16(texto: string) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export type PixEntrada = {
  tipo: TipoChavePix;
  chave: string;
  nome: string;
  cidade: string;
  /** Em reais; vazio ou 0 deixa a pessoa digitar o valor no app do banco */
  valor?: number;
  identificador?: string;
  descricao?: string;
};

/** Tamanho máximo da descrição para a chave informada (o bloco da conta tem no máximo 99 caracteres). */
export function descricaoMax(chaveNormalizada: string) {
  return Math.max(0, Math.min(40, 99 - 18 - 4 - chaveNormalizada.length - 4));
}

export function gerarPix(e: PixEntrada) {
  const chave = normalizarChavePix(e.tipo, e.chave);
  const nome = textoPix(e.nome, PIX_NOME_MAX);
  const cidade = textoPix(e.cidade, PIX_CIDADE_MAX);
  if (!nome) throw new Error("Informe o nome de quem vai receber.");
  if (!cidade) throw new Error("Informe a cidade de quem vai receber.");
  if (e.valor !== undefined && (Number.isNaN(e.valor) || e.valor < 0 || e.valor > 9_999_999_999.99)) {
    throw new Error("Valor inválido.");
  }
  const identificador = (e.identificador ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, PIX_IDENTIFICADOR_MAX) || "***";
  const descricao = textoPix(e.descricao ?? "", descricaoMax(chave));

  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chave) + (descricao ? campo("02", descricao) : "");
  const payload =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    (e.valor ? campo("54", e.valor.toFixed(2)) : "") +
    campo("58", "BR") +
    campo("59", nome) +
    campo("60", cidade) +
    campo("62", campo("05", identificador)) +
    "6304";
  return { payload: payload + crc16(payload), chave, nome, cidade, identificador, descricao };
}
