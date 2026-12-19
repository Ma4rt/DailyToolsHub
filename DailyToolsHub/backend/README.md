# DailyToolsHub - Backend

Backend do projeto DailyToolsHub com Django (utilidades) e Flask (conversão de arquivos e download de vídeos).

## Estrutura

```
backend/
  django_app/         # Aplicação Django (porta 8000)
    django_app/
      urls.py         # Rotas Django
      views.py        # Views para utilidades e download de vídeos
    manage.py
  flask_app/          # Aplicação Flask (porta 5000)
    app.py            # Aplicação Flask
    routes.py         # Rotas para conversão de arquivos
  uploads/            # Arquivos enviados
  downloads/          # Arquivos convertidos/baixados
  shared/             # Schemas e utilitários compartilhados
    utils.py          # Utilitários para limpeza de arquivos
  requirements.txt    # Dependências
```

## Instalação

1. **Criar ambiente virtual:**
   ```bash
   python -m venv venv
   ```

2. **Ativar ambiente virtual:**
   - Windows: `venv\Scripts\activate`
   - Linux/Mac: `source venv/bin/activate`

3. **Instalar dependências:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configurar variáveis de ambiente:**
   Copie `.env.example` para `.env` (na pasta `backend`) e preencha o `INVERTEXTO_TOKEN`
   (gere o seu em https://api.invertexto.com). O `.env` está no `.gitignore` e **nunca** deve ser commitado.

## Execução

### Django (Porta 8000)
```bash
cd DailyToolsHub/backend/django_app
python manage.py runserver 8000
```

### Flask (Porta 5000)
```bash
cd DailyToolsHub/backend/flask_app
python app.py
```

## Endpoints

### Django (Utilidades)

#### API Invertexto
- `GET /api/cnpj/?cnpj=<cnpj>`
- `GET /api/faker/?fields=name,cpf&locale=pt_BR`
- `GET /api/geoip/?ip=<ip>`
- `GET /api/fipe/brands/?id=<1=carros|2=motos|3=caminhões>`
- `GET /api/cep/?cep=<cep>`
- `GET /api/validator/cpf/?cpf=<cpf>` (calculado localmente)
- `GET /api/validator/cnpj/?cnpj=<cnpj>` (calculado localmente)
- `GET /api/currency/?from=<from>&to=<to>&amount=<amount>` (AwesomeAPI)

### Flask (Download de vídeos)

QR Code, QR Code Pix e código de barras são gerados no navegador (`client/app/lib/qr.ts` e `barcode.ts`), assim como o valor por extenso (`extenso.ts`) e os feriados nacionais (`dias-uteis.ts`).

As conversões de PDF, Word, TXT e imagens rodam no navegador (`client/app/lib`), sem passar pelo servidor.

- `POST /download/video` - JSON `{url, tipo: video|audio, qualidade: alta|media|baixa}` (yt-dlp; YouTube, Instagram, TikTok, etc.)
- `GET /health`

## Funcionalidades

### Django
- **API Invertexto:** Integração completa com todas as funcionalidades da API

### Flask
- **Download de Vídeos:** via yt-dlp, em até 1080p/720p/480p ou só o áudio em MP3

### Utilitários
- **Limpeza Automática:** Remove arquivos temporários antigos
- **Validação de Arquivos:** Verifica tipos de arquivo permitidos
- **Gerenciamento de Pastas:** Criação automática de pastas necessárias

## Tratamento de Erros

- Validação de parâmetros obrigatórios
- Tratamento de erros da API Invertexto
- Validação de tipos de arquivo
- Limpeza automática de arquivos temporários

## Dependências

Veja `requirements.txt`. O ffmpeg do sistema é usado se estiver no PATH; senão, o binário do pacote `imageio-ffmpeg` (no requirements.txt).
