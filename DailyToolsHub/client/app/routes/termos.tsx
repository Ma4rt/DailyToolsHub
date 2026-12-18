import { Link } from "react-router";
import { Contact, LegalPage } from "../components/LegalPage";

export function meta() {
  return [
    { title: "Termos de Uso | DailyToolsHub" },
    { name: "description", content: "Regras de uso das ferramentas gratuitas do DailyToolsHub." },
  ];
}

export default function Termos() {
  return (
    <LegalPage title="Termos de Uso">
      <p>Ao usar o DailyToolsHub você concorda com estes termos. Se não concordar, não use o site.</p>

      <section>
        <h2>1. O serviço</h2>
        <p>
          O DailyToolsHub oferece ferramentas online gratuitas, como conversores de arquivos, consultas e geradores. As
          ferramentas são oferecidas "no estado em que se encontram", sem garantia de disponibilidade contínua ou de
          resultado perfeito em todos os casos.
        </p>
      </section>

      <section>
        <h2>2. Responsabilidade pelo conteúdo</h2>
        <ul>
          <li>Você é responsável pelos arquivos que envia e pelos links que informa, e deve ter o direito de usá-los.</li>
          <li>Baixe apenas vídeos e áudios que você tem permissão para baixar, respeitando os direitos autorais e os termos de uso de cada site.</li>
          <li>Os dados fictícios do gerador de pessoas servem apenas para testes de sistemas. É proibido usá-los para fraude ou para se passar por outra pessoa.</li>
        </ul>
      </section>

      <section>
        <h2>3. Uso proibido</h2>
        <ul>
          <li>Usar o site para atividades ilegais ou para violar direitos de terceiros.</li>
          <li>Fazer requisições automatizadas em massa ou tentar sobrecarregar, invadir ou contornar os limites do serviço.</li>
        </ul>
        <p>Podemos aplicar limites de uso (tamanho de arquivo, quantidade de consultas) para manter o serviço gratuito e estável.</p>
      </section>

      <section>
        <h2>4. Informações de terceiros</h2>
        <p>
          Consultas como CNPJ, CEP, cotações e feriados usam dados de fontes externas, que podem estar desatualizados ou
          incompletos. Para decisões importantes, confirme nas fontes oficiais.
        </p>
      </section>

      <section>
        <h2>4.1. Anúncios e links patrocinados</h2>
        <p>
          O site pode exibir anúncios e indicações de parceiros, sempre identificados como &quot;Publicidade&quot; ou
          &quot;Patrocinado&quot;. Podemos receber uma comissão quando você contrata pelos links de parceiros, sem custo
          extra para você. Produtos e serviços de terceiros são de responsabilidade de quem os oferece.
        </p>
      </section>

      <section>
        <h2>5. Privacidade</h2>
        <p>
          O tratamento dos seus dados está descrito na <Link to="/privacidade" className="text-blue-600 underline">Política de Privacidade</Link>.
        </p>
      </section>

      <section>
        <h2>6. Direitos autorais e pedidos de remoção</h2>
        <p>Se você é titular de direitos e acredita que o serviço está sendo usado de forma indevida, fale com a gente em <Contact />.</p>
      </section>

      <section>
        <h2>7. Alterações e lei aplicável</h2>
        <p>
          Estes termos podem ser atualizados a qualquer momento; a data da última atualização fica no topo da página.
          Aplica-se a legislação brasileira.
        </p>
      </section>
    </LegalPage>
  );
}
