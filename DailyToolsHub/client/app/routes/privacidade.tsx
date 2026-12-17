import { Contact, LegalPage } from "../components/LegalPage";

export function meta() {
  return [
    { title: "Política de Privacidade | DailyToolsHub" },
    { name: "description", content: "Como o DailyToolsHub trata seus arquivos e dados, de acordo com a LGPD." },
  ];
}

export default function Privacidade() {
  return (
    <LegalPage title="Política de Privacidade">
      <p>
        Esta política explica quais dados o DailyToolsHub trata quando você usa as ferramentas do site e quais são os
        seus direitos, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, LGPD).
      </p>

      <section>
        <h2>1. Não exigimos cadastro</h2>
        <p>Todas as ferramentas funcionam sem conta, login ou e-mail. Não pedimos nome nem outros dados pessoais para usar o site.</p>
      </section>

      <section>
        <h2>2. Arquivos que você envia</h2>
        <ul>
          <li>Os arquivos enviados aos conversores (PDF, Word, TXT, imagens e vídeos) são usados apenas para fazer a conversão pedida.</li>
          <li>Eles são processados temporariamente no servidor e apagados logo depois que o resultado é gerado. Não guardamos cópias nem olhamos o conteúdo.</li>
          <li>O arquivo convertido é enviado direto para o seu navegador.</li>
        </ul>
      </section>

      <section>
        <h2>3. Consultas e serviços de terceiros</h2>
        <p>Algumas ferramentas precisam consultar serviços externos. Nesses casos, o dado digitado é enviado a eles somente para responder à sua consulta:</p>
        <ul>
          <li><strong>API Invertexto</strong>: consultas de CNPJ, CEP, IP, Tabela FIPE, feriados, valor por extenso, código de barras e gerador de dados fictícios.</li>
          <li><strong>AwesomeAPI e Frankfurter</strong>: cotações do conversor de moedas (só os códigos das moedas são enviados).</li>
          <li><strong>Download de vídeos</strong>: o servidor acessa o link informado para obter o vídeo.</li>
          <li><strong>Google Fonts</strong>: as fontes do site são carregadas dos servidores do Google, que recebem o endereço IP do seu navegador.</li>
        </ul>
        <p>A validação de CPF/CNPJ e o desenho dos QR Codes (inclusive o do Pix) são feitos no nosso próprio servidor, sem envio a terceiros. As calculadoras de salário, rescisão, férias, 13º e dias úteis funcionam só no seu navegador: os valores digitados não são enviados.</p>
      </section>

      <section>
        <h2>4. Registros técnicos</h2>
        <p>
          Como qualquer site, o servidor de hospedagem pode registrar dados técnicos de acesso (endereço IP, data e hora,
          página acessada, navegador) por tempo limitado, para segurança, prevenção de abusos e correção de erros.
        </p>
      </section>

      <section>
        <h2>5. Cookies</h2>
        <p>
          Atualmente o DailyToolsHub não usa cookies próprios de rastreamento ou publicidade. Se no futuro passarmos a
          exibir anúncios ou usar ferramentas de estatística, esta política será atualizada e, quando exigido, pediremos
          o seu consentimento antes.
        </p>
      </section>

      <section>
        <h2>6. Seus direitos</h2>
        <p>
          Pela LGPD você pode pedir confirmação, acesso, correção ou exclusão de dados pessoais, entre outros direitos.
          Como não mantemos cadastro nem guardamos arquivos, normalmente não há dados seus armazenados. Para qualquer
          pedido ou dúvida, fale com a gente em <Contact />.
        </p>
      </section>

      <section>
        <h2>7. Alterações</h2>
        <p>Esta política pode ser atualizada. A data da última atualização fica no topo da página.</p>
      </section>
    </LegalPage>
  );
}
