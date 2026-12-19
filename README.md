# DailyToolsHub

DailyToolsHub é uma plataforma de utilidades online que oferece:
- PDF e Word no navegador: juntar, dividir e comprimir PDF; PDF para Word, Word para PDF, TXT e imagens para PDF
- Download de vídeos (YouTube, Instagram, TikTok e outros sites suportados pelo yt-dlp) ou só o áudio
- Imagens no navegador: converter (JPG, PNG, WEBP), comprimir e redimensionar, uma ou várias de uma vez (download em .zip); HEIC do iPhone para JPG
- Vídeo no navegador: converter (MP4, WEBM, MP3), comprimir e transformar em GIF, sem enviar o arquivo
- Calculadoras trabalhistas (salário líquido, rescisão, férias, 13º) e de dias úteis, no navegador
- Gerador de QR Code e de QR Code Pix (com download e impressão)
- Consultas via API Invertexto (CNPJ, CEP, IP, Tabela FIPE com preços, gerador de dados fictícios)
- Feriados nacionais e valor por extenso calculados no navegador
- Interface moderna, responsiva e intuitiva

## Arquitetura

- **Frontend:** React + Vite + TypeScript + Tailwind CSS (pasta `client/`)
- **Backend:**
  - Flask (download de vídeos com yt-dlp; as conversões de arquivo rodam no navegador)
  - Django (utilidades e integração com API Invertexto)

## Estrutura de Pastas

```
DailyToolsHub/
  backend/
    django_app/         # Aplicação Django
    flask_app/          # Aplicação Flask
    shared/             # Utilitários compartilhados
    requirements.txt    # Dependências Python
    .env.example        # Modelo das variáveis de ambiente
  client/               # Frontend React
    app/                # Componentes e páginas principais
    public/             # Arquivos estáticos
    package.json        # Dependências JS
  README.md             # Este arquivo
```

## Instalação

### 1. Backend (Flask/Django)

```bash
cd DailyToolsHub/backend
python -m venv venv
# Ative o ambiente virtual:
# Windows:
venv\Scripts\activate
# Linux/Mac:
# source venv/bin/activate
pip install -r requirements.txt
```

#### Variáveis de ambiente
Copie `backend/.env.example` para `backend/.env` e preencha o `INVERTEXTO_TOKEN`.
O `.env` não vai para o git. Nunca coloque tokens ou senhas direto no código.

#### Executando o Flask
```bash
cd flask_app
python app.py
```

#### Executando o Django
```bash
cd django_app
python manage.py runserver 8000
```

### 2. Frontend (React)

```bash
cd DailyToolsHub/client
npm install
npm run dev
```
Acesse em [http://localhost:5173](http://localhost:5173)

#### Variáveis de ambiente do frontend
Crie um arquivo `.env` na pasta `client` com:
```
VITE_API_DJANGO_URL=http://localhost:8000
VITE_API_FLASK_URL=http://localhost:5000
```

## Páginas e SEO

Cada ferramenta tem uma página própria (ex.: `/consulta-cnpj`, `/pdf-para-word`) com título, descrição,
passo a passo, perguntas frequentes (com dados estruturados FAQPage para o Google) e ferramentas relacionadas.
O `sitemap.xml` e o `robots.txt` são gerados automaticamente. Endereços antigos (`/converter`, `/utilities?tool=...`)
redirecionam (301) para os novos.

### Como adicionar uma ferramenta nova

1. Crie o componente da ferramenta em `client/app/tools/` (só o formulário/resultado, sem moldura de página).
2. Cadastre os textos em `client/app/tools/registry.ts` (slug, categoria, título, descrição, passos, FAQ).
3. Ligue o slug ao componente em `client/app/tools/components.tsx`.

Pronto: a página, o card na página inicial, a busca, o menu de categorias e o sitemap são atualizados sozinhos.

### Contato nas páginas legais

Defina `VITE_CONTACT_EMAIL` no `.env` do `client` para trocar o e-mail de contato mostrado em Privacidade e Termos
(sem ele, é usado dailytoolshubcontato@gmail.com).

### Monetização (anúncios e afiliados)

Tudo vem desligado. Para ligar, defina as variáveis no Render (serviço `dailytoolshub-site` → Environment) e faça
um novo deploy:

| Variável | Exemplo | O que faz |
| --- | --- | --- |
| `VITE_ADSENSE_CLIENT` | `ca-pub-1234567890123456` | Coloca o código de verificação do AdSense no site e cria o `/ads.txt` |
| `VITE_ADSENSE_SLOT` | `1234567890` | Mostra um bloco de anúncio abaixo de cada ferramenta |
| `VITE_HIDDEN_TOOLS` | `baixar-video` | Esconde ferramentas (separe por vírgula): somem do site e o endereço dá 404 |

Links de afiliado ficam em `client/app/monetization/offers.ts`: cada oferta só aparece quando tem `url`, e sempre
com o selo "Patrocinado" e `rel="sponsored"`.

### Calculadoras: atualização anual (todo janeiro)

As calculadoras de salário líquido, rescisão, férias e 13º usam as tabelas de INSS e IR do ano. Elas ficam todas
no bloco `TABELAS` no começo de `client/app/lib/clt.ts`:

1. Quando sair a portaria do INSS do ano (normalmente em janeiro, depois do decreto do salário mínimo), atualize
   `SALARIO_MINIMO`, `INSS_FAIXAS` e `ANO_TABELAS`.
2. Se a Receita mudar a tabela do IR, atualize `IRRF_FAIXAS`, `IRRF_DEDUCAO_DEPENDENTE`,
   `IRRF_DESCONTO_SIMPLIFICADO` e `IRRF_REDUCAO`.
3. Atualize os valores esperados em `client/tests/clt.test.ts` e rode `npm test` dentro de `client`.
4. Revise os textos com valores no catálogo (`registry.ts`, FAQ do salário líquido).

Os testes (`npm test`, Node 23.6 ou mais novo) também conferem o Pix contra o exemplo oficial do Banco Central e a
contagem de dias úteis com os feriados nacionais.

## Funcionalidades

- PDF e Word no navegador: juntar, dividir e comprimir PDF; PDF para Word, Word para PDF, TXT e imagens para PDF
- Download de vídeos (até 1080p, 720p ou 480p) ou só o áudio em MP3
- Imagens no navegador: converter (JPG, PNG, WEBP), comprimir e redimensionar, uma ou várias de uma vez (download em .zip); HEIC do iPhone para JPG
- Vídeo no navegador: converter (MP4, WEBM, MP3), comprimir e transformar em GIF, sem enviar o arquivo
- Calculadoras trabalhistas (salário líquido, rescisão, férias, 13º) e de dias úteis, no navegador
- Gerador de QR Code e de QR Code Pix (com download e impressão)
- Consultas via API Invertexto (CNPJ, CEP, IP, Tabela FIPE com preços, gerador de dados fictícios)
- Feriados nacionais e valor por extenso calculados no navegador
- Limpeza automática de arquivos temporários

## Dependências principais

### Backend (Python)
Veja `DailyToolsHub/backend/requirements.txt`.

### Frontend (JS/TS)
```
react
react-dom
vite
typescript
tailwindcss
axios
react-router
```

- `libheif-js` (LGPL-3.0): leitor de HEIC em WebAssembly. Fica num arquivo separado (`assets/libheif-bundle-*.js`), sem modificações, e só é baixado quando alguém converte uma foto HEIC.
- `@ffmpeg/ffmpeg` (MIT) com `@ffmpeg/core` (GPL-2.0 ou posterior): FFmpeg em WebAssembly para as ferramentas de vídeo. O núcleo é copiado sem modificações de `node_modules` para `public/ffmpeg/<versão>/` no build (`scripts/copy-ffmpeg-core.mjs`) e só é baixado quando alguém usa uma ferramenta de vídeo. Código-fonte: https://github.com/ffmpegwasm/ffmpeg.wasm e https://ffmpeg.org

## Observações para Deploy
- O backend Flask **não é compatível com Vercel**. Use Render, Railway, Heroku, Fly.io, etc.
- O `render.yaml` na raiz configura tudo no Render: os dois backends (gunicorn) e o site.
- O site é **estático**: `npm run build` gera um HTML pronto por página em `client/build/client` (prerender do
  React Router, lista em `client/react-router.config.ts`). Ele é servido pela CDN do Render no domínio
  dailytoolshub.com.br, sem servidor Node, então não "dorme". Página nova fora do catálogo de ferramentas precisa
  entrar nessa lista. Endereços antigos são redirecionados pelas `routes` do `render.yaml`, e endereços
  inexistentes mostram `client/public/404.html`.
- `VITE_SITE_URL` define o domínio usado no link canônico, no sitemap e no robots.txt.
- O ffmpeg vem do pacote `imageio-ffmpeg`, sem precisar instalar nada no sistema.

## Licença
MIT 