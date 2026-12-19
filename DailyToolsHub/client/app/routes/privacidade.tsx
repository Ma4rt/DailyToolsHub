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
        <h2>2. Seus arquivos</h2>
        <ul>
          <li>
            Todas as ferramentas de arquivo funcionam no seu próprio navegador: PDF (juntar, dividir, comprimir), Word, TXT,
            imagens, vídeo e áudio. O arquivo não sai do seu aparelho e nós não temos acesso a ele.
          </li>
          <li>O resultado é gerado no seu aparelho e baixado direto por ele.</li>
        </ul>
      </section>

      <section>
        <h2>3. Consultas e serviços de terceiros</h2>
        <p>Algumas ferramentas precisam consultar serviços externos. Nesses casos, o dado digitado é enviado a eles somente para responder à sua consulta:</p>
        <ul>
          <li><strong>API Invertexto</strong>: consultas de CNPJ, CEP, IP, Tabela FIPE e gerador de dados fictícios.</li>
          <li><strong>AwesomeAPI e Frankfurter</strong>: cotações do conversor de moedas (só os códigos das moedas são enviados).</li>
          <li><strong>Download de vídeos</strong>: o servidor acessa o link informado para obter o vídeo.</li>
          <li><strong>Google Fonts</strong>: as fontes do site são carregadas dos servidores do Google, que recebem o endereço IP do seu navegador.</li>
        </ul>
        <p>Os QR Codes (inclusive o do Pix) e os códigos de barras são desenhados no seu navegador: o texto não é enviado a nenhum servidor. A validação de CPF/CNPJ, o valor por extenso, a lista de feriados e as calculadoras de salário, rescisão, férias, 13º e dias úteis funcionam só no seu navegador: os valores digitados não são enviados.</p>
      </section>

      <section>
        <h2>4. Registros técnicos</h2>
        <p>
          Como qualquer site, o servidor de hospedagem pode registrar dados técnicos de acesso (endereço IP, data e hora,
          página acessada, navegador) por tempo limitado, para segurança, prevenção de abusos e correção de erros.
        </p>
      </section>

      <section>
        <h2>5. Cookies, anúncios e links de parceiros</h2>
        <p>O DailyToolsHub não usa cookies próprios de rastreamento. O site pode exibir anúncios e links de parceiros:</p>
        <ul>
          <li>
            <strong>Anúncios do Google (AdSense):</strong> fornecedores terceiros, inclusive o Google, usam cookies para
            exibir anúncios com base nas suas visitas anteriores a este e a outros sites. Com os cookies de publicidade, o
            Google e os parceiros dele podem mostrar anúncios conforme os sites que você visita. Você pode desativar os
            anúncios personalizados nas{" "}
            <a href="https://adssettings.google.com" target="_blank" rel="noreferrer">Configurações de anúncios do Google</a>{" "}
            e saber mais em{" "}
            <a href="https://policies.google.com/technologies/ads?hl=pt-BR" target="_blank" rel="noreferrer">
              Como o Google usa cookies em publicidade
            </a>
            .
          </li>
          <li>
            <strong>Links de parceiros (afiliados):</strong> algumas páginas trazem indicações marcadas como
            &quot;Patrocinado&quot;. Ao clicar, o site do parceiro pode registrar que você veio do DailyToolsHub (por
            exemplo, com um cookie) para nos pagar uma comissão se você contratar algo. Não enviamos seus dados a eles.
          </li>
        </ul>
        <p>Você também pode bloquear ou apagar cookies nas configurações do seu navegador.</p>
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
