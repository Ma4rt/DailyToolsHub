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
];

export function offersFor(slug: string) {
  return OFFERS.filter((offer) => offer.url && offer.tools.includes(slug));
}
