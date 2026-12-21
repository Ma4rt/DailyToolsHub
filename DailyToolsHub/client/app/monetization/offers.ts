/**
 * Indicações de parceiros (links de afiliado) exibidas nas páginas das ferramentas.
 *
 * Uma oferta só aparece quando tem "url". Para ativar, cole o link de afiliado que o
 * programa (Awin, Partnerize/Wise etc.) gerar para você. Sem url, ela fica escondida.
 * Escreva textos verdadeiros e verificáveis: nada de promessas que o parceiro não garante.
 */

export type Offer = {
  id: string;
  /** Nome do parceiro, mostrado no card */
  partner: string;
  title: string;
  text: string;
  cta: string;
  /** Link de afiliado. Vazio = oferta desligada */
  url: string;
  /** Páginas (slugs do registry.ts) em que a oferta aparece */
  tools: string[];
};

export const OFFERS: Offer[] = [
  {
    id: "cambio",
    partner: "Wise",
    title: "Vai enviar ou gastar dinheiro no exterior?",
    text: "A Wise converte pela cotação comercial e mostra todas as tarifas antes de você confirmar.",
    cta: "Conhecer a Wise",
    url: "",
    tools: ["conversor-de-moedas"],
  },
  {
    id: "seguro-auto",
    partner: "",
    title: "Quanto custa o seguro desse veículo?",
    text: "Faça uma cotação de seguro auto online usando o valor da Tabela FIPE como referência.",
    cta: "Cotar seguro",
    url: "",
    tools: ["tabela-fipe"],
  },
  {
    id: "contabilidade",
    partner: "",
    title: "Precisa abrir ou regularizar uma empresa?",
    text: "Uma contabilidade online cuida da abertura do CNPJ, dos impostos e das obrigações mensais.",
    cta: "Ver planos de contabilidade",
    url: "",
    tools: ["consulta-cnpj", "validar-cnpj"],
  },
  {
    id: "editor-pdf",
    partner: "Wondershare",
    title: "Precisa mudar o texto dentro do PDF?",
    text: "O PDFelement é um editor de PDF completo: altera textos e imagens, preenche formulários e assina documentos. É pago, com teste gratuito.",
    cta: "Conhecer o PDFelement",
    // Awin, programa Wondershare (awinmid 88453), destino pdf.wondershare.com.br
    url: "https://www.awin1.com/cread.php?awinmid=88453&awinaffid=3192232&ued=https%3A%2F%2Fpdf.wondershare.com.br%2F",
    tools: [
      "juntar-pdf",
      "dividir-pdf",
      "comprimir-pdf",
      "pdf-para-word",
      "word-para-pdf",
      "txt-para-pdf",
      "imagens-para-pdf",
    ],
  },
  {
    id: "cursos-carreira",
    partner: "Galícia Educação",
    title: "Quer crescer na carreira?",
    text: "A Galícia Educação, faculdade credenciada pelo MEC, tem MBAs, certificações e cursos online de gestão, do curso rápido à pós-graduação.",
    cta: "Ver cursos de gestão",
    // Awin, programa Afiliados Galícia Educação (awinmid 123238); o link padrão leva a gestao.galiciaeducacao.com.br
    url: "https://www.awin1.com/cread.php?awinmid=123238&awinaffid=3192232",
    tools: ["calculadora-salario-liquido", "calculadora-rescisao", "calculadora-ferias", "calculadora-decimo-terceiro"],
  },
  {
    id: "esim-viagem",
    partner: "Simbye",
    title: "Vai viajar para fora?",
    text: "Com um eSIM de viagem você tem internet móvel em mais de 190 países sem pagar roaming. Ele chega por e-mail em minutos e é instalado direto no celular (precisa ser compatível com eSIM). Preços em dólar. Com o cupom DAILYTOOLS15 você tem 15% de desconto.",
    cta: "Ver planos de eSIM",
    // Awin, programa Simbye (awinmid 107814), destino simbye.com/pt; cupom exclusivo DAILYTOOLS15 atribuído à conta 3192232
    url: "https://www.awin1.com/cread.php?awinmid=107814&awinaffid=3192232&ued=https%3A%2F%2Fsimbye.com%2Fpt",
    tools: ["conversor-de-moedas", "feriados-nacionais"],
  },
];

export function offersFor(slug: string) {
  return OFFERS.filter((offer) => offer.url && offer.tools.includes(slug));
}
