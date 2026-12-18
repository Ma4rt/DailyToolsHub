import base64
import ipaddress
import re
import sys
from io import BytesIO

import qrcode
from qrcode.image.svg import SvgPathFillImage
import requests
from django.conf import settings
from django.core.cache import cache
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

INVERTEXTO_URL = "https://api.invertexto.com/v1"
AWESOMEAPI_URL = "https://economia.awesomeapi.com.br/json/last"
FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest"
# (tempo para conectar, tempo para responder): falha de conexão é detectada rápido e repetida
TIMEOUT = (4, 15)
HOUR = 60 * 60
DAY = 24 * HOUR
QR_PNG_SIZE = 1200

# Sessão com novas tentativas automáticas: a API às vezes recusa a conexão de forma intermitente
http = requests.Session()
http.mount("https://", HTTPAdapter(max_retries=Retry(
    total=2, connect=2, read=0, status=0, backoff_factor=0.5, allowed_methods=["GET"],
)))


def error(message, status=400):
    return JsonResponse({"error": message}, status=status)


def only_digits(value):
    return re.sub(r"\D", "", value or "")


def invertexto(endpoint, params=None, not_found="Nenhum resultado encontrado.", cache_for=0, api_message=True):
    """Chama a API Invertexto e devolve uma JsonResponse com o status HTTP correto.

    cache_for: segundos para guardar a resposta (dados que mudam pouco, como CEP e feriados),
    evitando gastar cota e depender da API para consultas repetidas.
    api_message: usa a mensagem da API quando ela diz que não encontrou; False usa not_found
    (para mensagens técnicas, como "O campo fipe_code não contém um valor válido").
    """
    if not settings.INVERTEXTO_TOKEN:
        return error("Serviço não configurado: defina INVERTEXTO_TOKEN no arquivo .env do backend.", 503)
    cache_key = f"invertexto:{endpoint}:{sorted((params or {}).items())}"
    if cache_for:
        cached = cache.get(cache_key)
        if cached is not None:
            return JsonResponse(cached["body"], status=cached["status"], safe=False)
    try:
        response = http.get(
            f"{INVERTEXTO_URL}/{endpoint}",
            params={**(params or {}), "token": settings.INVERTEXTO_TOKEN},
            timeout=TIMEOUT,
        )
    except requests.RequestException:
        return error("Não foi possível conectar ao serviço externo. Tente novamente.", 502)

    if response.status_code == 422:
        try:
            message = (api_message and response.json().get("message")) or not_found
        except ValueError:
            message = not_found
        if cache_for:
            cache.set(cache_key, {"body": {"error": message}, "status": 404}, HOUR)
        return error(message, 404)
    if response.status_code in (401, 403):
        return error("Token da API Invertexto inválido ou expirado.", 502)
    if response.status_code == 429:
        return error("Limite de consultas atingido. Tente novamente mais tarde.", 429)
    if not response.ok:
        return error("O serviço externo retornou um erro. Tente novamente.", 502)
    try:
        body = response.json()
    except ValueError:
        return error("Resposta inválida do serviço externo.", 502)
    if cache_for:
        cache.set(cache_key, {"body": body, "status": 200}, cache_for)
    return JsonResponse(body, safe=False)


@require_GET
def utilities(request):
    return JsonResponse({"message": "Endpoint de utilidades funcionando."})


# ---------------------------------------------------------------------------
# Consultas via Invertexto
# ---------------------------------------------------------------------------

@require_GET
def consulta_cnpj(request):
    cnpj = only_digits(request.GET.get("cnpj"))
    if len(cnpj) != 14:
        return error("O CNPJ deve ter 14 dígitos.")
    if not cnpj_is_valid(cnpj):
        return error("CNPJ inválido (dígitos verificadores não conferem).")
    return invertexto(f"cnpj/{cnpj}", not_found="CNPJ não encontrado.", cache_for=DAY)


@require_GET
def gerar_pessoa_fake(request):
    fields = request.GET.get("fields", "name,cpf")
    locale = request.GET.get("locale", "pt_BR")
    return invertexto("faker", {"fields": fields, "locale": locale})


def client_ip(request):
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "")


@require_GET
def consulta_ip(request):
    ip = (request.GET.get("ip") or "").strip()
    if not ip:
        return error("IP não fornecido.")
    if ip.lower() == "me":
        ip = client_ip(request)
        try:
            is_public = ipaddress.ip_address(ip).is_global
        except ValueError:
            is_public = False
        # Rodando localmente o IP do cliente é 127.0.0.1: consulta sem IP,
        # e a API usa o IP público de quem fez a chamada (o próprio servidor/PC).
        return invertexto(f"geoip/{ip}" if is_public else "geoip")
    try:
        parsed = ipaddress.ip_address(ip)
    except ValueError:
        return error("Endereço IP inválido.")
    if not parsed.is_global:
        return error("Este é um IP privado/local (ex.: 192.168.x.x) e não tem localização pública.")
    return invertexto(f"geoip/{ip}", cache_for=DAY)


@require_GET
def consulta_marcas_fipe(request):
    # "id" é o tipo de veículo: 1 = carros, 2 = motos, 3 = caminhões
    vehicle_type = request.GET.get("id", "")
    if vehicle_type not in ("1", "2", "3"):
        return error("Tipo de veículo inválido.")
    return invertexto(f"fipe/brands/{vehicle_type}", cache_for=DAY)


@require_GET
def consulta_modelos_fipe(request):
    brand_id = request.GET.get("brand", "")
    if not re.fullmatch(r"\d{1,6}", brand_id):
        return error("Marca inválida.")
    return invertexto(f"fipe/models/{brand_id}", not_found="Nenhum modelo encontrado para essa marca.", cache_for=DAY, api_message=False)


@require_GET
def consulta_valor_fipe(request):
    fipe_code = request.GET.get("code", "")
    if not re.fullmatch(r"\d{6}-\d", fipe_code):
        return error("Código FIPE inválido. O formato é 000000-0.")
    return invertexto(f"fipe/years/{fipe_code}", not_found="Código FIPE não encontrado.", cache_for=DAY, api_message=False)


@require_GET
def consulta_cep(request):
    cep = only_digits(request.GET.get("cep"))
    if len(cep) != 8:
        return error("O CEP deve ter 8 dígitos.")
    return invertexto(f"cep/{cep}", not_found="CEP não encontrado.", cache_for=7 * DAY)


@require_GET
def consulta_feriados(request):
    year = request.GET.get("year", "")
    if not year.isdigit() or not 1900 <= int(year) <= 2100:
        return error("Informe um ano entre 1900 e 2100.")
    return invertexto(f"holidays/{year}", cache_for=7 * DAY)


@require_GET
def numero_por_extenso(request):
    number = (request.GET.get("number") or "").strip().replace(",", ".")
    try:
        float(number)
    except ValueError:
        return error("Informe um número válido.")
    return invertexto("number-to-words", {"number": number, "language": "pt", "currency": "BRL"}, cache_for=7 * DAY)


BARCODE_RULES = {
    "ean13": (r"\d{12,13}", "EAN-13 exige 12 ou 13 dígitos numéricos."),
    "ean8": (r"\d{7,8}", "EAN-8 exige 7 ou 8 dígitos numéricos."),
    "upca": (r"\d{11,12}", "UPC-A exige 11 ou 12 dígitos numéricos."),
    "upce": (r"\d{6,8}", "UPC-E exige de 6 a 8 dígitos numéricos."),
    "itf14": (r"\d{13,14}", "ITF-14 exige 13 ou 14 dígitos numéricos."),
}


@require_GET
def gerar_codigo_barras(request):
    text = (request.GET.get("text") or "").strip()
    barcode_type = request.GET.get("type", "code128")
    if not text:
        return error("Texto não fornecido.")
    rule = BARCODE_RULES.get(barcode_type)
    if rule and not re.fullmatch(rule[0], text):
        return error(rule[1])
    if not settings.INVERTEXTO_TOKEN:
        return error("Serviço não configurado: defina INVERTEXTO_TOKEN no arquivo .env do backend.", 503)
    try:
        response = http.get(
            f"{INVERTEXTO_URL}/barcode",
            params={"token": settings.INVERTEXTO_TOKEN, "text": text, "type": barcode_type, "font": "arial"},
            timeout=TIMEOUT,
        )
    except requests.RequestException:
        return error("Não foi possível conectar ao serviço externo. Tente novamente.", 502)
    content_type = response.headers.get("Content-Type", "")
    # Em caso de erro a API também devolve uma imagem (com a mensagem desenhada), por isso checar o status
    if response.ok and content_type.startswith("image/"):
        return JsonResponse({
            "image_base64": base64.b64encode(response.content).decode(),
            "content_type": content_type,
        })
    return error("Não foi possível gerar o código de barras com esse texto e formato.", 400)


# ---------------------------------------------------------------------------
# Geradas/calculadas localmente (sem depender de API externa)
# ---------------------------------------------------------------------------

@require_GET
def gerar_qr_code(request):
    text = request.GET.get("text")
    if not text:
        return error("Texto não fornecido.")
    if len(text) > 2000:
        return error("Texto muito longo para um QR Code (máx. 2000 caracteres).")
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=4)
    qr.add_data(text)
    qr.make(fit=True)
    # PNG com ~1200 px de lado: nítido para baixar e imprimir em tamanho grande
    qr.box_size = max(10, QR_PNG_SIZE // (qr.modules_count + 2 * qr.border))
    buffer = BytesIO()
    qr.make_image(fill_color="black", back_color="white").save(buffer, "PNG")
    # SVG (vetor, com fundo branco): fica nítido em qualquer tamanho, ideal para gráficas
    svg = qr.make_image(image_factory=SvgPathFillImage).to_string(encoding="unicode")
    return JsonResponse({
        "url": "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode(),
        "svg": svg,
        "text": text,
    })


def cpf_is_valid(cpf):
    if len(cpf) != 11 or cpf == cpf[0] * 11:
        return False
    for size in (9, 10):
        total = sum(int(cpf[i]) * (size + 1 - i) for i in range(size))
        digit = (total * 10) % 11 % 10
        if digit != int(cpf[size]):
            return False
    return True


def cnpj_is_valid(cnpj):
    if len(cnpj) != 14 or cnpj == cnpj[0] * 14:
        return False
    for size in (12, 13):
        weights = list(range(size - 7, 1, -1)) + list(range(9, 1, -1))
        total = sum(int(d) * w for d, w in zip(cnpj[:size], weights))
        rest = total % 11
        digit = 0 if rest < 2 else 11 - rest
        if digit != int(cnpj[size]):
            return False
    return True


@require_GET
def validar_cpf(request):
    cpf = only_digits(request.GET.get("cpf"))
    if not cpf:
        return error("CPF não fornecido.")
    formatted = f"{cpf[:3]}.{cpf[3:6]}.{cpf[6:9]}-{cpf[9:]}" if len(cpf) == 11 else cpf
    return JsonResponse({"valid": cpf_is_valid(cpf), "formatted": formatted})


@require_GET
def validar_cnpj(request):
    cnpj = only_digits(request.GET.get("cnpj"))
    if not cnpj:
        return error("CNPJ não fornecido.")
    formatted = f"{cnpj[:2]}.{cnpj[2:5]}.{cnpj[5:8]}/{cnpj[8:12]}-{cnpj[12:]}" if len(cnpj) == 14 else cnpj
    return JsonResponse({"valid": cnpj_is_valid(cnpj), "formatted": formatted})


def _awesomeapi_rate(code):
    response = http.get(f"{AWESOMEAPI_URL}/{code}-BRL", timeout=TIMEOUT)
    response.raise_for_status()
    return float(response.json()[f"{code}BRL"]["bid"])


def _frankfurter_rate(code):
    # Cotações de referência do Banco Central Europeu, atualizadas nos dias úteis
    response = http.get(FRANKFURTER_URL, params={"base": code, "symbols": "BRL"}, timeout=TIMEOUT)
    response.raise_for_status()
    return float(response.json()["rates"]["BRL"])


RATE_SOURCES = [("AwesomeAPI", _awesomeapi_rate), ("Frankfurter (BCE)", _frankfurter_rate)]


def brl_rate(code):
    """Quantos reais vale 1 unidade da moeda `code`. Devolve (cotação, fonte); guardada por 5 minutos.

    A AwesomeAPI às vezes recusa pedidos vindos de servidores na nuvem; nesse caso usa a Frankfurter.
    """
    if code == "BRL":
        return 1.0, None
    key = f"brl_rate:{code}"
    cached = cache.get(key)
    if cached is not None:
        return cached
    last_error = None
    for name, fetch in RATE_SOURCES:
        try:
            result = (fetch(code), name)
            cache.set(key, result, 5 * 60)
            return result
        except (requests.RequestException, KeyError, ValueError, TypeError) as exc:
            print(f"[cotação] {name} falhou para {code}: {exc!r}", file=sys.stderr)
            last_error = exc
    raise last_error


@require_GET
def converter_moeda(request):
    from_currency = (request.GET.get("from") or "").upper()
    to_currency = (request.GET.get("to") or "").upper()
    amount = (request.GET.get("amount") or "").replace(",", ".")
    if not all([from_currency, to_currency, amount]):
        return error("Parâmetros from, to e amount são obrigatórios.")
    try:
        value = float(amount)
    except ValueError:
        return error("Valor inválido.")
    try:
        # Conversão cruzada via BRL: funciona para qualquer par de moedas suportadas
        from_rate, from_source = brl_rate(from_currency)
        to_rate, to_source = brl_rate(to_currency)
        rate = from_rate / to_rate
    except (requests.RequestException, KeyError, ValueError, TypeError):
        return error("Não foi possível obter a cotação desse par de moedas agora.", 502)
    return JsonResponse({
        "from": from_currency,
        "to": to_currency,
        "amount": value,
        "rate": rate,
        "converted": round(value * rate, 4),
        "source": from_source or to_source or "-",
    })
