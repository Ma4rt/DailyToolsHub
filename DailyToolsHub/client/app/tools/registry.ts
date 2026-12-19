/**
 * Catálogo de ferramentas: única fonte de verdade para página inicial, páginas
 * individuais (SEO), menu, sitemap e redirecionamentos dos endereços antigos.
 * Só dados aqui (sem React), para poder ser usado também em loaders e no sitemap.
 */

export type CategoryKey = "documentos" | "imagens" | "video" | "trabalho" | "consultas" | "geradores" | "dinheiro";

export const CATEGORIES: { key: CategoryKey; label: string; icon: string }[] = [
  { key: "documentos", label: "Documentos e PDF", icon: "📄" },
  { key: "imagens", label: "Imagens", icon: "🖼️" },
  { key: "video", label: "Vídeo e áudio", icon: "🎬" },
  { key: "trabalho", label: "Trabalho e salário", icon: "💼" },
  { key: "consultas", label: "Consultas", icon: "🔎" },
  { key: "geradores", label: "Validadores e geradores", icon: "🧾" },
  { key: "dinheiro", label: "Dinheiro", icon: "💰" },
];

export type Faq = { q: string; a: string };

export type ToolInfo = {
  slug: string;
  category: CategoryKey;
  icon: string;
  /** Nome curto, usado em cards e menus */
  name: string;
  /** Título da página (H1) */
  title: string;
  /** Título para o Google (<title>), até ~60 caracteres */
  seoTitle: string;
  /** Descrição para o Google e para o card, até ~155 caracteres */
  description: string;
  /** Palavras extras para a busca da página inicial */
  keywords: string;
  steps?: string[];
  faq: Faq[];
};

const ALL_TOOLS: ToolInfo[] = [
  // ------------------------------------------------------------------ Documentos
  {
    slug: "juntar-pdf",
    category: "documentos",
    icon: "🔗",
    name: "Juntar PDF",
    title: "Juntar PDF: unir vários PDFs em um só",
    seoTitle: "Juntar PDF grátis: unir arquivos PDF online",
    description: "Una vários arquivos PDF em um só, na ordem que quiser. Grátis, sem cadastro e sem enviar seus arquivos.",
    keywords: "unir mesclar combinar juntar pdf varios arquivos",
    steps: [
      "Escolha os PDFs (ou arraste para a área indicada)",
      "Use as setas para colocar os arquivos na ordem desejada",
      "Clique em Juntar: o PDF unido é baixado na hora",
    ],
    faq: [
      { q: "Meus arquivos são enviados para algum servidor?", a: "Não. A junção acontece no seu próprio navegador; os PDFs não saem do seu computador." },
      { q: "Tem limite de arquivos ou de tamanho?", a: "Não impomos limite. Arquivos muito grandes dependem da memória do seu computador ou celular." },
      { q: "Funciona com PDF protegido por senha?", a: "Não. Remova a senha antes de juntar." },
    ],
  },
  {
    slug: "dividir-pdf",
    category: "documentos",
    icon: "✂️",
    name: "Dividir PDF",
    title: "Dividir PDF: separar e extrair páginas",
    seoTitle: "Dividir PDF grátis: separar páginas de um PDF online",
    description: "Extraia páginas específicas de um PDF ou separe cada página em um arquivo. Grátis e sem enviar seus arquivos.",
    keywords: "separar extrair paginas cortar dividir pdf remover pagina",
    steps: [
      "Escolha o PDF",
      "Escolha entre extrair algumas páginas ou separar uma página por arquivo",
      "Para extrair, digite as páginas (ex.: 1-3, 5, 8-) e clique em Dividir",
    ],
    faq: [
      { q: "Como tiro uma página do PDF?", a: "Use \"Extrair páginas\" e digite todas as páginas menos a que quer remover. Ex.: para tirar a página 3 de um PDF de 10 páginas, digite 1-2, 4-10." },
      { q: "Dá para mudar a ordem das páginas?", a: "Sim: a ordem digitada é respeitada. \"3, 1, 2\" gera um PDF com a página 3 primeiro." },
      { q: "Meus arquivos são enviados para algum servidor?", a: "Não. Tudo acontece no seu navegador." },
    ],
  },
  {
    slug: "comprimir-pdf",
    category: "documentos",
    icon: "🗜️",
    name: "Comprimir PDF",
    title: "Comprimir PDF: diminuir o tamanho do arquivo",
    seoTitle: "Comprimir PDF grátis: reduzir tamanho de PDF online",
    description: "Diminua o tamanho de PDFs com fotos ou páginas escaneadas para enviar por e-mail ou WhatsApp. Grátis, sem cadastro e sem enviar o arquivo.",
    keywords: "reduzir diminuir tamanho compactar comprimir pdf pesado email",
    steps: [
      "Escolha o PDF",
      "Escolha o nível de compressão (Recomendada serve para a maioria dos casos)",
      "Clique em Comprimir: o PDF menor é baixado automaticamente",
    ],
    faq: [
      { q: "Quanto o PDF diminui?", a: "Depende do conteúdo. PDFs com fotos e páginas escaneadas costumam ficar de 50% a 90% menores. PDFs só com texto já são pequenos e quase não mudam." },
      { q: "O texto perde qualidade?", a: "Não: a compressão age sobre as imagens. Textos e desenhos vetoriais continuam idênticos." },
      { q: "Meu PDF é enviado para algum servidor?", a: "Não. A compressão acontece no seu navegador; o PDF não sai do seu computador ou celular." },
    ],
  },
  {
    slug: "pdf-para-word",
    category: "documentos",
    icon: "📝",
    name: "PDF para Word",
    title: "Converter PDF para Word (DOCX)",
    seoTitle: "Converter PDF para Word grátis e online",
    description: "Transforme PDF em documento Word (DOCX) editável, grátis, sem cadastro e sem enviar o arquivo.",
    keywords: "pdf word docx editar pdf converter pdf doc",
    steps: ["Escolha o PDF (ou arraste para a área indicada)", "Clique em Converter", "O arquivo .docx é baixado automaticamente"],
    faq: [
      { q: "A formatação do PDF é mantida?", a: "O texto é extraído linha por linha, e cada página do PDF vira uma página do Word. Imagens, tabelas e fontes especiais não são copiadas, então o resultado é ideal para editar o conteúdo." },
      { q: "Meu PDF é enviado para algum servidor?", a: "Não. O texto é lido no seu navegador e o arquivo não sai do seu computador ou celular." },
      { q: "Funciona com PDF escaneado?", a: "Não. PDFs escaneados são imagens e não têm texto selecionável. Nesses casos a ferramenta avisa que seria necessário OCR." },
      { q: "Funciona com PDF protegido por senha?", a: "Não. Remova a senha do PDF antes de converter." },
    ],
  },
  {
    slug: "word-para-pdf",
    category: "documentos",
    icon: "📄",
    name: "Word para PDF",
    title: "Converter Word (DOCX) para PDF",
    seoTitle: "Converter Word para PDF grátis e online",
    description: "Converta documentos Word (DOCX) em PDF em segundos, grátis, sem cadastro e sem enviar o arquivo.",
    keywords: "word docx pdf transformar documento em pdf",
    steps: ["Escolha o arquivo .docx (ou arraste para a área indicada)", "Clique em Converter", "O PDF é baixado automaticamente"],
    faq: [
      { q: "Aceita arquivos .doc antigos?", a: "No momento apenas .docx (Word 2007 em diante). Abra o .doc no Word e use \"Salvar como\" .docx antes de converter." },
      { q: "O que do documento aparece no PDF?", a: "O texto, com títulos em negrito, listas com marcador ou número, recuos e blocos de código. Tabelas entram como texto, uma linha por linha da tabela. Imagens, cores e fontes do documento ainda não são incluídas." },
      { q: "Meu documento é enviado para algum servidor?", a: "Não. O PDF é criado no seu navegador; o documento não sai do seu computador ou celular." },
    ],
  },
  {
    slug: "txt-para-pdf",
    category: "documentos",
    icon: "📃",
    name: "TXT para PDF",
    title: "Converter TXT para PDF",
    seoTitle: "Converter TXT para PDF grátis e online",
    description: "Transforme arquivos de texto (.txt) em PDF com quebra de linha e de página automáticas, direto no navegador.",
    keywords: "txt texto bloco de notas pdf",
    steps: ["Selecione o arquivo .txt", "Clique em Converter", "O PDF é baixado automaticamente"],
    faq: [
      { q: "Meu arquivo tem acentos, vai funcionar?", a: "Sim. A ferramenta reconhece arquivos em UTF-8 e também os do Bloco de Notas antigo (ANSI/Windows-1252)." },
      { q: "Emojis aparecem no PDF?", a: "Não: a fonte usada no PDF não tem emojis, então cada emoji vira um ponto de interrogação (?)." },
      { q: "Meu arquivo é enviado para algum servidor?", a: "Não. O PDF é criado no seu navegador; o arquivo de texto não sai do seu computador ou celular." },
    ],
  },
  {
    slug: "imagens-para-pdf",
    category: "documentos",
    icon: "🖼️",
    name: "Imagens para PDF",
    title: "Juntar imagens em um PDF (JPG, PNG)",
    seoTitle: "JPG para PDF: juntar imagens em um PDF grátis",
    description: "Junte fotos e imagens JPG, PNG, WEBP ou HEIC em um único PDF, uma por página. Grátis, sem cadastro e sem enviar suas fotos.",
    keywords: "jpg png foto imagem pdf juntar fotos digitalizar documento",
    steps: ["Selecione uma ou mais imagens (ou arraste para a área indicada)", "Use as setas para colocar as imagens na ordem desejada", "Clique em Converter: o PDF com uma imagem por página é baixado"],
    faq: [
      { q: "Em que ordem as imagens ficam no PDF?", a: "Na ordem da lista. Use as setas para mudar a posição de uma imagem e a lixeira para tirá-la." },
      { q: "Minhas fotos são enviadas para algum servidor?", a: "Não. O PDF é montado no seu navegador; as fotos não saem do seu computador ou celular." },
      { q: "Aceita fotos HEIC do iPhone?", a: "Sim, em qualquer navegador. Fotos na horizontal ficam numa página deitada." },
      { q: "Fotos tiradas com o celular ficam de lado?", a: "Não: a rotação gravada pela câmera é respeitada automaticamente." },
      { q: "Imagens com fundo transparente funcionam?", a: "Sim, a transparência vira fundo branco." },
    ],
  },
  // ------------------------------------------------------------------ Imagens
  {
    slug: "converter-imagem",
    category: "imagens",
    icon: "🔄",
    name: "Converter imagem",
    title: "Converter imagem: JPG, PNG e WEBP",
    seoTitle: "Converter imagem grátis: WEBP para JPG, PNG para JPG",
    description:
      "Converta imagens entre JPG, PNG e WEBP, uma ou várias de uma vez. Grátis, sem cadastro e sem enviar suas fotos para nenhum servidor.",
    keywords: "webp para jpg png para jpg jpg para png jpeg para png heic converter foto formato imagem transformar mudar extensao",
    steps: [
      "Escolha uma ou mais imagens (ou arraste para a área indicada)",
      "Selecione o formato: JPG, PNG ou WEBP",
      "Clique em Converter e baixe cada imagem, ou todas juntas em .zip",
    ],
    faq: [
      { q: "Minhas fotos são enviadas para algum servidor?", a: "Não. A conversão acontece no seu navegador; as imagens não saem do seu computador ou celular." },
      { q: "Qual formato devo escolher?", a: "JPG para fotos (arquivo menor), PNG para imagens com fundo transparente ou com texto, e WEBP para usar em sites (menor que o JPG com a mesma qualidade)." },
      { q: "O que acontece com o fundo transparente ao converter para JPG?", a: "O JPG não aceita transparência, então o fundo transparente vira branco. Para manter a transparência, escolha PNG ou WEBP." },
      { q: "Aceita fotos HEIC do iPhone?", a: "Sim, em qualquer navegador. Na primeira foto HEIC o site carrega um leitor de HEIC (cerca de 0,7 MB); depois a conversão é direta." },
      { q: "GIF animado continua animado?", a: "Não. Só o primeiro quadro do GIF é convertido." },
    ],
  },
  {
    slug: "heic-para-jpg",
    category: "imagens",
    icon: "📱",
    name: "HEIC para JPG",
    title: "Converter HEIC para JPG (fotos do iPhone)",
    seoTitle: "HEIC para JPG grátis: converter fotos do iPhone",
    description:
      "Converta fotos HEIC do iPhone para JPG ou PNG, uma ou várias de uma vez, em qualquer navegador. Grátis e sem enviar suas fotos para nenhum servidor.",
    keywords: "heic heif iphone ios apple foto converter jpg jpeg png abrir arquivo heic windows",
    steps: [
      "Escolha as fotos .HEIC (ou arraste para a área indicada)",
      "Deixe JPG selecionado (ou escolha PNG)",
      "Clique em Converter e baixe as fotos, ou todas juntas em .zip",
    ],
    faq: [
      { q: "O que é um arquivo HEIC?", a: "É o formato que o iPhone usa por padrão para salvar fotos. Ocupa menos espaço que o JPG, mas o Windows, o Android e muitos sites não abrem HEIC." },
      { q: "Minhas fotos são enviadas para algum servidor?", a: "Não. A conversão acontece no seu navegador; as fotos não saem do seu computador ou celular." },
      { q: "A qualidade da foto muda?", a: "Com a qualidade em 90% (padrão), a diferença não é visível. A foto mantém a mesma resolução e a rotação correta." },
      { q: "Como fazer o iPhone salvar em JPG?", a: "Em Ajustes > Câmera > Formatos, escolha Mais Compatível. As fotos novas passam a ser salvas em JPG." },
      { q: "Funciona com Live Photos e fotos em sequência?", a: "Sim, mas só a foto principal é convertida." },
    ],
  },
  {
    slug: "comprimir-imagem",
    category: "imagens",
    icon: "📉",
    name: "Comprimir imagem",
    title: "Comprimir imagem: diminuir o tamanho de fotos",
    seoTitle: "Comprimir imagem grátis: diminuir o tamanho da foto",
    description:
      "Diminua o tamanho de fotos JPG, PNG e WEBP em KB ou MB sem perder qualidade visível, uma ou várias de uma vez. Grátis e sem enviar suas fotos.",
    keywords: "diminuir reduzir tamanho foto kb mb otimizar compactar comprimir imagem jpg png enviar email whatsapp formulario",
    steps: [
      "Escolha uma ou mais imagens",
      "Ajuste a qualidade e o tamanho máximo (os padrões já funcionam bem)",
      "Clique em Comprimir e veja quanto cada imagem diminuiu antes de baixar",
    ],
    faq: [
      { q: "Minhas fotos são enviadas para algum servidor?", a: "Não. A compressão acontece no seu navegador; as imagens não saem do seu aparelho." },
      { q: "Quanto a imagem diminui?", a: "Depende da foto. Fotos de celular costumam diminuir bastante, porque têm muito mais pixels do que o necessário para a tela. A ferramenta mostra o tamanho antes e depois de cada imagem." },
      { q: "E se a imagem já estiver otimizada?", a: "Se o resultado ficar maior que o original, a ferramenta mantém o arquivo original e avisa." },
      { q: "O que acontece com imagens PNG?", a: "PNG sem transparência é salvo como JPG, que é bem menor para fotos. PNG com fundo transparente é salvo como WEBP, que mantém a transparência." },
      { q: "Aceita fotos HEIC do iPhone?", a: "Sim. A foto HEIC é comprimida e salva em JPG, que abre em qualquer aparelho." },
    ],
  },
  {
    slug: "redimensionar-imagem",
    category: "imagens",
    icon: "📐",
    name: "Redimensionar imagem",
    title: "Redimensionar imagem: mudar o tamanho em pixels",
    seoTitle: "Redimensionar imagem grátis: mudar tamanho em pixels",
    description:
      "Mude a largura e a altura de fotos em pixels ou em porcentagem, mantendo a proporção. Uma ou várias de uma vez, grátis e sem cadastro.",
    keywords: "mudar alterar tamanho foto pixels largura altura diminuir aumentar resolucao redimensionar imagem perfil",
    steps: [
      "Escolha uma ou mais imagens",
      "Informe a largura, a altura ou uma porcentagem",
      "Clique em Redimensionar e baixe o resultado",
    ],
    faq: [
      { q: "Minhas fotos são enviadas para algum servidor?", a: "Não. Tudo acontece no seu navegador." },
      { q: "A proporção da imagem é mantida?", a: "Sim, com a opção Manter proporção marcada (padrão). Se você informar só a largura, a altura é calculada sozinha, e vice-versa." },
      { q: "Posso aumentar uma imagem?", a: "Pode, mas aumentar não cria detalhes: a imagem fica maior e menos nítida." },
      { q: "Em que formato o arquivo é salvo?", a: "No mesmo formato da original (JPG, PNG ou WEBP). Fotos HEIC do iPhone são salvas em JPG, e outros formatos, como GIF, em PNG." },
    ],
  },
  // ------------------------------------------------------------------ Vídeo
  {
    slug: "converter-video",
    category: "video",
    icon: "🎬",
    name: "Converter vídeo",
    title: "Converter vídeo para MP4, WEBM ou MP3",
    seoTitle: "Converter vídeo para MP4 grátis: MOV, AVI, MKV, WEBM",
    description:
      "Converta vídeos MOV, AVI, MKV e WEBM para MP4, WEBM ou MP3 direto no navegador. Grátis, sem cadastro e sem enviar o vídeo para nenhum servidor.",
    keywords: "mov para mp4 mkv para mp4 avi para mp4 webm para mp4 mp4 para mp3 iphone hevc converter transformar formato video",
    steps: [
      "Escolha o vídeo (ou arraste para a área indicada)",
      "Selecione o formato: MP4, WEBM ou MP3",
      "Clique em Converter e aguarde: o vídeo é baixado assim que fica pronto",
    ],
    faq: [
      { q: "Meu vídeo é enviado para algum servidor?", a: "Não. A conversão acontece no seu navegador; o vídeo não sai do seu computador ou celular." },
      { q: "Por que a primeira conversão demora mais para começar?", a: "Na primeira vez o site baixa o conversor (cerca de 10 MB). Depois ele fica guardado no navegador e as próximas conversões começam na hora." },
      { q: "Quanto tempo leva?", a: "Quando o vídeo já está em H.264 (comum em MKV e em muitos MOV), a conversão para MP4 só troca o formato do arquivo e termina em segundos, sem perder qualidade. Nos outros casos o vídeo é recodificado, o que leva mais ou menos o tempo do próprio vídeo num computador comum, e mais num celular." },
      { q: "Converte vídeos do iPhone (HEVC)?", a: "Sim. Vídeos MOV em HEVC são convertidos para MP4 em H.264, que abre em qualquer aparelho, inclusive Windows e Android. Vídeos acima de Full HD são reduzidos para 1080p." },
      { q: "Existe limite de tamanho?", a: "O limite é de 2 GB, por causa da memória do navegador. No celular, vídeos grandes podem falhar por falta de memória: prefira um computador." },
    ],
  },
  {
    slug: "comprimir-video",
    category: "video",
    icon: "🗜️",
    name: "Comprimir vídeo",
    title: "Comprimir vídeo: diminuir o tamanho em MB",
    seoTitle: "Comprimir vídeo grátis: diminuir o tamanho para WhatsApp",
    description:
      "Diminua o tamanho de vídeos MP4, MOV e outros para enviar por WhatsApp ou e-mail. Escolha a compressão e a resolução. Grátis e sem enviar o vídeo.",
    keywords: "diminuir reduzir tamanho video mb compactar comprimir mp4 mov whatsapp email enviar 720p 480p",
    steps: [
      "Escolha o vídeo",
      "Ajuste a compressão e a resolução máxima (os padrões já funcionam bem)",
      "Clique em Comprimir e veja quanto o vídeo diminuiu",
    ],
    faq: [
      { q: "Meu vídeo é enviado para algum servidor?", a: "Não. A compressão acontece no seu navegador; o vídeo não sai do seu aparelho." },
      { q: "Quanto o vídeo diminui?", a: "Depende do vídeo. Gravações de celular em 4K ou Full HD costumam diminuir muito ao irem para 720p. A ferramenta mostra o tamanho antes e depois." },
      { q: "Qual opção devo escolher para o WhatsApp?", a: "Compressão Média em 720p: o vídeo fica leve e continua nítido na tela do celular." },
      { q: "Por que demora?", a: "Comprimir exige recodificar o vídeo inteiro. Num computador comum leva mais ou menos o tempo do próprio vídeo; no celular, mais. Na primeira vez o site também baixa o conversor (cerca de 10 MB)." },
      { q: "Em que formato o vídeo é salvo?", a: "Em MP4 (H.264 com áudio AAC), que abre em qualquer celular, computador e rede social." },
    ],
  },
  {
    slug: "video-para-gif",
    category: "video",
    icon: "🎞️",
    name: "Vídeo para GIF",
    title: "Transformar vídeo em GIF",
    seoTitle: "Vídeo para GIF grátis: transformar MP4 em GIF",
    description:
      "Transforme um trecho de vídeo MP4, MOV ou WEBM em GIF animado. Escolha o início, a duração e o tamanho. Grátis e sem enviar o vídeo.",
    keywords: "mp4 para gif video em gif animado fazer criar gif meme figurinha trecho",
    steps: [
      "Escolha o vídeo",
      "Informe em que segundo o GIF começa, quantos segundos dura e a largura",
      "Clique em Criar GIF e veja o resultado antes de baixar",
    ],
    faq: [
      { q: "Meu vídeo é enviado para algum servidor?", a: "Não. O GIF é criado no seu navegador." },
      { q: "Qual a duração máxima?", a: "20 segundos. GIF não comprime bem como vídeo, então trechos longos ficam pesados demais." },
      { q: "Por que meu GIF ficou grande?", a: "GIF guarda cada quadro quase inteiro. Para diminuir, use um trecho mais curto, a largura de 320 ou 480 px e deixe a opção Mais fluido desmarcada." },
      { q: "O GIF tem som?", a: "Não. O formato GIF não tem áudio." },
    ],
  },
  {
    slug: "extrair-audio-de-video",
    category: "video",
    icon: "🎵",
    name: "Extrair áudio de vídeo",
    title: "Extrair áudio de vídeo (MP4 para MP3)",
    seoTitle: "Extrair áudio de vídeo: converter MP4 para MP3 grátis",
    description:
      "Extraia o áudio de vídeos MP4, MOV, MKV, AVI ou WEBM em MP3, M4A, WAV ou OGG, inteiro ou só um trecho. Grátis, sem cadastro e sem enviar o vídeo.",
    keywords: "mp4 mp3 m4a wav ogg converter video em musica audio som trecho cortar toque celular aula podcast",
    steps: [
      "Escolha o vídeo ou arraste para a área indicada",
      "Escolha o formato (MP3 serve para quase tudo) e, se quiser, marque Extrair só um trecho",
      "Clique em Extrair áudio, ouça o resultado e baixe",
    ],
    faq: [
      { q: "Meu vídeo é enviado para algum servidor?", a: "Não. O áudio é extraído no seu navegador e o vídeo não sai do seu aparelho." },
      { q: "Quais formatos de vídeo são aceitos?", a: "MP4, MOV (inclusive do iPhone), MKV, AVI, WEBM, M4V, 3GP e outros formatos comuns." },
      { q: "Qual formato de áudio escolher?", a: "MP3 toca em qualquer lugar. M4A é o padrão do iPhone e, em vídeos de celular, copia o som original sem perda. WAV não tem compressão e serve para edição. OGG gera arquivos pequenos com ótima qualidade." },
      { q: "Qual qualidade de MP3 usar?", a: "128 kbps basta para voz, como aulas e podcasts. Para música, use 192 kbps. 320 kbps é a qualidade máxima do MP3, com arquivo maior." },
      { q: "Dá para pegar só uma parte do áudio?", a: "Sim. Marque Extrair só um trecho e informe o início e o fim em minutos:segundos, por exemplo de 1:30 a 2:15. Serve para fazer toque de celular, por exemplo." },
      { q: "Existe limite de tamanho?", a: "O limite é de 2 GB por vídeo, por causa da memória do navegador. Vídeos grandes funcionam melhor no computador do que no celular." },
    ],
  },
  {
    slug: "baixar-video",
    category: "video",
    icon: "📥",
    name: "Baixar vídeos",
    title: "Baixar vídeos da internet",
    seoTitle: "Baixar vídeos online grátis (MP4 ou MP3)",
    description: "Cole o link e baixe o vídeo em MP4 ou só o áudio em MP3, em até 1080p.",
    keywords: "download video baixar mp4 mp3 musica audio instagram tiktok youtube link",
    steps: ["Copie o link do vídeo e cole no campo", "Escolha vídeo (MP4) ou áudio (MP3) e a qualidade", "Clique em baixar e aguarde: vídeos longos demoram mais"],
    faq: [
      { q: "Posso baixar qualquer vídeo?", a: "Baixe apenas vídeos que você tem permissão para baixar e respeite os direitos autorais e os termos de uso de cada site." },
      { q: "Por que o download falhou?", a: "Alguns sites bloqueiam downloads, exigem login ou o vídeo é privado. Tente outro link ou outra qualidade." },
    ],
  },
  // ------------------------------------------------------------------ Consultas
  {
    slug: "consulta-cnpj",
    category: "consultas",
    icon: "🏢",
    name: "Consulta CNPJ",
    title: "Consulta CNPJ grátis",
    seoTitle: "Consulta CNPJ grátis: razão social, endereço e situação",
    description: "Consulte qualquer CNPJ e veja razão social, situação cadastral, endereço, atividades e sócios da empresa.",
    keywords: "empresa receita federal razao social cartao cnpj socios",
    steps: ["Digite o CNPJ (com ou sem pontuação)", "Clique em Consultar"],
    faq: [
      { q: "De onde vêm os dados?", a: "De bases públicas de CNPJ da Receita Federal, por meio da API Invertexto. Mudanças recentes podem levar alguns dias para aparecer." },
      { q: "Preciso digitar a pontuação?", a: "Não, pode digitar só os números." },
    ],
  },
  {
    slug: "consulta-cep",
    category: "consultas",
    icon: "🏠",
    name: "Consulta CEP",
    title: "Consulta CEP: buscar endereço",
    seoTitle: "Consulta CEP grátis: buscar endereço pelo CEP",
    description: "Digite o CEP e veja rua, bairro, cidade, estado e código IBGE do endereço.",
    keywords: "endereco correios rua bairro cidade",
    steps: ["Digite os 8 números do CEP", "Clique em Consultar"],
    faq: [
      { q: "O CEP não foi encontrado, e agora?", a: "Confira se os 8 dígitos estão corretos. CEPs muito novos podem ainda não constar na base." },
      { q: "Cidades pequenas têm CEP por rua?", a: "Nem sempre: muitas cidades pequenas têm um CEP único para toda a cidade." },
    ],
  },
  {
    slug: "consulta-ip",
    category: "consultas",
    icon: "🌎",
    name: "Meu IP / Consulta IP",
    title: "Qual é o meu IP? Consulta de IP",
    seoTitle: "Qual é o meu IP? Consulta de localização de IP grátis",
    description: "Descubra seu IP público e a localização aproximada, provedor e fuso horário de qualquer endereço IP.",
    keywords: "meu ip endereco ip localizacao provedor geolocalizacao",
    steps: ["Clique em Ver meu IP para ver o seu", "Ou digite qualquer IP e clique em Consultar IP", "Veja cidade, provedor e fuso horário, e abra a região no mapa"],
    faq: [
      { q: "A localização é exata?", a: "Não. A geolocalização por IP indica a região do provedor e pode errar a cidade." },
      { q: "Por que IPs como 192.168.x.x não funcionam?", a: "São IPs de rede interna (do seu roteador) e não têm localização pública." },
    ],
  },
  {
    slug: "tabela-fipe",
    category: "consultas",
    icon: "🚗",
    name: "Tabela FIPE",
    title: "Tabela FIPE: consultar o valor de carros, motos e caminhões",
    seoTitle: "Tabela FIPE: consulta de preço de carros, motos e caminhões",
    description: "Consulte o valor da Tabela FIPE do mês por marca, modelo e ano. Carros, motos e caminhões, grátis e sem cadastro.",
    keywords: "fipe preco valor carro moto caminhao veiculo usado seguro ipva ano modelo",
    steps: [
      "Escolha o tipo de veículo e a marca",
      "Escolha o ano do carro (opcional) e digite parte do nome do modelo",
      "Toque no modelo: o valor do ano escolhido aparece em destaque, com a tabela de todos os anos",
    ],
    faq: [
      { q: "A tabela é do mês atual?", a: "Sim. O resultado mostra o mês de referência, e a FIPE atualiza os preços todo mês." },
      { q: "O que é o \"Zero Km\"?", a: "É o preço de referência do modelo novo, saindo da concessionária." },
      { q: "Como vejo o valor de um ano específico?", a: "Escolha o ano no campo Ano do carro antes do modelo: a lista mostra só os modelos vendidos naquele ano e o resultado já destaca o valor dele. Também dá para trocar o ano direto no resultado." },
      { q: "Por que o valor que me ofereceram é diferente?", a: "A FIPE é a média de preços anunciados no país. O valor real depende de conservação, quilometragem, opcionais e da região." },
      { q: "Para que serve a Tabela FIPE?", a: "É a referência usada por seguradoras para indenização, por bancos em financiamentos e por vários estados no cálculo do IPVA." },
    ],
  },
  {
    slug: "feriados-nacionais",
    category: "consultas",
    icon: "🎉",
    name: "Feriados",
    title: "Feriados nacionais",
    seoTitle: "Feriados nacionais: calendário de feriados do ano",
    description: "Lista de feriados nacionais e pontos facultativos do Brasil para qualquer ano, com dia da semana, próximo feriado e feriadões.",
    keywords: "feriado calendario carnaval ponto facultativo",
    steps: ["Digite o ano ou toque em um dos atalhos", "Clique em Consultar feriados", "Veja o próximo feriado e quais caem colados no fim de semana"],
    faq: [
      { q: "Feriados estaduais e municipais aparecem?", a: "Não, a lista traz os feriados nacionais e os pontos facultativos nacionais." },
      { q: "Os pontos facultativos valem para todo mundo?", a: "Não. Ponto facultativo é uma folga que o governo federal costuma dar aos servidores públicos; empresas decidem se seguem ou não. As datas e horários podem mudar na portaria de cada ano." },
      { q: "Carnaval é feriado?", a: "Nacionalmente o Carnaval é ponto facultativo; alguns estados e cidades o tornam feriado por lei local." },
      { q: "O que significam \"Feriadão\" e \"Dá para emendar\"?", a: "Feriadão: o feriado cai na segunda ou na sexta e emenda com o fim de semana. Dá para emendar: cai na terça ou na quinta, e uma folga no dia do meio forma um fim de semana de quatro dias." },
    ],
  },
  // ------------------------------------------------------------------ Validadores e geradores
  {
    slug: "validar-cpf",
    category: "geradores",
    icon: "🧾",
    name: "Validar CPF",
    title: "Validar CPF",
    seoTitle: "Validar CPF online: verificar se o CPF é válido",
    description: "Verifique se um número de CPF é válido pelos dígitos verificadores, na hora.",
    keywords: "cpf valido verificar digito verificador",
    steps: ["Digite ou cole o CPF", "O resultado aparece assim que os 11 dígitos estiverem completos"],
    faq: [
      { q: "Válido significa que o CPF existe?", a: "Não. A validação confere a matemática dos dígitos verificadores. Ela não consulta a Receita Federal nem diz a quem o CPF pertence." },
      { q: "O CPF digitado fica salvo?", a: "Não. O cálculo é feito no seu navegador: o número nem sai do seu aparelho." },
    ],
  },
  {
    slug: "validar-cnpj",
    category: "geradores",
    icon: "📋",
    name: "Validar CNPJ",
    title: "Validar CNPJ",
    seoTitle: "Validar CNPJ online: verificar se o CNPJ é válido",
    description: "Verifique se um CNPJ é válido pelos dígitos verificadores, na hora. Aceita o novo CNPJ alfanumérico.",
    keywords: "cnpj valido verificar digito verificador alfanumerico letras",
    steps: ["Digite ou cole o CNPJ", "O resultado aparece assim que os 14 caracteres estiverem completos"],
    faq: [
      { q: "Funciona com o CNPJ com letras?", a: "Sim. Desde julho de 2026 a Receita Federal emite CNPJ alfanumérico (por exemplo, 12.ABC.345/01DE-35), e a validação aceita os dois formatos." },
      { q: "O CNPJ digitado fica salvo?", a: "Não. O cálculo é feito no seu navegador: o número nem sai do seu aparelho." },
      { q: "Quero ver os dados da empresa, não só validar.", a: "Use a Consulta CNPJ, que mostra razão social, endereço e situação." },
    ],
  },
  {
    slug: "gerador-de-pessoas",
    category: "geradores",
    icon: "🕵️",
    name: "Gerador de dados fictícios",
    title: "Gerador de pessoas fictícias para testes",
    seoTitle: "Gerador de dados fictícios para teste (nome, CPF, e-mail)",
    description: "Gere nomes, CPFs, CNPJs, e-mails, datas de nascimento, usuários e senhas fictícios para testar sistemas e formulários.",
    keywords: "faker gerador de cpf cnpj dados falsos teste desenvolvedor json",
    steps: ["Escolha um modelo pronto ou marque os campos", "Clique em Gerar dados", "Copie um campo, tudo de uma vez ou em JSON"],
    faq: [
      { q: "Para que servem esses dados?", a: "Para testar sistemas e preencher bancos de dados de desenvolvimento. Nunca use dados fictícios para se passar por outra pessoa ou em cadastros reais." },
    ],
  },
  {
    slug: "gerador-qr-code",
    category: "geradores",
    icon: "🔳",
    name: "Gerador de QR Code",
    title: "Gerador de QR Code grátis",
    seoTitle: "Gerador de QR Code grátis para links e textos",
    description: "Crie QR Codes para links, textos e telefones em segundos e baixe em PNG ou SVG ou imprima. Grátis e sem marca d'água.",
    keywords: "qrcode qr link codigo baixar imprimir png svg cardapio",
    steps: [
      "Digite o link ou texto",
      "Clique em Gerar QR Code",
      "Baixe em PNG ou SVG, ou imprima no tamanho que quiser, com um texto abaixo",
    ],
    faq: [
      { q: "O QR Code expira?", a: "Não. O conteúdo fica gravado na própria imagem, sem depender do site." },
      { q: "Qual formato baixar: PNG ou SVG?", a: "PNG é a imagem comum, boa para WhatsApp, redes sociais e documentos. SVG é vetor: fica nítido em qualquer tamanho e é o formato que gráficas preferem para banners, adesivos e cardápios." },
      { q: "Posso imprimir para colar na parede ou na mesa?", a: "Sim. Escolha o tamanho (5, 10 ou 15 cm), escreva um texto opcional como \"Escaneie para ver o cardápio\" e clique em Imprimir. Para ler de longe, prefira o tamanho grande." },
    ],
  },
  {
    slug: "gerador-codigo-de-barras",
    category: "geradores",
    icon: "🏷️",
    name: "Gerador de código de barras",
    title: "Gerador de código de barras",
    seoTitle: "Gerador de código de barras online (EAN-13, Code 128)",
    description: "Gere códigos de barras EAN-13, EAN-8, UPC, Code 128, Code 39, ITF e ITF-14 grátis e baixe em PNG ou SVG.",
    keywords: "ean13 ean code128 itf etiqueta produto barras",
    steps: ["Digite o código", "Escolha o formato (veja a dica abaixo do campo)", "Clique em Gerar e baixe em PNG ou SVG"],
    faq: [
      { q: "Posso usar em produtos para vender?", a: "Para vender no varejo o código EAN precisa ser registrado na GS1 Brasil. O gerador apenas desenha o código." },
      { q: "Preciso saber o dígito verificador?", a: "Não. Em EAN-13, EAN-8, UPC-A e ITF-14, digite o número sem o último dígito e ele é calculado. Se digitar o número completo, o gerador confere se o verificador está certo." },
      { q: "O código que eu digito é enviado para algum servidor?", a: "Não. O código de barras é desenhado no seu navegador." },
    ],
  },
  // ------------------------------------------------------------------ Trabalho e salário
  {
    slug: "calculadora-salario-liquido",
    category: "trabalho",
    icon: "💵",
    name: "Salário líquido",
    title: "Calculadora de salário líquido 2026",
    seoTitle: "Calculadora de salário líquido 2026 (INSS e IR atualizados)",
    description: "Descubra quanto vai cair na conta: salário líquido com INSS, IR 2026 (isenção até R$ 5 mil), dependentes e vale-transporte.",
    keywords: "salario liquido bruto inss irrf imposto renda desconto holerite contracheque clt receber quanto",
    steps: ["Digite o salário bruto", "Informe dependentes e outros descontos, se tiver", "Clique em Calcular e veja cada desconto explicado"],
    faq: [
      { q: "Quem ganha até R$ 5.000 paga Imposto de Renda?", a: "Não. Desde janeiro de 2026 (Lei 15.270/2025), quem recebe até R$ 5.000 por mês fica isento, e o imposto diminui aos poucos até R$ 7.350." },
      { q: "Como o INSS é calculado?", a: "Por faixas: 7,5% até R$ 1.621,00; 9% até R$ 2.902,84; 12% até R$ 4.354,27; e 14% até o teto de R$ 8.475,55. Cada alíquota vale só para a parte do salário dentro da faixa." },
      { q: "O FGTS é descontado do salário?", a: "Não. Os 8% do FGTS são pagos pela empresa, além do salário." },
      { q: "O que é o desconto simplificado?", a: "Um desconto fixo de R$ 607,20 que pode substituir as deduções do IR. A calculadora usa automaticamente o que for melhor para você." },
    ],
  },
  {
    slug: "calculadora-rescisao",
    category: "trabalho",
    icon: "📋",
    name: "Rescisão trabalhista",
    title: "Calculadora de rescisão trabalhista",
    seoTitle: "Calculadora de rescisão 2026: quanto vou receber",
    description: "Calcule sua rescisão: saldo de salário, aviso prévio, 13º, férias, multa de 40% do FGTS e descontos. Demissão, pedido e acordo.",
    keywords: "rescisao demissao demitido acerto verbas rescisorias aviso previo multa fgts 40 justa causa pedido acordo clt receber quanto",
    steps: [
      "Escolha o motivo da saída e o tipo de aviso prévio",
      "Informe o salário, a data de admissão e o último dia trabalhado",
      "Clique em Calcular e veja cada verba, os descontos e o FGTS",
    ],
    faq: [
      { q: "Quantos dias de aviso prévio eu tenho?", a: "30 dias mais 3 por ano completo de empresa, até 90 dias (Lei 12.506/2011), quando a empresa demite sem justa causa." },
      { q: "O que recebo se pedir demissão?", a: "Saldo de salário, 13º e férias proporcionais com 1/3 e férias vencidas. Não há multa do FGTS, saque do FGTS nem seguro-desemprego." },
      { q: "Como funciona o acordo (art. 484-A da CLT)?", a: "A empresa paga metade do aviso prévio indenizado e multa de 20% do FGTS; você saca 80% do FGTS e não tem seguro-desemprego." },
      { q: "Qual o prazo para pagar a rescisão?", a: "Até 10 dias depois do fim do contrato, qualquer que seja o tipo de aviso." },
      { q: "O cálculo é exato?", a: "É uma simulação com as regras gerais da CLT. Médias de horas extras, comissões, adicionais e regras da convenção coletiva podem mudar os valores." },
    ],
  },
  {
    slug: "calculadora-ferias",
    category: "trabalho",
    icon: "🏖️",
    name: "Férias",
    title: "Calculadora de férias",
    seoTitle: "Calculadora de férias 2026: valor com 1/3 e venda de dias",
    description: "Calcule o valor das férias com 1/3, venda de até 10 dias (abono) e os descontos de INSS e IR de 2026.",
    keywords: "ferias terco abono pecuniario vender dias clt receber quanto",
    steps: ["Digite o salário bruto", "Informe quantos dias vai tirar e quantos vai vender", "Clique em Calcular"],
    faq: [
      { q: "Posso vender minhas férias?", a: "Pode vender até 1/3 (10 dias de um período de 30). Esse abono não tem INSS nem Imposto de Renda." },
      { q: "Posso dividir as férias?", a: "Sim, em até 3 períodos, se você concordar: um deles com pelo menos 14 dias e os outros com pelo menos 5." },
      { q: "Quando as férias são pagas?", a: "Até 2 dias antes do início das férias." },
    ],
  },
  {
    slug: "calculadora-decimo-terceiro",
    category: "trabalho",
    icon: "🎁",
    name: "13º salário",
    title: "Calculadora de 13º salário",
    seoTitle: "Calculadora de 13º salário 2026: 1ª e 2ª parcela",
    description: "Veja o valor da 1ª e da 2ª parcela do 13º salário, com INSS e Imposto de Renda de 2026, inclusive proporcional.",
    keywords: "decimo terceiro 13 13o salario gratificacao natalina primeira segunda parcela proporcional receber quanto",
    steps: ["Digite o salário bruto", "Escolha quantos meses trabalhou no ano", "Clique em Calcular"],
    faq: [
      { q: "Quando o 13º é pago?", a: "A 1ª parcela até 30 de novembro e a 2ª até 20 de dezembro." },
      { q: "Por que a 2ª parcela é menor?", a: "Porque o INSS e o Imposto de Renda do 13º inteiro são descontados só na 2ª parcela." },
      { q: "Como é o 13º proporcional?", a: "Você recebe 1/12 do salário por mês trabalhado no ano. Conta o mês em que trabalhou 15 dias ou mais." },
    ],
  },
  {
    slug: "calculadora-dias-uteis",
    category: "trabalho",
    icon: "📅",
    name: "Dias úteis",
    title: "Calculadora de dias úteis",
    seoTitle: "Calculadora de dias úteis com feriados nacionais",
    description: "Conte os dias úteis entre duas datas ou descubra a data depois de X dias úteis, descontando fins de semana e feriados.",
    keywords: "dias uteis prazo contagem feriados data vencimento calendario",
    steps: ["Escolha entre contar dias úteis ou somar dias úteis", "Informe as datas (ou a quantidade de dias)", "Marque se sábado conta ou se o Carnaval deve ser descontado"],
    faq: [
      { q: "Quais feriados são considerados?", a: "Os nacionais: Confraternização Universal, Sexta-feira Santa, Tiradentes, Dia do Trabalho, Independência, Nossa Senhora Aparecida, Finados, Proclamação da República, Consciência Negra e Natal. Carnaval e Corpus Christi são opcionais." },
      { q: "A data inicial conta?", a: "Ao contar entre datas, as duas entram na conta. Ao somar dias úteis, a contagem começa no dia seguinte, como nos prazos." },
      { q: "E os feriados da minha cidade?", a: "Feriados estaduais e municipais não são considerados. Desconte-os manualmente se for o caso." },
    ],
  },
  // ------------------------------------------------------------------ Dinheiro
  {
    slug: "gerador-pix-qr-code",
    category: "dinheiro",
    icon: "💠",
    name: "QR Code Pix",
    title: "Gerador de QR Code Pix",
    seoTitle: "Gerador de QR Code Pix grátis (com valor e copia e cola)",
    description: "Crie um QR Code Pix para receber pagamentos, com ou sem valor, e o código copia e cola. Baixe ou imprima para a sua loja.",
    keywords: "pix qrcode qr code receber pagamento copia cola chave cobranca loja",
    steps: [
      "Escolha o tipo de chave e digite a sua chave Pix",
      "Informe nome, cidade e, se quiser, o valor",
      "Baixe, imprima ou copie o código Pix copia e cola",
    ],
    faq: [
      { q: "O dinheiro passa pelo DailyToolsHub?", a: "Não. O QR Code aponta direto para a sua chave Pix; o pagamento vai do banco de quem paga para o seu." },
      { q: "O QR Code Pix expira?", a: "Não. É um QR Code estático: pode ser impresso e usado quantas vezes quiser." },
      { q: "Posso deixar sem valor?", a: "Sim. Sem valor, quem paga digita o valor no app do banco, ideal para deixar no balcão." },
      { q: "Por que o nome aparece sem acento?", a: "O padrão do Pix recomenda nomes sem acentos e com até 25 letras. O banco de quem paga mostra o nome cadastrado na sua conta." },
    ],
  },
  {
    slug: "conversor-de-moedas",
    category: "dinheiro",
    icon: "💱",
    name: "Conversor de moedas",
    title: "Conversor de moedas",
    seoTitle: "Conversor de moedas: dólar, euro e real com cotação atual",
    description: "Converta valores entre real, dólar, euro, libra e outras moedas com a cotação atual.",
    keywords: "cotacao dolar euro cambio real",
    steps: ["Digite o valor", "Escolha as moedas de origem e destino", "Clique em Converter"],
    faq: [
      { q: "Qual cotação é usada?", a: "A cotação comercial de compra mais recente da AwesomeAPI ou, se ela estiver indisponível, a cotação de referência do Banco Central Europeu (Frankfurter). A fonte usada aparece no resultado. Bancos e casas de câmbio cobram taxas e spread, então o valor final pode ser diferente." },
    ],
  },
  {
    slug: "numero-por-extenso",
    category: "dinheiro",
    icon: "🔢",
    name: "Número por extenso",
    title: "Valor por extenso em reais",
    seoTitle: "Valor por extenso: escrever número em reais por extenso",
    description: "Escreva valores em reais por extenso para cheques, recibos e contratos.",
    keywords: "extenso cheque recibo contrato escrever valor",
    steps: ["Digite o valor (use vírgula para os centavos)", "Clique em Escrever por extenso", "Copie só o texto ou no formato de contrato: R$ 1.234,56 (mil duzentos e...)"],
    faq: [
      { q: "Serve para preencher cheque?", a: "Sim, o texto sai no formato \"mil duzentos e trinta e quatro reais e cinquenta e seis centavos\"." },
      { q: "Até que valor funciona?", a: "Até 999 trilhões de reais, com centavos. O texto é escrito no seu navegador, na hora." },
    ],
  },
];

/**
 * Ferramentas escondidas por configuração: VITE_HIDDEN_TOOLS=baixar-video,outra (no Render, serviço web).
 * Somem da página inicial, da busca, do sitemap e das relacionadas, e o endereço responde 404.
 * Uso principal: tirar o baixador de vídeo do site que vai pedir aprovação no AdSense.
 */
// Lido também fora do Vite (react-router.config.ts usa este arquivo para listar as páginas a gerar)
const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
const HIDDEN_TOOLS = new Set(
  (viteEnv?.VITE_HIDDEN_TOOLS ?? (typeof process !== "undefined" ? process.env.VITE_HIDDEN_TOOLS : undefined) ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean),
);

export const TOOLS: ToolInfo[] = ALL_TOOLS.filter((tool) => !HIDDEN_TOOLS.has(tool.slug));

/** Ferramentas que mudaram de endereço. O redirecionamento 301 é feito pelo Render: veja routes em render.yaml. */
export const RENAMED_SLUGS: Record<string, string> = {
  "marcas-tabela-fipe": "tabela-fipe",
};

export function getTool(slug: string | undefined) {
  return TOOLS.find((t) => t.slug === slug);
}

/** Endereços antigos (antes das páginas individuais) → novo endereço */
export const LEGACY_UTILITY_SLUGS: Record<string, string> = {
  cnpj: "consulta-cnpj",
  faker: "gerador-de-pessoas",
  geoip: "consulta-ip",
  fipe: "tabela-fipe",
  qrcode: "gerador-qr-code",
  cep: "consulta-cep",
  holidays: "feriados-nacionais",
  cpf: "validar-cpf",
  cnpjval: "validar-cnpj",
  currency: "conversor-de-moedas",
  number: "numero-por-extenso",
  barcode: "gerador-codigo-de-barras",
};
