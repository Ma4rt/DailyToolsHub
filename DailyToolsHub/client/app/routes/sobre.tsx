import { Link } from "react-router";
import { Contact, LegalPage } from "../components/LegalPage";
import { CATEGORIES, TOOLS } from "../tools/registry";

export function meta() {
  return [
    { title: "Sobre o DailyToolsHub | Ferramentas grátis para o dia a dia" },
    {
      name: "description",
      content: "Conheça o DailyToolsHub: ferramentas online gratuitas para PDF, cálculos trabalhistas, consultas e Pix, sem cadastro.",
    },
  ];
}

export default function Sobre() {
  return (
    <LegalPage title="Sobre o DailyToolsHub" showUpdated={false}>
      <p>
        O DailyToolsHub reúne ferramentas gratuitas para resolver tarefas do dia a dia em poucos cliques: juntar e
        comprimir PDFs, calcular salário líquido e rescisão, consultar CEP, CNPJ e Tabela FIPE, gerar QR Code Pix e
        muito mais. Hoje são {TOOLS.length} ferramentas, organizadas em {CATEGORIES.length} categorias.
      </p>

      <section>
        <h2>Como trabalhamos</h2>
        <ul>
          <li>
            <strong>Sem cadastro:</strong> todas as ferramentas funcionam sem criar conta.
          </li>
          <li>
            <strong>Privacidade primeiro:</strong> sempre que possível, o trabalho é feito no seu próprio navegador. É o
            caso das ferramentas de imagem, vídeo e áudio, de juntar e dividir PDFs, de TXT e imagens para PDF, das
            calculadoras e do código Pix. Os arquivos que precisam ir ao servidor são
            apagados logo depois do processamento.
          </li>
          <li>
            <strong>Explicamos o resultado:</strong> as calculadoras mostram como cada valor foi obtido e citam a regra
            usada, como as tabelas oficiais de INSS e Imposto de Renda do ano.
          </li>
          <li>
            <strong>Fontes oficiais:</strong> consultas usam bases públicas e serviços reconhecidos, informados em cada
            ferramenta e na <Link to="/privacidade">Política de Privacidade</Link>.
          </li>
        </ul>
      </section>

      <section>
        <h2>Como o site se mantém</h2>
        <p>
          O DailyToolsHub é gratuito. Para pagar servidores e o desenvolvimento, o site pode exibir anúncios e indicações
          de parceiros (links de afiliado), sempre identificados como &quot;Publicidade&quot; ou &quot;Patrocinado&quot;.
          Anúncios e parceiros não influenciam os resultados das ferramentas.
        </p>
      </section>

      <section>
        <h2>Fale com a gente</h2>
        <p>
          Encontrou um erro, tem uma sugestão de ferramenta ou quer falar sobre parcerias? Escreva para <Contact /> ou
          veja a página de <Link to="/contato">contato</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
