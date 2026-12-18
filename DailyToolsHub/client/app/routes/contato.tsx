import { Link } from "react-router";
import { Contact, LegalPage } from "../components/LegalPage";

export function meta() {
  return [
    { title: "Contato | DailyToolsHub" },
    { name: "description", content: "Fale com o DailyToolsHub: erros, sugestões de ferramentas, parcerias e pedidos sobre seus dados." },
  ];
}

export default function Contato() {
  return (
    <LegalPage title="Contato" showUpdated={false}>
      <p>
        Escreva para <Contact />. Lemos todas as mensagens.
      </p>

      <section>
        <h2>Sobre o que você pode escrever</h2>
        <ul>
          <li>
            <strong>Erro em uma ferramenta:</strong> conte qual ferramenta, o que você fez e o que apareceu. Um print da
            tela ajuda muito. Não envie arquivos com dados pessoais ou sigilosos.
          </li>
          <li>
            <strong>Sugestão de ferramenta:</strong> diga qual problema do dia a dia você gostaria de resolver.
          </li>
          <li>
            <strong>Parcerias e publicidade:</strong> apresente a sua empresa e a proposta.
          </li>
          <li>
            <strong>Seus dados e direitos autorais:</strong> pedidos ligados à LGPD ou à remoção de conteúdo seguem o que
            está na <Link to="/privacidade">Política de Privacidade</Link> e nos <Link to="/termos">Termos de Uso</Link>.
          </li>
        </ul>
      </section>

      <section>
        <h2>Importante</h2>
        <p>
          O DailyToolsHub não presta assessoria jurídica, contábil ou financeira. Para decisões importantes, como uma
          rescisão de contrato, confirme os valores com o RH, o sindicato ou um profissional.
        </p>
      </section>
    </LegalPage>
  );
}
