/**
 * Guias das páginas de ferramenta: texto explicativo que aparece abaixo de "Como usar".
 * Só dados, como o registry.ts. Cada seção vira um <h2> com parágrafos e, se houver, uma lista.
 * Os textos devem bater com o que a ferramenta faz de verdade: ao mudar uma ferramenta, revise o guia dela.
 */

export type GuideSection = {
  /** Título da seção (vira <h2>) */
  h: string;
  p: string[];
  list?: string[];
};

export const GUIDES: Record<string, GuideSection[]> = {
  // ------------------------------------------------------------------ Documentos
  "juntar-pdf": [
    {
      h: "Quando vale a pena juntar PDFs",
      p: [
        "Muitos formulários on-line aceitam um único anexo: inscrição em concurso, pedido de financiamento, matrícula, reembolso de despesas, processo de admissão. Em vez de enviar RG, comprovante de residência e contracheques separados, você junta tudo em um PDF só, na ordem que o destinatário espera encontrar.",
        "Também é útil para montar relatórios e apostilas a partir de partes feitas em programas diferentes, como uma capa feita no Canva, o texto exportado do Word e anexos escaneados, ou para guardar num arquivo só os boletos e notas fiscais de um mês.",
      ],
    },
    {
      h: "O que acontece com o conteúdo dos arquivos",
      p: [
        "As páginas são copiadas como estão, sem nova compressão: textos continuam selecionáveis e pesquisáveis, imagens mantêm a qualidade e páginas em paisagem continuam deitadas. O tamanho do PDF final fica perto da soma dos tamanhos dos arquivos originais.",
        "O sumário lateral (marcadores) dos arquivos originais não é levado para o novo PDF, e formulários preenchíveis podem perder os campos. Se o resultado ficar grande demais para enviar, passe o arquivo pela ferramenta Comprimir PDF depois de juntar.",
      ],
    },
    {
      h: "Dicas para organizar os documentos",
      p: [],
      list: [
        "Dê nomes claros aos arquivos antes de escolher (por exemplo, 01-rg.pdf, 02-comprovante.pdf): fica mais fácil conferir a ordem na lista.",
        "Se o órgão pede uma ordem específica, siga a ordem do edital ou do formulário.",
        "Fotos de documentos precisam virar PDF antes: use Imagens para PDF e depois junte o resultado com os outros arquivos.",
        "Para tirar uma página que não deveria estar no arquivo final, use Dividir PDF no resultado.",
      ],
    },
    {
      h: "Privacidade dos documentos",
      p: [
        "Os arquivos que costumam ser juntados, como documentos de identidade, comprovantes de renda e contratos, estão entre os mais sensíveis que existem. Muitos sites de PDF enviam os arquivos para os próprios servidores para processar. Aqui a junção acontece dentro do seu navegador, e os PDFs nunca são enviados.",
      ],
    },
  ],
  "dividir-pdf": [
    {
      h: "Extrair páginas ou separar uma por arquivo",
      p: [
        "Há dois jeitos de dividir. Em Extrair páginas, você digita quais páginas quer e recebe um novo PDF só com elas. Serve para mandar só a página assinada de um contrato, tirar o capítulo de um livro ou remover páginas em branco. Em Uma página por arquivo, cada página vira um PDF separado, e todos chegam juntos num arquivo .zip. É o caso de um PDF escaneado com vários documentos de uma vez.",
        "As páginas são copiadas sem alteração: o texto continua selecionável e a qualidade das imagens não muda.",
      ],
    },
    {
      h: "Como escrever os intervalos de páginas",
      p: ["O campo de páginas aceita números soltos e intervalos separados por vírgula. Alguns exemplos para um PDF de 12 páginas:"],
      list: [
        "1-3: as páginas 1, 2 e 3.",
        "2, 5, 9: só essas três páginas.",
        "8-: da página 8 até a última.",
        "1-4, 6-12: todas menos a página 5, que é o jeito de remover uma página.",
        "3, 1, 2: as mesmas páginas em outra ordem, porque a ordem digitada é respeitada.",
      ],
    },
    {
      h: "Privacidade",
      p: [
        "Contratos, extratos e exames costumam ter dados pessoais. Aqui o PDF é aberto e dividido no seu próprio navegador e não é enviado a servidor nenhum.",
      ],
    },
    {
      h: "Ideias de uso",
      p: [],
      list: [
        "Enviar só as páginas pedidas de um contrato, de um processo ou de uma apostila.",
        "Separar um PDF escaneado com vários documentos juntos, como RG, CPF e comprovante, em arquivos individuais.",
        "Tirar páginas em branco, capas ou páginas de propaganda.",
        "Quebrar um arquivo grande demais para um formulário em duas partes, por exemplo 1-20 e 21-.",
        "Reordenar páginas que foram escaneadas fora de ordem.",
      ],
    },
  ],
  "comprimir-pdf": [
    {
      h: "Por que alguns PDFs ficam tão grandes",
      p: [
        "Quase todo o peso de um PDF costuma vir das imagens. Um documento escaneado ou fotografado com o celular guarda cada página como uma foto de vários megapixels, muito mais detalhe do que é preciso para ler na tela ou imprimir em A4. Um PDF só com texto, exportado do Word, raramente passa de algumas centenas de KB.",
        "Por isso a compressão age nas imagens: cada foto é reduzida para um tamanho adequado e salva de novo como JPEG, com uma qualidade que depende do nível escolhido. Textos, linhas e desenhos vetoriais não são mexidos e continuam idênticos.",
      ],
    },
    {
      h: "Qual nível escolher",
      p: [],
      list: [
        "Leve: quase não se nota diferença. Boa para documentos com fotos importantes, como laudos com imagens ou catálogos.",
        "Recomendada: o melhor equilíbrio para documentos escaneados, comprovantes e trabalhos com imagens. É o ponto de partida para quase todo mundo.",
        "Forte: a maior redução. Use quando um site aceita no máximo 1 ou 2 MB e as outras opções não bastaram. Textos pequenos em páginas escaneadas podem ficar menos nítidos.",
      ],
    },
    {
      h: "Se o arquivo não diminuir",
      p: [
        "Quando o PDF já está otimizado ou tem só texto, não há muito o que reduzir, e a ferramenta avisa em vez de entregar um arquivo praticamente igual. Nesse caso, dá para tirar páginas desnecessárias com Dividir PDF ou, se o limite do site for por arquivo, enviar o documento em partes.",
        "Tudo acontece no navegador: o PDF não é enviado para nenhum servidor, o que importa para documentos com dados pessoais.",
      ],
    },
    {
      h: "Para gerar PDFs pequenos desde o começo",
      p: [],
      list: [
        "Ao escanear documentos de texto, 150 a 200 DPI em tons de cinza bastam para uma boa leitura e geram arquivos bem menores que 600 DPI em cores.",
        "Aplicativos de digitalização no celular costumam ter uma opção de qualidade ou tamanho do PDF: o meio-termo já resolve.",
        "No Word, ao salvar como PDF, escolha a opção de tamanho mínimo quando o arquivo for só para tela.",
      ],
    },
  ],
  "pdf-para-word": [
    {
      h: "Para que serve converter PDF em Word",
      p: [
        "O PDF foi feito para ser lido e impresso igual em qualquer aparelho, não para ser editado. Quando você recebe um contrato, um currículo ou um texto em PDF e precisa mudar algumas frases, aproveitar trechos ou corrigir dados, converter para .docx é o caminho mais rápido: o texto vai para um documento que abre no Word, no LibreOffice ou no Google Docs.",
      ],
    },
    {
      h: "O que vai para o documento",
      p: [
        "A ferramenta lê o texto de cada página e escreve as linhas no documento, com cada página do PDF numa página do Word. O foco é o conteúdo: imagens, tabelas com bordas, colunas e fontes especiais não são reproduzidos. Para editar o texto isso costuma bastar. Para manter o visual exato, o melhor é pedir o arquivo original a quem fez o PDF.",
        "PDFs escaneados são um caso à parte: cada página é uma foto, sem texto que possa ser selecionado. Um teste simples é tentar selecionar uma palavra no leitor de PDF. Se não der, o arquivo precisa de OCR (reconhecimento de texto), e a ferramenta avisa quando é o caso.",
      ],
    },
    {
      h: "Seu arquivo fica com você",
      p: [
        "A leitura do PDF e a criação do .docx acontecem no seu navegador. O arquivo não é enviado a nenhum servidor, então dá para converter documentos com dados pessoais ou de trabalho sem expô-los.",
      ],
    },
    {
      h: "Depois de converter",
      p: [
        "Como o texto vem linha por linha, um parágrafo do PDF pode chegar ao Word dividido em várias linhas. Para emendar, apague as quebras no fim das linhas ou use Localizar e substituir. Confira também palavras com hífen no fim da linha, que vêm quebradas do original.",
        "Com o texto revisado, aplique os estilos de título e a formatação que quiser. Se precisar devolver o documento em PDF, use a ferramenta Word para PDF ou o próprio editor.",
      ],
    },
  ],
  "word-para-pdf": [
    {
      h: "Por que enviar em PDF em vez de Word",
      p: [
        "Um .docx pode abrir diferente em cada computador: muda a fonte, as páginas quebram em outro lugar e às vezes o arquivo nem abre no celular. O PDF fica igual em qualquer aparelho e não é alterado sem querer, por isso é o formato pedido para currículos, trabalhos acadêmicos, propostas e documentos enviados a órgãos públicos.",
      ],
    },
    {
      h: "O que aparece no PDF",
      p: [
        "A conversão leva o texto do documento com a estrutura principal: títulos em negrito, listas com marcadores ou números, recuos e blocos de código. Tabelas entram como texto, uma linha da tabela por linha do PDF. Imagens, cores e as fontes escolhidas no Word ainda não são incluídas.",
        "Se o documento depende do visual, como um currículo com foto e colunas, o resultado mais fiel sai do próprio Word: Arquivo > Salvar como > PDF. Para textos, relatórios e documentos simples, esta ferramenta resolve em segundos, inclusive no celular, onde nem sempre há um editor instalado.",
      ],
    },
    {
      h: "E os arquivos .doc antigos?",
      p: [
        "O formato .doc, de antes do Word 2007, é bem diferente do .docx e não é aceito. Abra o arquivo no Word, no LibreOffice ou no Google Docs e salve como .docx antes de converter. O documento é processado no seu navegador e não é enviado a nenhum servidor.",
      ],
    },
    {
      h: "Antes de converter, confira",
      p: [],
      list: [
        "Revise o texto com calma: depois de virar PDF, ele não é editado com facilidade.",
        "Use os estilos de título do Word (Título 1, Título 2) em vez de só aumentar a fonte. São eles que a ferramenta reconhece como títulos.",
        "Listas criadas com os botões de marcador ou numeração do Word são reconhecidas. Listas digitadas à mão, com hífen, entram como texto comum.",
        "Renomeie o PDF com um nome claro antes de enviar, como curriculo-maria-silva.pdf.",
      ],
    },
  ],
  "txt-para-pdf": [
    {
      h: "Quando transformar um TXT em PDF",
      p: [
        "Arquivos .txt são comuns em anotações, roteiros, letras de música, registros de sistemas e textos copiados da internet. Eles abrem em qualquer lugar, mas não são bons para imprimir ou anexar: no celular aparecem com letras minúsculas e, ao imprimir, as linhas longas são cortadas. Em PDF o texto ganha margens, quebra de linha automática e numeração de páginas fixa.",
      ],
    },
    {
      h: "Como o texto é organizado no PDF",
      p: [
        "As linhas longas são quebradas para caber na largura da página, e uma nova página começa quando a anterior enche. Linhas em branco do arquivo original são mantidas, então os parágrafos continuam separados como no texto.",
        "Arquivos salvos em UTF-8, o padrão atual, e os do Bloco de Notas antigo do Windows (ANSI) são reconhecidos, e os acentos saem certos nos dois casos. Emojis são a exceção: a fonte usada no PDF não tem esses símbolos, e cada um vira um ponto de interrogação.",
      ],
    },
    {
      h: "Privacidade",
      p: [
        "O PDF é criado no próprio navegador. O conteúdo do arquivo de texto, que muitas vezes é uma anotação pessoal ou um registro de trabalho, não é enviado a servidor nenhum.",
      ],
    },
    {
      h: "Antes de converter",
      p: [],
      list: [
        "Texto copiado de sites costuma vir com espaços e linhas em branco a mais. Vale uma revisão rápida no Bloco de Notas antes.",
        "Colunas alinhadas com espaços, como numa tabela feita à mão, podem sair desalinhadas, porque a fonte do PDF tem letras de larguras diferentes.",
        "Quer títulos, negrito ou listas? Escreva num editor como o Word ou o Google Docs, salve em .docx e use Word para PDF.",
        "Precisa enviar junto com outros documentos? Converta primeiro e depois use Juntar PDF.",
      ],
    },
  ],
  "imagens-para-pdf": [
    {
      h: "Fotos de documentos em um único PDF",
      p: [
        "É a situação mais comum: o site pede o documento em PDF, mas você só tem fotos tiradas com o celular. Com esta ferramenta, as fotos da frente e do verso do RG, as páginas de um contrato ou uma sequência de comprovantes viram um PDF só, com uma imagem por página e na ordem que você definir.",
        "Também funciona para montar portfólios, cardápios e apresentações simples a partir de imagens JPG, PNG, WEBP ou HEIC.",
      ],
    },
    {
      h: "Dicas para fotografar documentos",
      p: [],
      list: [
        "Apoie o documento numa superfície escura e lisa: o contraste ajuda a leitura.",
        "Fotografe de cima, com o celular paralelo ao papel, para as letras não ficarem tortas.",
        "Use luz natural e evite o flash, que cria reflexos em plástico e papel brilhante.",
        "Enquadre só o documento, sem sobras de mesa, para que ele ocupe a página inteira do PDF.",
      ],
    },
    {
      h: "Como as páginas são montadas",
      p: [
        "Cada imagem ocupa uma página com margem, sem ser cortada nem esticada. Fotos na horizontal ficam numa página deitada, e a rotação que a câmera grava é respeitada, então fotos de celular não saem de lado. Imagens com transparência ganham fundo branco.",
        "Se o PDF ficar grande demais para enviar, passe pela ferramenta Comprimir PDF. Tudo é feito no navegador e as suas fotos não são enviadas para nenhum servidor.",
      ],
    },
    {
      h: "Quando usar",
      p: [],
      list: [
        "Documentos pessoais pedidos em cadastros, concursos e processos de admissão.",
        "Notas fiscais e recibos para reembolso de despesas.",
        "Trabalhos escolares feitos à mão e fotografados.",
        "Receitas, laudos e pedidos médicos para enviar ao plano de saúde.",
        "Prints de tela ou de conversas, organizados num arquivo só como registro.",
      ],
    },
  ],

  // ------------------------------------------------------------------ Imagens
  "converter-imagem": [
    {
      h: "JPG, PNG ou WEBP: diferenças entre os formatos",
      p: ["Cada formato foi pensado para um tipo de imagem, e escolher bem faz diferença no tamanho e na qualidade:"],
      list: [
        "JPG (ou JPEG): o formato das fotos. Usa compressão com perda, que descarta detalhes que o olho quase não percebe, e gera arquivos pequenos. Não aceita transparência e não é bom para textos e logotipos, que ficam com borrões em volta das letras.",
        "PNG: compressão sem perda. Guarda cada pixel exatamente como está e aceita fundo transparente. É o melhor para logotipos, prints de tela, ilustrações e imagens com texto, mas fotos em PNG ficam bem maiores que em JPG.",
        "WEBP: formato mais recente, criado para a internet. Faz as duas coisas, com ou sem perda e com transparência, e costuma gerar arquivos menores que JPG e PNG com a mesma aparência. Todos os navegadores atuais abrem, mas alguns programas antigos e sites de formulário ainda não aceitam.",
      ],
    },
    {
      h: "Conversões mais comuns",
      p: [
        "WEBP para JPG é a mais procurada: imagens baixadas de sites vêm em WEBP, e muitos formulários e programas não aceitam esse formato. PNG para JPG diminui prints e fotos salvas em PNG. JPG para PNG é útil quando a imagem vai ser editada várias vezes, porque o PNG não perde qualidade a cada novo salvamento.",
        "Converter de JPG para PNG não recupera detalhes que o JPG já perdeu: a imagem fica igual, só que num arquivo maior. E ao converter algo com transparência para JPG, o fundo vira branco.",
      ],
    },
    {
      h: "Várias imagens de uma vez, sem enviar nada",
      p: [
        "Você pode escolher dezenas de imagens e baixar todas convertidas num .zip. A conversão usa o próprio navegador, então as fotos não saem do seu computador ou celular.",
      ],
    },
  ],
  "heic-para-jpg": [
    {
      h: "Por que o iPhone salva fotos em HEIC",
      p: [
        "Desde 2017 o iPhone grava as fotos no formato HEIC (de HEIF, High Efficiency Image Format). Ele usa a mesma tecnologia de compressão dos vídeos HEVC e guarda uma foto com a mesma qualidade de um JPG ocupando mais ou menos metade do espaço. Para quem tem milhares de fotos no celular, a economia é grande.",
        "O problema aparece fora do iPhone. O Windows só abre HEIC com uma extensão instalada, muitos aparelhos Android não mostram a foto, e sites de formulário, lojas e sistemas de RH costumam recusar o arquivo. Converter para JPG resolve, porque o JPG abre em praticamente qualquer lugar.",
      ],
    },
    {
      h: "JPG ou PNG?",
      p: [
        "Escolha JPG na grande maioria dos casos: é o formato das fotos e gera arquivos pequenos. A qualidade padrão de 90% mantém a foto visualmente igual à original. PNG só faz sentido se a imagem for passar por edições, porque guarda os pixels sem perda, mas o arquivo fica várias vezes maior.",
        "A resolução não muda, e a orientação da foto é mantida: uma foto tirada com o celular em pé continua em pé depois da conversão.",
      ],
    },
    {
      h: "Como evitar HEIC daqui para frente",
      p: [
        "No iPhone, vá em Ajustes > Câmera > Formatos e escolha Mais Compatível: as fotos novas passam a ser salvas em JPG, ocupando mais espaço. Outra opção é deixar o HEIC e, em Ajustes > Fotos, marcar Automático em Transferir para Mac ou PC, para o iPhone converter as fotos ao passá-las por cabo.",
        "Aqui a conversão é feita no seu navegador e as fotos não são enviadas a nenhum servidor, o que conta quando são fotos pessoais ou de documentos.",
      ],
    },
  ],
  "comprimir-imagem": [
    {
      h: "Por que fotos de celular pesam tanto",
      p: [
        "Uma câmera de celular atual tira fotos de 12 megapixels ou mais, cerca de 4000 × 3000 pixels, e cada foto ocupa de 2 a 6 MB. Uma tela de computador Full HD mostra 1920 × 1080 pixels, e a do celular, menos ainda. Na prática, a maior parte desses pixels só serve para imprimir em tamanho grande ou para recortes.",
        "Comprimir junta duas coisas: diminuir as dimensões até um tamanho que ainda fica nítido na tela, como 1920 px no lado maior, e salvar de novo com uma qualidade de compressão um pouco menor. Juntas, as duas costumam reduzir a foto de vários MB para algumas centenas de KB sem diferença visível.",
      ],
    },
    {
      h: "Como ajustar para cada uso",
      p: [],
      list: [
        "Formulários com limite de tamanho (concursos, matrículas, cadastros): comece com o padrão e, se o arquivo ainda passar do limite, baixe o tamanho máximo para 1280 ou 800 px.",
        "E-mail e WhatsApp: os padrões (até 1920 px e qualidade 75%) dão fotos leves e nítidas.",
        "Sites e lojas virtuais: imagens leves deixam a página mais rápida, o que também conta pontos no Google. Use até 1920 px para banners e até 1280 px para fotos de produto.",
        "Arquivo pessoal: prefira Manter o tamanho e qualidade alta, para poder imprimir depois.",
      ],
    },
    {
      h: "O que a ferramenta faz com cada formato",
      p: [
        "JPG e WEBP são salvos no mesmo formato. PNG sem transparência vira JPG, que para fotos é bem menor. PNG com fundo transparente vira WEBP, que mantém a transparência. Fotos HEIC do iPhone saem em JPG. Se o resultado ficar maior que o original, a ferramenta mantém o arquivo original e avisa.",
        "A compressão acontece no navegador: as imagens não são enviadas a servidor nenhum.",
      ],
    },
  ],
  "redimensionar-imagem": [
    {
      h: "Pixels, proporção e resolução",
      p: [
        "O tamanho de uma imagem digital é medido em pixels: uma foto de 4000 × 3000 tem 4000 pontos de largura e 3000 de altura. Redimensionar muda esses números. A proporção é a relação entre largura e altura (4:3, 16:9, 1:1). Com Manter proporção marcada, você informa só um dos lados e o outro é calculado para a imagem não ficar achatada ou esticada.",
        "O valor de DPI que aparece em alguns programas só importa na impressão. Para telas, redes sociais e formulários on-line, o que conta são os pixels.",
      ],
    },
    {
      h: "Tamanhos que costumam ser pedidos",
      p: [],
      list: [
        "Publicações em redes sociais: 1080 px de largura é o padrão de várias plataformas.",
        "Foto de perfil: imagens quadradas a partir de 400 × 400 px ficam nítidas na maioria dos sites.",
        "Fundo de tela: use a resolução do monitor, como 1920 × 1080 (Full HD) ou 2560 × 1440.",
        "Formulários e sistemas: siga o que o edital ou o site pede, que muitas vezes é uma largura máxima em pixels.",
        "Porcentagem: 50% deixa a imagem com metade da largura e metade da altura, ou seja, um quarto dos pixels.",
      ],
    },
    {
      h: "Diminuir e aumentar não são a mesma coisa",
      p: [
        "Diminuir uma imagem descarta detalhes que não seriam vistos naquele tamanho, e o resultado fica nítido. Aumentar não cria detalhes: os pixels existentes são esticados e a imagem fica maior, porém mais borrada. Por isso, sempre que possível, parta da imagem original, a maior que você tiver.",
        "A imagem é redimensionada no navegador, no mesmo formato da original, e não é enviada a nenhum servidor.",
      ],
    },
    {
      h: "Redimensionar ou recortar?",
      p: [
        "Redimensionar mantém a imagem inteira e só muda o tamanho. Se o site pede uma proporção diferente da sua foto, como um quadrado a partir de uma foto retangular, redimensionar com Manter proporção desmarcada deixa a imagem achatada ou esticada. Nesse caso, o certo é recortar primeiro, no editor de fotos do celular ou do computador, e depois redimensionar.",
      ],
    },
  ],

  // ------------------------------------------------------------------ Vídeo
  "converter-video": [
    {
      h: "Formato e codec: por que um vídeo não abre",
      p: [
        "Um arquivo de vídeo tem duas camadas. O formato (MP4, MOV, MKV, AVI, WEBM) é a embalagem que guarda imagem, som e legendas. O codec (H.264, HEVC, VP9 e outros) é a forma como a imagem foi comprimida dentro dessa embalagem. Um vídeo pode não abrir porque o aparelho não conhece o formato ou porque não sabe decodificar o codec. É comum com vídeos HEVC do iPhone em computadores com Windows.",
        "O MP4 com vídeo H.264 e áudio AAC é a combinação mais compatível que existe: abre em celulares, computadores, TVs, redes sociais e editores de vídeo. Na dúvida, converta para MP4.",
      ],
    },
    {
      h: "Quando escolher cada saída",
      p: [],
      list: [
        "MP4: para assistir, compartilhar e editar em qualquer aparelho. Se o vídeo original já está em H.264, como muitos MKV e MOV, a conversão só troca a embalagem, sem perder qualidade, e termina em segundos.",
        "WEBM: formato aberto, pensado para a web. Útil para quem publica vídeos em sites próprios.",
        "MP3: guarda só o áudio, para ouvir uma palestra, uma aula ou uma música gravada em vídeo. Para mais opções de áudio, use Extrair áudio de vídeo.",
      ],
    },
    {
      h: "A conversão acontece no seu aparelho",
      p: [
        "Em vez de enviar o vídeo para um servidor, o site usa um conversor que roda dentro do navegador. Na primeira vez ele é baixado (cerca de 10 MB) e depois fica guardado. A vantagem é a privacidade, já que o vídeo nunca sai do seu computador ou celular. Em troca, a velocidade depende do seu aparelho: recodificar um vídeo leva mais ou menos a duração dele num computador comum. Para vídeos grandes, prefira o computador ao celular e deixe a aba aberta até terminar.",
      ],
    },
  ],
  "comprimir-video": [
    {
      h: "O que define o tamanho de um vídeo",
      p: [
        "O tamanho de um vídeo depende de três coisas: duração, resolução e taxa de bits (quantos dados são usados por segundo de vídeo). Celulares gravam em Full HD ou 4K com taxas altas, pensando na qualidade máxima, e um minuto de gravação pode passar de 100 MB. Para assistir no celular ou mandar para alguém, boa parte desses dados não faz diferença.",
        "A compressão recodifica o vídeo em H.264 com uma taxa menor e, se você quiser, numa resolução menor. Reduzir de 4K ou 1080p para 720p é o que mais diminui o arquivo, e numa tela de celular a diferença quase não se nota.",
      ],
    },
    {
      h: "Qual configuração usar",
      p: [],
      list: [
        "WhatsApp e redes sociais: compressão Média em 720p. Vídeo leve e ainda nítido.",
        "E-mail: os anexos costumam ter limite de 20 a 25 MB. Use Forte em 720p ou 480p e prefira trechos curtos.",
        "Guardar com boa qualidade e ocupar menos espaço: compressão Leve, mantendo a resolução.",
        "Vídeos de tela e aulas gravadas: Média ou Forte funcionam bem, porque a imagem muda pouco de um quadro para o outro.",
      ],
    },
    {
      h: "Quanto tempo leva",
      p: [
        "Comprimir exige recodificar cada quadro do vídeo, e isso é feito pelo processador do seu aparelho, dentro do navegador. Num computador comum, leva mais ou menos o tempo do próprio vídeo; num celular, mais. Em troca, o vídeo não é enviado a nenhum servidor e não há fila nem limite de uso. O resultado é um MP4 que abre em qualquer aparelho, e a ferramenta mostra o tamanho antes e depois.",
      ],
    },
    {
      h: "Dicas para acelerar",
      p: [],
      list: [
        "Use o computador para vídeos longos: ele recodifica bem mais rápido que o celular.",
        "Feche outras abas e programas pesados, para sobrar memória e processador.",
        "No celular, deixe o aparelho na tomada e a tela ligada até terminar.",
        "Se você grava muito para enviar por mensagem, ajuste a câmera do celular para 1080p em vez de 4K: os vídeos já saem bem menores.",
      ],
    },
  ],
  "video-para-gif": [
    {
      h: "GIF ou vídeo curto?",
      p: [
        "O GIF é um formato de imagem de 1987 que aceita animação. Ele toca sozinho, em repetição e sem som, em quase qualquer lugar: e-mails, fóruns, documentações, apresentações e aplicativos de mensagem. Por isso continua sendo usado para memes, reações e pequenos tutoriais mostrando um passo a passo na tela.",
        "A desvantagem é o tamanho. O GIF tem no máximo 256 cores por quadro e comprime muito pior que um vídeo, então um trecho de poucos segundos pode pesar vários MB. Para trechos longos ou com muitas cores, um MP4 curto costuma ser melhor.",
      ],
    },
    {
      h: "Como fazer um GIF leve e bonito",
      p: [],
      list: [
        "Use trechos curtos: de 2 a 6 segundos bastam para a maioria das reações e demonstrações.",
        "Largura de 320 ou 480 px fica boa em mensagens e posts. Use 640 px só quando os detalhes importam.",
        "Deixe Mais fluido desmarcado (10 quadros por segundo). Marcado, o GIF usa 15 quadros por segundo e fica mais suave, porém maior.",
        "Cenas com pouco movimento e fundo liso geram arquivos bem menores que cenas agitadas.",
      ],
    },
    {
      h: "Feito no seu navegador",
      p: [
        "O GIF é criado no seu aparelho, com uma paleta de cores calculada para o trecho escolhido, o que deixa as cores mais fiéis. O vídeo não é enviado para nenhum servidor e você vê o resultado antes de baixar.",
      ],
    },
    {
      h: "Onde o GIF funciona melhor",
      p: [],
      list: [
        "Reações e memes em conversas e redes sociais.",
        "Mostrar um passo a passo de um programa ou site em documentações, tutoriais e respostas de suporte.",
        "Apresentações: o PowerPoint e o Google Slides tocam o GIF sozinho, sem botão de play.",
        "E-mails: a maioria dos programas de e-mail não toca vídeo, mas mostra GIF animado, o que ajuda a exibir um produto em movimento numa newsletter.",
      ],
    },
  ],
  "extrair-audio-de-video": [
    {
      h: "Usos mais comuns",
      p: [
        "Extrair o áudio é útil para ouvir aulas, palestras e reuniões gravadas sem precisar deixar a tela ligada, transformar uma apresentação gravada em podcast, guardar a música de um vídeo que você gravou num show ou fazer um toque de celular com um trecho de poucos segundos. O arquivo de áudio é bem menor que o vídeo e toca em qualquer player.",
      ],
    },
    {
      h: "Diferenças entre os formatos de áudio",
      p: [],
      list: [
        "MP3: o mais compatível. Toca em celulares, carros, caixas de som e programas antigos. É a escolha certa quando você não sabe onde o arquivo vai ser ouvido.",
        "M4A (AAC): o padrão da Apple e do áudio da maioria dos vídeos de celular. Quando o vídeo já tem som em AAC, o áudio é copiado como está, sem perda de qualidade e quase na hora.",
        "WAV: áudio sem compressão. Ocupa cerca de 10 MB por minuto, mas é o formato preferido para edição e mixagem.",
        "OGG: formato aberto, com ótima qualidade em arquivos pequenos. Bom para sites e jogos, mas alguns aparelhos da Apple não tocam.",
      ],
    },
    {
      h: "Qualidade, trechos e privacidade",
      p: [
        "No MP3, a taxa de bits define a qualidade: 128 kbps basta para voz, 192 kbps é a escolha para música e 320 kbps é o máximo do formato. Lembre que o áudio extraído não fica melhor que o som original do vídeo, e uma gravação ruim continua ruim em 320 kbps.",
        "Com Extrair só um trecho, você informa o início e o fim em minutos:segundos e recebe apenas aquela parte. A extração acontece no navegador e o vídeo não é enviado para nenhum servidor.",
      ],
    },
  ],

  // ------------------------------------------------------------------ Consultas
  "consulta-cnpj": [
    {
      h: "Para que consultar um CNPJ",
      p: [
        "O CNPJ (Cadastro Nacional da Pessoa Jurídica) identifica cada empresa no Brasil, e os dados básicos do cadastro são públicos. Vale consultar antes de fechar negócio com um fornecedor, pagar um boleto de valor alto, comprar numa loja on-line que você não conhece ou contratar um prestador de serviço. A consulta confirma que a empresa existe, que está ativa e que o nome e o endereço batem com o que foi informado.",
      ],
    },
    {
      h: "Como ler o resultado",
      p: [],
      list: [
        "Razão social e nome fantasia: o nome oficial da empresa e o nome comercial que ela usa.",
        "Situação cadastral: Ativa é a situação normal. Suspensa, Inapta, Baixada ou Nula indicam problemas no cadastro ou que a empresa deixou de existir, e merecem atenção antes de qualquer pagamento.",
        "Data de abertura: empresas abertas há poucos dias vendendo produtos caros a preços muito baixos são um sinal clássico de golpe.",
        "Atividade principal (CNAE): o ramo em que a empresa declarou atuar. Desconfie se ela não tiver relação com o que está sendo vendido.",
        "Endereço, porte e sócios: ajudam a conferir se a empresa é quem diz ser.",
      ],
    },
    {
      h: "O que o número diz",
      p: [
        "Os 8 primeiros caracteres do CNPJ formam a raiz e identificam a empresa. Os 4 seguintes indicam o estabelecimento: 0001 é a matriz, e filiais têm outros números. Os 2 últimos são dígitos verificadores. Desde julho de 2026, novos CNPJs podem ter letras nas 12 primeiras posições, e os números antigos continuam valendo.",
        "Os dados vêm de bases públicas da Receita Federal, e alterações recentes podem demorar alguns dias para aparecer. Se você só precisa saber se o número foi digitado certo, a ferramenta Validar CNPJ resolve sem consulta.",
      ],
    },
  ],
  "consulta-cep": [
    {
      h: "Como o CEP funciona",
      p: [
        "O CEP (Código de Endereçamento Postal) foi criado pelos Correios em 1971 com 5 dígitos e passou a ter 8 dígitos em 1992. Ele vai do geral ao específico: o primeiro dígito indica a região do país, os seguintes refinam até o estado, a cidade e o bairro, e os três últimos (o sufixo) identificam a rua, o trecho de rua ou um endereço especial.",
      ],
      list: [
        "0 e 1: estado de São Paulo (0 para a Grande São Paulo).",
        "2: Rio de Janeiro e Espírito Santo.",
        "3: Minas Gerais.",
        "4: Bahia e Sergipe.",
        "5: Pernambuco, Alagoas, Paraíba e Rio Grande do Norte.",
        "6: Ceará, Piauí, Maranhão e estados do Norte (Pará, Amazonas, Acre, Amapá e Roraima).",
        "7: Distrito Federal, Goiás, Tocantins, Mato Grosso, Mato Grosso do Sul e Rondônia.",
        "8: Paraná e Santa Catarina.",
        "9: Rio Grande do Sul.",
      ],
    },
    {
      h: "Quando a consulta ajuda",
      p: [
        "Preencher um cadastro, conferir o endereço de entrega antes de uma compra, calcular frete ou confirmar o endereço de um cliente são os usos mais comuns. Com o código IBGE da cidade, que aparece no resultado, também dá para preencher sistemas de nota fiscal e de contabilidade, que pedem esse número.",
      ],
    },
    {
      h: "Por que um CEP pode não aparecer",
      p: [
        "Muitas cidades pequenas têm um CEP único para todo o município, e nesse caso o resultado não traz rua nem bairro. Existem ainda CEPs especiais, de grandes usuários como órgãos públicos, empresas e condomínios, e CEPs de caixas postais, que nem sempre constam nas bases públicas. Ruas abertas recentemente também podem demorar a aparecer. Se não encontrar, confira os 8 dígitos e, em último caso, consulte o próprio site dos Correios.",
      ],
    },
  ],
  "consulta-ip": [
    {
      h: "O que é um endereço IP",
      p: [
        "Todo aparelho conectado à internet usa um endereço IP para enviar e receber dados, como um endereço postal. O IP público é o que os sites enxergam quando você acessa, normalmente o do seu roteador ou da operadora de celular, e todos os aparelhos da sua casa costumam sair pelo mesmo IP público.",
        "Existem duas versões. O IPv4 tem o formato 177.45.123.10 e permite cerca de 4 bilhões de endereços, que já acabaram. O IPv6, como 2804:14c:65a1::1, tem endereços de sobra e está cada vez mais presente nas operadoras brasileiras. Seu aparelho pode usar os dois ao mesmo tempo.",
      ],
    },
    {
      h: "Por que a localização é aproximada",
      p: [
        "A geolocalização por IP não usa GPS. Ela vem de bases que relacionam faixas de IP aos provedores e às regiões onde eles operam. Normalmente acerta o país e o estado, mas a cidade pode ser a da central do provedor, a dezenas ou centenas de quilômetros. Por isso um site pode achar que você está em outra cidade, e ninguém descobre o seu endereço só pelo IP.",
        "Muitas operadoras compartilham um mesmo IP público entre vários clientes (o chamado CGNAT). Nesse caso o resultado mostra o provedor, mas não diferencia você dos vizinhos.",
      ],
    },
    {
      h: "IPs que não têm localização",
      p: [
        "Endereços como 192.168.x.x, 10.x.x.x e de 172.16.x.x a 172.31.x.x são de redes internas: o roteador os distribui aos aparelhos da casa ou da empresa, e eles se repetem em milhões de redes. A faixa 100.64.x.x a 100.127.x.x é usada pelas operadoras no CGNAT. Nenhum desses endereços aparece na internet, então não há localização pública para mostrar.",
      ],
    },
    {
      h: "Quando é útil saber o seu IP",
      p: [],
      list: [
        "Configurar acesso remoto a um computador, câmera ou servidor.",
        "Liberar o seu IP num sistema que só aceita acessos de endereços autorizados.",
        "Passar a informação para o suporte técnico do provedor ou de um sistema.",
        "Conferir se a VPN está funcionando: com ela ligada, o IP e a localização devem mudar.",
        "Investigar um acesso suspeito: serviços de e-mail e redes sociais mostram o IP dos últimos logins, e a consulta indica de qual provedor e região ele veio.",
      ],
    },
  ],
  "tabela-fipe": [
    {
      h: "O que é a Tabela FIPE",
      p: [
        "A Tabela FIPE é publicada todo mês pela Fundação Instituto de Pesquisas Econômicas, ligada à USP. Ela traz o preço médio de carros, motos e caminhões no mercado brasileiro, calculado a partir de anúncios de venda de todo o país. Cada versão de veículo tem um código FIPE e um preço para cada ano-modelo.",
        "Ela não é um preço tabelado: ninguém é obrigado a vender ou comprar pelo valor FIPE. Ela é uma referência neutra, aceita por todos os lados de uma negociação.",
      ],
    },
    {
      h: "Para que ela é usada",
      p: [],
      list: [
        "Seguros: é a referência mais comum para a indenização em caso de perda total ou roubo, conforme o percentual da FIPE definido na apólice.",
        "Compra e venda de usados: ponto de partida para negociar o preço, tanto entre particulares quanto em lojas.",
        "Financiamentos e consórcios: bancos usam a tabela para avaliar o veículo dado como garantia.",
        "IPVA: vários estados se baseiam em pesquisas de preço como a FIPE para definir o valor venal sobre o qual o imposto é calculado.",
      ],
    },
    {
      h: "Dicas para consultar certo",
      p: [
        "Procure pelo ano-modelo, não pelo ano de fabricação: um carro fabricado em 2025 pode ser modelo 2026, e é o ano-modelo que aparece no documento e na tabela. Escolha a versão exata (motor, câmbio, acabamento), porque versões do mesmo modelo podem ter preços bem diferentes.",
        "O valor real de um veículo usado depende de quilometragem, estado de conservação, histórico de batidas, cor, opcionais e região. Carros bem cuidados e com pouca rodagem costumam ser negociados acima da FIPE, e os que precisam de reparos, abaixo.",
      ],
    },
    {
      h: "O código FIPE",
      p: [
        "Cada versão de veículo na tabela tem um código FIPE, no formato 000000-0. Ele identifica o modelo sem ambiguidade, o que ajuda quando nomes parecidos confundem, e é pedido em cotações de seguro, avaliações e alguns financiamentos. Anote o código junto com o valor quando for negociar ou fazer uma cotação.",
      ],
    },
  ],
  "feriados-nacionais": [
    {
      h: "Os feriados nacionais do Brasil",
      p: [
        "Os feriados nacionais são definidos por lei federal. Alguns têm data fixa: Confraternização Universal (1º de janeiro), Tiradentes (21 de abril), Dia do Trabalho (1º de maio), Independência (7 de setembro), Nossa Senhora Aparecida (12 de outubro), Finados (2 de novembro), Proclamação da República (15 de novembro), Dia Nacional de Zumbi e da Consciência Negra (20 de novembro, feriado nacional desde 2024) e Natal (25 de dezembro).",
        "Outras datas mudam todo ano porque dependem da Páscoa: a Sexta-feira Santa cai dois dias antes do domingo de Páscoa, o Carnaval 47 dias antes e Corpus Christi 60 dias depois. A ferramenta calcula essas datas para qualquer ano.",
      ],
    },
    {
      h: "Feriado, ponto facultativo e folga",
      p: [
        "No feriado, quem trabalha com carteira assinada tem direito a folga remunerada. Se precisar trabalhar, recebe em dobro ou ganha outro dia de folga, salvo regras específicas da convenção coletiva da categoria.",
        "Ponto facultativo, como Carnaval, Quarta-feira de Cinzas até as 14h e Corpus Christi, é uma folga definida pelo governo para os servidores públicos federais. Empresas privadas decidem se liberam ou não os funcionários. Estados e municípios podem transformar essas datas em feriado por lei local, como acontece com o Carnaval no Rio de Janeiro e Corpus Christi em várias cidades.",
      ],
    },
    {
      h: "Como planejar os feriadões",
      p: [
        "Quando o feriado cai na segunda ou na sexta, o fim de semana já fica com três dias: a ferramenta marca esses casos como Feriadão. Se cai na terça ou na quinta, uma folga no dia do meio, a chamada ponte ou emenda, forma quatro dias seguidos: é o Dá para emendar. Olhar o calendário com antecedência ajuda a marcar férias, viagens e prazos de entrega aproveitando essas datas.",
        "Feriados estaduais e municipais, como 9 de julho em São Paulo ou o aniversário de cada cidade, não estão na lista. Consulte o calendário oficial do seu estado e da sua prefeitura.",
      ],
    },
  ],

  // ------------------------------------------------------------------ Validadores e geradores
  "validar-cpf": [
    {
      h: "Como funciona o dígito verificador",
      p: [
        "O CPF tem 11 dígitos: os 9 primeiros formam o número-base e os 2 últimos são dígitos verificadores, calculados a partir dos anteriores. Cada um dos 9 dígitos é multiplicado por um peso (de 10 a 2), os resultados são somados, e o resto da divisão dessa soma por 11 define o primeiro verificador. O segundo é calculado do mesmo jeito, incluindo o primeiro verificador na conta.",
        "Esse sistema detecta quase todos os erros de digitação, como um número trocado ou dois dígitos invertidos. Por isso sistemas de cadastro validam o CPF antes de salvar.",
      ],
    },
    {
      h: "O que a validação diz, e o que não diz",
      p: [
        "Um CPF válido é um número que passa na conta dos verificadores. Isso não garante que o CPF exista, que esteja regular na Receita Federal ou que pertença a quem o informou. Para conferir a situação cadastral, use o serviço oficial da Receita Federal, que pede também a data de nascimento.",
        "Sequências repetidas, como 111.111.111-11, passam na conta mas não são CPFs reais, e a ferramenta as recusa.",
      ],
    },
    {
      h: "O nono dígito indica a região",
      p: ["O último dígito do número-base, antes do traço, mostra o estado onde o CPF foi emitido:"],
      list: [
        "1: DF, GO, MS, MT e TO",
        "2: AC, AM, AP, PA, RO e RR",
        "3: CE, MA e PI",
        "4: AL, PB, PE e RN",
        "5: BA e SE",
        "6: MG",
        "7: ES e RJ",
        "8: SP",
        "9: PR e SC",
        "0: RS",
      ],
    },
    {
      h: "Quando validar um CPF",
      p: [
        "Desde 2023 o CPF é o número único de identificação do cidadão nos documentos públicos (Lei 14.534/2023), e quase todo cadastro pede esse número: lojas virtuais, bancos, planos de saúde, escolas e emissão de nota fiscal. Validar na hora do preenchimento evita retrabalho, como notas fiscais emitidas com erro, boletos recusados e cadastros duplicados.",
        "Para quem trabalha com planilhas de clientes ou de funcionários, conferir os CPFs antes de importar para um sistema também evita erros de digitação.",
      ],
    },
  ],
  "validar-cnpj": [
    {
      h: "A estrutura do CNPJ",
      p: [
        "O CNPJ tem 14 posições no formato 00.000.000/0000-00. As 8 primeiras formam a raiz, que identifica a empresa. As 4 seguintes indicam o estabelecimento: 0001 costuma ser a matriz, e cada filial recebe outro número com a mesma raiz. As 2 últimas são dígitos verificadores, calculados a partir das 12 anteriores com pesos e o resto da divisão por 11.",
        "Os verificadores existem para pegar erros de digitação. Um número trocado ou dois dígitos invertidos quase sempre geram um CNPJ inválido, e o erro aparece antes de chegar a uma nota fiscal ou a um contrato.",
      ],
    },
    {
      h: "O novo CNPJ alfanumérico",
      p: [
        "Os números de CNPJ estavam acabando, por isso desde julho de 2026 a Receita Federal emite CNPJs com letras e números nas 12 primeiras posições, como 12.ABC.345/01DE-35. Os dois dígitos verificadores continuam sendo números, e na conta cada letra vale o seu código na tabela ASCII menos 48 (A vale 17, B vale 18 e assim por diante).",
        "Os CNPJs já existentes não mudam, e os dois formatos vão conviver. Sistemas que aceitam só números no campo de CNPJ precisam ser atualizados. Esta ferramenta já valida os dois formatos.",
      ],
    },
    {
      h: "Validar não é consultar",
      p: [
        "A validação só confere a matemática do número, feita no seu navegador e sem enviar o CNPJ para lugar nenhum. Ela não diz se a empresa existe ou está ativa. Para ver razão social, endereço e situação cadastral, use a Consulta CNPJ.",
      ],
    },
    {
      h: "Onde a validação ajuda",
      p: [],
      list: [
        "Emitir nota fiscal sem o risco de rejeição por CNPJ digitado errado.",
        "Cadastrar fornecedores e clientes numa planilha ou num sistema de gestão.",
        "Conferir o CNPJ de um contrato, de uma proposta ou de um boleto antes de assinar ou pagar.",
        "Testar sistemas que precisam aceitar o novo formato com letras.",
      ],
    },
  ],
  "gerador-de-pessoas": [
    {
      h: "Por que usar dados fictícios em testes",
      p: [
        "Quem desenvolve sistemas, testa formulários ou prepara treinamentos precisa de dados com cara de reais: nomes brasileiros, CPFs que passam na validação, e-mails e datas de nascimento coerentes. Usar dados de pessoas de verdade para isso é arriscado: bancos de teste costumam ser menos protegidos, e a LGPD (Lei 13.709/2018) exige cuidado com qualquer dado pessoal, inclusive em ambientes de desenvolvimento.",
        "Dados fictícios resolvem: são realistas o bastante para exercitar validações, máscaras e relatórios, e não expõem ninguém.",
      ],
    },
    {
      h: "Bons usos",
      p: [],
      list: [
        "Preencher bancos de dados de desenvolvimento e homologação.",
        "Testar validação de CPF, CNPJ e e-mail em formulários.",
        "Montar telas de demonstração, protótipos e prints para documentação sem dados reais.",
        "Gerar exemplos para aulas de programação e de banco de dados.",
        "Exportar em JSON para alimentar testes automatizados.",
      ],
    },
    {
      h: "Limites importantes",
      p: [
        "Os CPFs e CNPJs gerados são matematicamente válidos, mas por acaso podem coincidir com o número de uma pessoa ou empresa real. Por isso nunca use esses dados em cadastros de verdade, compras, contratos ou para se passar por outra pessoa, o que pode configurar crime de falsa identidade. Eles servem só para testes.",
      ],
    },
    {
      h: "Dicas para testes mais completos",
      p: [],
      list: [
        "Teste também entradas erradas: um CPF com um dígito trocado, um e-mail sem @ ou uma data de nascimento no futuro devem ser recusados pelo sistema.",
        "Confira nomes com acento, cedilha, apóstrofo e sobrenomes compostos, muito comuns no Brasil, para ver se o sistema grava e mostra tudo certo.",
        "Clique em Gerar dados várias vezes para montar uma massa de testes variada, e confira listagens, buscas e ordenação.",
        "Guarde o JSON gerado junto com os testes automatizados, para que toda a equipe use os mesmos dados.",
      ],
    },
  ],
  "gerador-qr-code": [
    {
      h: "Como um QR Code funciona",
      p: [
        "O QR Code foi criado em 1994 no Japão para rastrear peças na indústria automotiva e hoje está em cardápios, embalagens, cartões de visita e pagamentos. Os quadradinhos guardam o texto diretamente na imagem, e a câmera do celular lê esse conteúdo sem depender de nenhum site. Por isso um QR Code estático, como os gerados aqui, nunca expira.",
        "Parte dos quadrados é redundância: o código continua legível mesmo com cerca de 15% da área suja ou danificada. É isso que permite ler um QR Code amassado ou impresso com pouca tinta.",
      ],
    },
    {
      h: "Usos comuns",
      p: [],
      list: [
        "Cardápio digital na mesa de restaurantes e lanchonetes.",
        "Link para o perfil da loja, o site ou o WhatsApp em panfletos e embalagens.",
        "Senha do Wi-Fi para visitantes e clientes, num papel na recepção.",
        "Link para formulários de inscrição, avaliação ou pesquisa.",
        "Cartões de visita com o link de contato.",
      ],
    },
    {
      h: "Dicas para imprimir e funcionar sempre",
      p: [
        "Quanto mais longo o texto, mais denso fica o código. Links curtos geram QR Codes com quadrados maiores, mais fáceis de ler de longe. Mantenha o código escuro sobre fundo claro e deixe uma margem livre em volta, porque a câmera precisa dela para achar o código. Na impressão, o tamanho pequeno (5 cm) serve para mesas, balcões e embalagens. Para cartazes lidos a alguns metros, use o grande.",
        "Antes de imprimir em quantidade, teste com mais de um celular. Para gráficas, baixe em SVG, que fica nítido em qualquer tamanho.",
      ],
    },
    {
      h: "Erros comuns",
      p: [],
      list: [
        "Link com erro de digitação: o QR Code funciona, mas leva para lugar nenhum. Teste sempre antes de imprimir.",
        "Link que vai mudar: o conteúdo do QR Code estático não pode ser alterado depois. Use um endereço que você controla e que vai continuar no ar.",
        "Pouco contraste: cores claras sobre fundo claro, ou código claro em fundo escuro, confundem muitos leitores.",
        "Superfícies brilhantes ou curvas: reflexo de plástico, vidro e latas atrapalha a câmera. Prefira papel fosco.",
      ],
    },
  ],
  "gerador-codigo-de-barras": [
    {
      h: "Qual formato de código de barras usar",
      p: ["Cada padrão foi criado para um uso, e os leitores esperam o formato certo em cada situação:"],
      list: [
        "EAN-13: o código dos produtos no varejo, com 13 dígitos. Produtos registrados no Brasil começam com 789 ou 790.",
        "EAN-8: versão curta, para embalagens pequenas onde o EAN-13 não cabe.",
        "UPC-A: o padrão de 12 dígitos dos Estados Unidos e do Canadá.",
        "Code 128: aceita letras, números e símbolos num código compacto. Muito usado em logística, etiquetas de envio e controle interno.",
        "Code 39: letras maiúsculas, números e alguns símbolos. Comum em crachás, patrimônio e indústria.",
        "ITF e ITF-14: só números, em pares. O ITF-14 identifica caixas de transporte com várias unidades de um produto.",
      ],
    },
    {
      h: "Para vender no varejo, registre o código",
      p: [
        "Supermercados e marketplaces exigem um código EAN oficial, registrado na GS1 Brasil, a entidade que administra a numeração no país. O número inclui o prefixo da sua empresa e garante que nenhum outro produto no mundo tenha o mesmo código. Inventar um EAN pode gerar conflito com o produto de outra empresa e a recusa pelo lojista.",
        "Para uso interno, como estoque, patrimônio, etiquetas de prateleira e controle de documentos, não é preciso registro. Code 128 é a opção mais prática.",
      ],
    },
    {
      h: "Dicas de impressão",
      p: [
        "Imprima em preto sobre fundo branco, sem esticar a imagem só na largura, e deixe uma margem livre dos dois lados das barras. Impressoras térmicas de etiqueta dão o melhor resultado. Antes de imprimir um lote, teste a leitura com o leitor ou o aplicativo que será usado de verdade. Para gráficas e etiquetas grandes, baixe em SVG.",
      ],
    },
  ],

  // ------------------------------------------------------------------ Trabalho e salário
  "calculadora-salario-liquido": [
    {
      h: "Do salário bruto ao líquido",
      p: [
        "O salário bruto é o valor registrado na carteira. O líquido é o que cai na conta depois dos descontos, e a diferença entre os dois costuma surpreender quem começa num emprego novo. Os descontos obrigatórios são dois: o INSS, a contribuição para a Previdência, e o Imposto de Renda retido na fonte. Dependendo do caso, entram também vale-transporte, pensão alimentícia, plano de saúde, contribuição sindical autorizada e outros descontos combinados com a empresa.",
      ],
    },
    {
      h: "A ordem dos cálculos",
      p: [],
      list: [
        "Primeiro o INSS, por faixas progressivas: cada alíquota vale só para a parte do salário dentro da faixa, até o teto. Por isso a alíquota efetiva fica sempre abaixo da alíquota da última faixa.",
        "Depois a base do Imposto de Renda: salário bruto menos INSS, dependentes e pensão alimentícia, ou menos o desconto simplificado, se for mais vantajoso. A calculadora escolhe a melhor opção sozinha.",
        "Em seguida o Imposto de Renda pela tabela mensal. Desde 2026, quem ganha até R$ 5.000 por mês fica isento, e há uma redução gradual até R$ 7.350.",
        "Por fim os demais descontos: o vale-transporte pode descontar até 6% do salário bruto (se a passagem custar menos, desconta-se só o valor dela), além dos outros que você informar.",
      ],
    },
    {
      h: "O que não sai do seu salário",
      p: [
        "O FGTS não é desconto: a empresa deposita 8% do salário bruto numa conta em seu nome, além do salário. Vale conferir pelo aplicativo do FGTS se os depósitos estão sendo feitos. Benefícios como vale-refeição e vale-alimentação também não entram no cálculo, a não ser que haja desconto de participação no contracheque.",
        "O resultado é uma estimativa com as tabelas oficiais de 2026. Horas extras, adicionais noturno e de insalubridade, faltas e regras da convenção coletiva mudam o valor final, e o contracheque é a referência definitiva.",
      ],
    },
  ],
  "calculadora-rescisao": [
    {
      h: "O que entra em cada tipo de saída",
      p: ["As verbas da rescisão dependem de quem tomou a decisão e por quê:"],
      list: [
        "Demissão sem justa causa: saldo de salário, aviso prévio, 13º proporcional, férias vencidas e proporcionais com 1/3, multa de 40% sobre o FGTS, saque do FGTS e, cumpridos os requisitos, seguro-desemprego.",
        "Pedido de demissão: saldo de salário, 13º proporcional e férias vencidas e proporcionais com 1/3. Sem multa, sem saque do FGTS e sem seguro-desemprego. Se o funcionário não cumprir o aviso, a empresa pode descontar o valor dele.",
        "Acordo (art. 484-A da CLT): metade do aviso prévio indenizado, multa de 20% do FGTS, saque de 80% do saldo e as demais verbas integrais. Não dá direito a seguro-desemprego.",
        "Justa causa: só saldo de salário e férias vencidas com 1/3. Não há aviso, 13º e férias proporcionais, multa nem saque do FGTS.",
      ],
    },
    {
      h: "Aviso prévio e como ele conta",
      p: [
        "Na demissão sem justa causa, o aviso é de 30 dias mais 3 por ano completo de empresa, até 90 dias. Ele pode ser trabalhado, com direito a sair 2 horas mais cedo por dia ou faltar 7 dias corridos, ou indenizado, quando a empresa paga sem que você trabalhe. Mesmo indenizado, o aviso conta como tempo de serviço: os dias são somados ao contrato e aumentam o 13º e as férias proporcionais.",
        "Quem optou pelo saque-aniversário do FGTS e é demitido recebe a multa de 40%, mas não pode sacar o saldo da conta.",
      ],
    },
    {
      h: "Prazos e conferência",
      p: [
        "A empresa tem até 10 dias depois do fim do contrato para pagar a rescisão e entregar os documentos, qualquer que seja o tipo de aviso. Se atrasar, deve uma multa equivalente a um salário. Confira o termo de rescisão verba por verba e compare com a simulação. Se houver diferença, peça explicação ao RH antes de assinar.",
        "A calculadora usa as regras gerais da CLT. Médias de horas extras e comissões, adicionais, faltas e cláusulas da convenção coletiva podem mudar os valores, e em caso de dúvida vale procurar o sindicato da categoria ou um advogado trabalhista.",
      ],
    },
  ],
  "calculadora-ferias": [
    {
      h: "Como o direito às férias é formado",
      p: [
        "A cada 12 meses de trabalho (o período aquisitivo), o trabalhador com carteira assinada ganha direito a 30 dias de férias. A empresa tem os 12 meses seguintes (o período concessivo) para concedê-las, e quem escolhe a data é o empregador, de preferência combinando com o funcionário. Se as férias não forem dadas nesse prazo, a empresa paga o valor em dobro.",
        "Faltas sem justificativa no período aquisitivo reduzem os dias de férias:",
      ],
      list: [
        "Até 5 faltas: 30 dias.",
        "De 6 a 14 faltas: 24 dias.",
        "De 15 a 23 faltas: 18 dias.",
        "De 24 a 32 faltas: 12 dias.",
        "Mais de 32 faltas: perde o direito naquele período.",
      ],
    },
    {
      h: "O valor das férias",
      p: [
        "Nas férias você recebe o salário dos dias de descanso mais 1/3 desse valor, garantido pela Constituição. Sobre esse total são descontados INSS e Imposto de Renda. O pagamento deve sair até 2 dias antes do início das férias. Como o dinheiro chega adiantado, o salário do mês seguinte vem menor: é um engano comum achar que houve desconto a mais.",
        "Vender férias (o abono pecuniário) permite trocar até 1/3 dos dias, ou seja 10 de 30, por dinheiro. O abono e o terço sobre ele não têm desconto de INSS nem de Imposto de Renda. O pedido precisa ser feito até 15 dias antes do fim do período aquisitivo.",
      ],
    },
    {
      h: "Dividir as férias",
      p: [
        "Desde a reforma trabalhista de 2017, as férias podem ser divididas em até 3 períodos, se o funcionário concordar: um deles com pelo menos 14 dias corridos e os outros com pelo menos 5. As férias também não podem começar nos 2 dias antes de um feriado ou do descanso semanal.",
        "A calculadora usa as tabelas de INSS e IR de 2026. Médias de horas extras, adicionais e comissões entram no valor das férias e podem aumentar o resultado.",
      ],
    },
  ],
  "calculadora-decimo-terceiro": [
    {
      h: "Quem tem direito e como é calculado",
      p: [
        "O 13º salário, ou gratificação natalina, é pago a quem trabalha com carteira assinada, a aposentados e pensionistas do INSS e a servidores públicos. O valor cheio é igual ao salário de dezembro para quem trabalhou o ano todo. Quem entrou ou saiu no meio do ano recebe o proporcional: 1/12 do salário por mês trabalhado, contando como mês inteiro aquele em que trabalhou 15 dias ou mais.",
        "Horas extras, adicional noturno, comissões e outras variáveis habituais entram pela média do ano e aumentam o 13º.",
      ],
    },
    {
      h: "Por que são duas parcelas diferentes",
      p: [
        "A 1ª parcela é paga até 30 de novembro e corresponde à metade do 13º, sem nenhum desconto. Quem quiser pode receber a 1ª parcela junto com as férias, desde que peça à empresa em janeiro. A 2ª parcela sai até 20 de dezembro e é a metade restante menos o INSS e o Imposto de Renda calculados sobre o 13º inteiro. Por isso a 2ª parcela é sempre menor.",
        "O Imposto de Renda do 13º é calculado separado do salário de dezembro (a chamada tributação exclusiva), então receber o 13º não faz o seu salário mudar de faixa.",
      ],
    },
    {
      h: "Como aproveitar o 13º",
      p: [
        "Por chegar no fim do ano, o 13º costuma ir para presentes e festas, mas também é uma boa chance de quitar dívidas com juros altos, como cartão de crédito e cheque especial, montar uma reserva de emergência ou se preparar para as despesas de janeiro, como IPVA, IPTU e material escolar. Saber o valor líquido com antecedência ajuda a planejar.",
      ],
    },
    {
      h: "Exemplo de cálculo",
      p: [
        "Quem ganha R$ 3.000 e trabalhou 8 meses no ano tem direito a 8/12 do salário, ou seja R$ 2.000 de 13º bruto. A 1ª parcela é a metade, R$ 1.000, sem descontos. Sobre os R$ 2.000 incide INSS de R$ 155,69, e não há Imposto de Renda, porque o valor fica abaixo do limite de isenção. A 2ª parcela é R$ 1.000 menos R$ 155,69, ou seja R$ 844,31, e o 13º líquido total fica em R$ 1.844,31.",
      ],
    },
  ],
  "calculadora-dias-uteis": [
    {
      h: "O que conta como dia útil",
      p: [
        "Na maior parte dos usos, dia útil é qualquer dia de segunda a sexta que não seja feriado. Para bancos, contratos, prazos processuais e entregas, sábados, domingos e feriados ficam de fora. Em alguns contextos, como o comércio e certos prazos trabalhistas, o sábado conta como dia útil, e por isso a calculadora tem a opção de incluí-lo.",
        "O Carnaval e o Corpus Christi são pontos facultativos nacionais, não feriados. Muitas empresas e cidades param nessas datas, e você escolhe se elas devem ser descontadas.",
      ],
    },
    {
      h: "Usos mais comuns",
      p: [],
      list: [
        "Prazos processuais: desde o Código de Processo Civil de 2015, os prazos em dias são contados só em dias úteis, sem o dia do início e com o dia do vencimento.",
        "Entregas e logística: lojas informam prazos como 5 a 10 dias úteis depois da confirmação do pagamento.",
        "Bancos e boletos: compensações e transferências agendadas seguem dias úteis, e um boleto que vence em fim de semana ou feriado pode ser pago no dia útil seguinte sem multa.",
        "Folha de pagamento: o salário deve ser pago até o 5º dia útil do mês seguinte, e o vale-transporte é calculado pelos dias úteis trabalhados.",
        "Contratos e propostas: prazos de validade, de resposta e de entrega.",
      ],
    },
    {
      h: "Contar ou somar dias úteis",
      p: [
        "Contar dias úteis responde quantos dias úteis existem entre duas datas, incluindo as duas pontas. Somar dias úteis responde qual é a data depois de N dias úteis, com a contagem começando no dia seguinte à data inicial, como nos prazos. Feriados estaduais e municipais não entram na conta e precisam ser descontados à parte. Em prazos judiciais, confira também o calendário do tribunal, que pode ter suspensões próprias.",
      ],
    },
  ],

  // ------------------------------------------------------------------ Dinheiro
  "gerador-pix-qr-code": [
    {
      h: "QR Code Pix estático: para que serve",
      p: [
        "O Pix, lançado pelo Banco Central em 2020, aceita dois tipos de QR Code. O dinâmico é gerado pelo sistema do banco para uma cobrança específica e costuma valer por pouco tempo. O estático, como o gerado aqui, é fixo: aponta sempre para a sua chave e pode ser impresso e usado quantas vezes quiser. É o tipo ideal para o balcão de uma loja, uma feira, um food truck, a mesa de um restaurante, rifas e vaquinhas.",
        "Sem valor definido, quem paga digita o valor no aplicativo. Com valor, o pagamento já chega preenchido, o que é prático para produtos de preço fixo ou para cobrar uma conta específica.",
      ],
    },
    {
      h: "Pix copia e cola",
      p: [
        "O código copia e cola é o mesmo conteúdo do QR Code em forma de texto. Ele serve para quem vai pagar pelo próprio celular, onde não dá para escanear a tela: você manda o código por WhatsApp ou e-mail, a pessoa copia e cola na área Pix do banco e confere os dados antes de pagar.",
      ],
    },
    {
      h: "Segurança",
      p: [
        "O QR Code só contém a sua chave, o nome, a cidade e, se houver, o valor e a mensagem. Ele não dá acesso à sua conta, e o dinheiro vai direto do banco de quem paga para o seu, sem passar por este site. O código é montado no seu navegador.",
        "Antes de imprimir, faça um pagamento de teste com valor baixo para confirmar que a chave está certa. Em lugares públicos, confira de vez em quando se ninguém colou outro QR Code por cima do seu, um golpe conhecido. E lembre quem paga de conferir o nome do recebedor no app antes de confirmar.",
      ],
    },
  ],
  "conversor-de-moedas": [
    {
      h: "Cotação comercial, turismo e o que você paga de verdade",
      p: [
        "A cotação comercial é a usada entre bancos e empresas em grandes operações, a que aparece no noticiário. A cotação turismo vale para quem compra moeda em espécie numa casa de câmbio e é mais alta, porque inclui transporte, armazenamento e segurança do dinheiro físico. Esta ferramenta mostra a cotação comercial, que é a referência para comparar.",
        "Na prática, o valor final de uma compra em moeda estrangeira inclui o spread (a margem do banco ou da casa de câmbio sobre a cotação) e impostos como o IOF. Para comparar ofertas, peça o VET (Valor Efetivo Total), que reúne cotação, tarifas e impostos num número só. Os bancos são obrigados a informá-lo nas operações de câmbio.",
      ],
    },
    {
      h: "Usos práticos",
      p: [],
      list: [
        "Planejar o orçamento de uma viagem e ver quanto custam hotel, passeios e refeições em reais.",
        "Conferir o preço de uma compra em site internacional antes de pagar.",
        "Converter salários, propostas de trabalho ou cobranças em dólar ou euro.",
        "Acompanhar a cotação antes de comprar moeda ou recarregar um cartão de viagem.",
      ],
    },
    {
      h: "De onde vem a cotação",
      p: [
        "A conversão usa a cotação comercial mais recente da AwesomeAPI. Quando ela não responde, usa a taxa de referência publicada pelo Banco Central Europeu (via Frankfurter), atualizada uma vez por dia útil. A fonte usada aparece no resultado. Como as cotações mudam ao longo do dia, use o resultado como referência, e não como o valor exato que um banco vai cobrar.",
      ],
    },
    {
      h: "Dicas para gastar menos com câmbio",
      p: [],
      list: [
        "Compare o VET de bancos, corretoras e casas de câmbio, e não só a cotação anunciada.",
        "Casas de câmbio em aeroportos costumam ter cotações piores: se puder, troque antes.",
        "Pagando com cartão no exterior, quando a maquininha oferecer cobrar em reais ou na moeda local, escolha a moeda local. A conversão feita na hora pelo estabelecimento costuma ter taxa pior.",
        "Contas e cartões internacionais de bancos digitais costumam ter spread menor que o cartão de crédito tradicional.",
        "Comprar a moeda aos poucos, ao longo das semanas antes da viagem, dilui o risco de pegar uma alta do dólar.",
      ],
    },
  ],
  "numero-por-extenso": [
    {
      h: "Por que escrever valores por extenso",
      p: [
        "Em cheques, recibos, contratos, notas promissórias e documentos jurídicos, o valor é escrito em algarismos e por extenso. O extenso dificulta fraudes, porque é muito mais difícil acrescentar um zero a um texto do que a um número, e serve para resolver dúvidas: se os dois forem diferentes num cheque, vale o valor por extenso.",
      ],
    },
    {
      h: "Regras do português para números por extenso",
      p: [],
      list: [
        "O “e” liga centenas, dezenas e unidades: cento e vinte e três.",
        "Entre o milhar e a centena, o “e” só aparece quando a centena é redonda ou menor que cem: mil e duzentos, mil e cinco, mas mil duzentos e trinta.",
        "Mil não leva “um” antes: mil reais, e não “um mil reais”.",
        "Cem é só para o número exato. Daí em diante é cento: cem reais, cento e um reais.",
        "Milhões e bilhões redondos pedem “de” antes da moeda: um milhão de reais, dois bilhões de reais.",
        "Os centavos vêm depois de “e”: dez reais e cinquenta centavos. Sem reais, fica só cinquenta centavos.",
      ],
    },
    {
      h: "Dicas para cheques e contratos",
      p: [
        "No cheque, comece o extenso bem no início da linha e preencha o espaço que sobrar com um traço, para ninguém acrescentar palavras. Nos contratos, o padrão mais usado é o valor em algarismos seguido do extenso entre parênteses, como R$ 1.250,00 (mil duzentos e cinquenta reais). A opção de cópia no formato de contrato já monta o texto assim.",
        "A ferramenta escreve valores até 999 trilhões de reais, com centavos, e funciona no seu navegador, sem enviar nada.",
      ],
    },
    {
      h: "Exemplos",
      p: [],
      list: [
        "R$ 1.000,00: mil reais.",
        "R$ 1.200,00: mil e duzentos reais.",
        "R$ 1.250,00: mil duzentos e cinquenta reais.",
        "R$ 2.345,67: dois mil trezentos e quarenta e cinco reais e sessenta e sete centavos.",
        "R$ 1.000.000,00: um milhão de reais.",
        "R$ 2.500.000,00: dois milhões e quinhentos mil reais.",
      ],
    },
  ],
};
