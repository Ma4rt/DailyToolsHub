import os
import re
import shutil
import subprocess
import sys
import tempfile
from io import BytesIO
from zipfile import BadZipFile

from docx import Document
from docx.opc.exceptions import PackageNotFoundError
from flask import jsonify, request, send_file
from PIL import Image, ImageOps, UnidentifiedImageError
from PyPDF2 import PdfReader
from PyPDF2.errors import PdfReadError
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas


class UserError(Exception):
    """Erro causado pela entrada do usuário: vira uma resposta 400 com mensagem amigável."""

    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status


# ---------------------------------------------------------------------------
# Helpers de PDF
# ---------------------------------------------------------------------------

PAGE_SIZE = A4
MARGIN = 40
FONT = "Helvetica"
CODE_FONT = "Courier"
FONT_SIZE = 12
LINE_HEIGHT = 18


class PdfWriter:
    """Escreve texto com quebra de linha e de página automática."""

    def __init__(self):
        self.buffer = BytesIO()
        self.pdf = canvas.Canvas(self.buffer, pagesize=PAGE_SIZE)
        self.width, self.height = PAGE_SIZE
        self.y = self.height - MARGIN
        self.font = FONT
        self.pdf.setFont(self.font, FONT_SIZE)

    def _advance(self, amount=LINE_HEIGHT):
        self.y -= amount
        if self.y < MARGIN:
            self.pdf.showPage()
            self.pdf.setFont(self.font, FONT_SIZE)
            self.y = self.height - MARGIN

    def set_font(self, font):
        self.font = font
        self.pdf.setFont(font, FONT_SIZE)

    def space(self, amount):
        self._advance(amount)

    def _draw(self, x, text):
        self.pdf.drawString(x, self.y, text)
        self._advance()

    def wrapped(self, text, indent=0):
        """Texto comum: quebra por palavras. Palavras maiores que a linha são cortadas."""
        x = MARGIN + indent
        max_width = self.width - MARGIN - x
        current = ""
        for word in text.split():
            # palavra gigante (ex.: URL longa) sem espaço: corta em pedaços
            while stringWidth(word, self.font, FONT_SIZE) > max_width:
                if current:
                    self._draw(x, current)
                    current = ""
                cut = self._fit(word, max_width)
                self._draw(x, word[:cut])
                word = word[cut:]
            candidate = f"{current} {word}" if current else word
            if stringWidth(candidate, self.font, FONT_SIZE) <= max_width:
                current = candidate
            else:
                self._draw(x, current)
                current = word
        if current:
            self._draw(x, current)

    def preformatted(self, text, indent=0):
        """Código: preserva espaços, corta por largura."""
        x = MARGIN + indent
        max_width = self.width - MARGIN - x
        line = text.replace("\t", "    ")
        if not line:
            self._advance()
        while line:
            cut = self._fit(line, max_width)
            self._draw(x, line[:cut])
            line = line[cut:]

    def _fit(self, text, max_width):
        for i in range(len(text), 0, -1):
            if stringWidth(text[:i], self.font, FONT_SIZE) <= max_width:
                return i
        return 1

    def save(self):
        self.pdf.save()
        self.buffer.seek(0)
        return self.buffer


# ---------------------------------------------------------------------------
# Conversões
# ---------------------------------------------------------------------------

CODE_STYLES = {"code", "código", "pré-formatado", "preformatted", "html preformatted"}


def docx_to_pdf(docx_file):
    try:
        document = Document(docx_file)
    except (PackageNotFoundError, BadZipFile, KeyError, ValueError):
        raise UserError("Não foi possível ler o arquivo DOCX. Ele pode estar corrompido ou não ser um DOCX de verdade.")

    writer = PdfWriter()
    for para in document.paragraphs:
        text = para.text
        if not text.strip():
            writer.space(LINE_HEIGHT // 2)
            continue
        style_name = (getattr(getattr(para, "style", None), "name", "") or "").lower()
        is_code = text.startswith((" ", "\t")) or style_name in CODE_STYLES
        indent = para.paragraph_format.left_indent.pt if para.paragraph_format.left_indent else 0
        writer.set_font(CODE_FONT if is_code else FONT)
        for line in text.splitlines() or [text]:
            if is_code:
                writer.preformatted(line, indent)
            else:
                writer.wrapped(line, indent)
        writer.space(6)
    return writer.save()


def pdf_to_docx(pdf_file):
    try:
        reader = PdfReader(pdf_file)
        if reader.is_encrypted:
            raise UserError("O PDF está protegido por senha. Remova a senha antes de converter.")
        pages_text = [page.extract_text() or "" for page in reader.pages]
    except PdfReadError:
        raise UserError("Não foi possível ler o PDF. Ele pode estar corrompido.")

    if not any(t.strip() for t in pages_text):
        raise UserError(
            "Este PDF não tem texto selecionável (provavelmente é uma imagem escaneada). "
            "Seria necessário OCR para convertê-lo.",
            status=422,
        )

    docx_doc = Document()
    for index, text in enumerate(pages_text):
        if index > 0:
            docx_doc.add_page_break()
        for line in text.splitlines():
            docx_doc.add_paragraph(line)
    output = BytesIO()
    docx_doc.save(output)
    output.seek(0)
    return output


def decode_text(raw: bytes) -> str:
    """Arquivos .txt do Windows muitas vezes vêm em ANSI (cp1252), não UTF-8."""
    if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
        return raw.decode("utf-16", errors="replace")
    try:
        return raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        return raw.decode("cp1252", errors="replace")


def txt_to_pdf(txt_file):
    text = decode_text(txt_file.read())
    writer = PdfWriter()
    for line in text.splitlines():
        if line.strip():
            writer.wrapped(line)
        else:
            writer.space(LINE_HEIGHT)
    return writer.save()


def images_to_pdf(files):
    pdf_buffer = BytesIO()
    pdf = canvas.Canvas(pdf_buffer, pagesize=PAGE_SIZE)
    width, height = PAGE_SIZE
    margin = 20
    for file in files:
        try:
            img = Image.open(file)
            img = ImageOps.exif_transpose(img)  # respeita a rotação de fotos de celular
        except (UnidentifiedImageError, OSError):
            raise UserError(f"O arquivo \"{file.filename}\" não é uma imagem válida.")
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGBA")
            background = Image.new("RGB", img.size, "white")
            background.paste(img, mask=img.split()[-1])
            img = background
        else:
            img = img.convert("RGB")
        img_width, img_height = img.size
        ratio = min((width - 2 * margin) / img_width, (height - 2 * margin) / img_height)
        new_width, new_height = img_width * ratio, img_height * ratio
        x = (width - new_width) / 2
        y = (height - new_height) / 2
        pdf.drawImage(ImageReader(img), x, y, new_width, new_height)
        pdf.showPage()
    pdf.save()
    pdf_buffer.seek(0)
    return pdf_buffer


def video_to_audio(video_file):
    from moviepy.editor import VideoFileClip  # import pesado: só quando necessário

    suffix = os.path.splitext(video_file.filename or "")[1] or ".mp4"
    work_dir = tempfile.mkdtemp(prefix="dth_audio_")
    video_path = os.path.join(work_dir, "input" + suffix)
    audio_path = os.path.join(work_dir, "output.mp3")
    try:
        video_file.save(video_path)
        try:
            clip = VideoFileClip(video_path)
        except Exception:
            raise UserError("Não foi possível ler o vídeo. O arquivo pode estar corrompido.")
        with clip:
            if clip.audio is None:
                raise UserError("O vídeo não possui faixa de áudio.")
            clip.audio.write_audiofile(audio_path, logger=None)
        with open(audio_path, "rb") as fh:
            return BytesIO(fh.read())
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)


# ---------------------------------------------------------------------------
# Compressão de PDF (recomprime as imagens internas)
# ---------------------------------------------------------------------------

# nível -> (maior lado da imagem em pixels, qualidade JPEG)
COMPRESSION_LEVELS = {
    "leve": (2200, 80),
    "recomendada": (1600, 65),
    "forte": (1100, 45),
}
MIN_IMAGE_PIXELS = 200 * 200  # imagens pequenas (ícones, logos) não valem a pena


def _recompress_image(stream, max_side, quality):
    import pikepdf
    from pikepdf import Name, PdfImage

    if stream.get("/ImageMask", False) or int(stream.get("/BitsPerComponent", 8)) != 8:
        return  # máscaras e imagens de 1 bit (texto escaneado P&B) já são compactas
    width, height = int(stream.get("/Width", 0)), int(stream.get("/Height", 0))
    if width * height < MIN_IMAGE_PIXELS:
        return
    try:
        img = PdfImage(stream).as_pil_image()
    except Exception:
        return  # formato de imagem não suportado: deixa como está
    if img.mode not in ("RGB", "L"):
        img = img.convert("RGB")
    scale = min(1.0, max_side / max(width, height))
    if scale < 1:
        img = img.resize((max(1, round(width * scale)), max(1, round(height * scale))), Image.LANCZOS)
    buffer = BytesIO()
    img.save(buffer, "JPEG", quality=quality, optimize=True)
    data = buffer.getvalue()
    if len(data) >= len(stream.read_raw_bytes()):
        return  # não ficou menor: mantém a original
    stream.write(data, filter=Name.DCTDecode)
    stream.Width, stream.Height = img.size
    stream.ColorSpace = Name.DeviceRGB if img.mode == "RGB" else Name.DeviceGray
    stream.BitsPerComponent = 8
    for key in ("/DecodeParms", "/Decode"):
        if key in stream:
            del stream[key]


def compress_pdf(pdf_file, level):
    import pikepdf

    max_side, quality = COMPRESSION_LEVELS.get(level, COMPRESSION_LEVELS["recomendada"])
    original = pdf_file.read()
    try:
        pdf = pikepdf.open(BytesIO(original))
    except pikepdf.PasswordError:
        raise UserError("O PDF está protegido por senha. Remova a senha antes de comprimir.")
    except pikepdf.PdfError:
        raise UserError("Não foi possível ler o PDF. Ele pode estar corrompido.")

    with pdf:
        # Máscaras de transparência (SMask) são tratadas junto com a imagem principal
        smasks = {obj.get("/SMask").objgen for obj in pdf.objects
                  if isinstance(obj, pikepdf.Stream) and obj.get("/Subtype") == "/Image" and "/SMask" in obj}
        for obj in pdf.objects:
            if isinstance(obj, pikepdf.Stream) and obj.get("/Subtype") == "/Image" and obj.objgen not in smasks:
                _recompress_image(obj, max_side, quality)
        output = BytesIO()
        pdf.remove_unreferenced_resources()
        pdf.save(output, compress_streams=True, recompress_flate=True,
                 object_stream_mode=pikepdf.ObjectStreamMode.generate)
    compressed = output.getvalue()
    # Se não ganhou nada, devolve o original intacto
    return (compressed if len(compressed) < len(original) else original), len(original)


# ---------------------------------------------------------------------------
# Download de vídeos (yt-dlp)
# ---------------------------------------------------------------------------

QUALITY_FORMATS = {
    "alta": "bv*[height<=1080]+ba/b[height<=1080]/b",
    "media": "bv*[height<=720]+ba/b[height<=720]/b",
    "baixa": "bv*[height<=480]+ba/b[height<=480]/b",
}


def find_ffmpeg():
    """Usa o ffmpeg do sistema; se não houver, o que vem junto com o moviepy (imageio-ffmpeg)."""
    path = shutil.which("ffmpeg")
    if path:
        return path
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def friendly_ytdlp_error(stderr: str) -> str:
    lines = [l for l in stderr.splitlines() if "ERROR" in l] or stderr.strip().splitlines() or [""]
    last = lines[-1]
    lower = last.lower()
    if "unsupported url" in lower:
        return "Este link não é suportado. Verifique se é um link de vídeo válido."
    if "video unavailable" in lower or "private video" in lower:
        return "Vídeo indisponível ou privado."
    if "not a bot" in lower or "player response" in lower or "http error 429" in lower:
        return "Este site bloqueou temporariamente os downloads pelo nosso servidor. Tente novamente mais tarde."
    if "sign in" in lower or "logged-in" in lower or "login" in lower or "cookies" in lower:
        return "Este site exige login para liberar o vídeo, então não conseguimos baixá-lo."
    if "404" in lower or "not found" in lower:
        return "Não encontramos um vídeo nesse link. Confira se o endereço está correto."
    if "ffmpeg" in lower or "ffprobe" in lower:
        return "O servidor não tem o ffmpeg instalado, necessário para este formato."
    # Detalhe técnico vai para o log, não para o usuário
    print(f"[yt-dlp] {last}", file=sys.stderr)
    return "Não foi possível baixar este vídeo. Confira o link ou tente outra qualidade."


def download_video():
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()
    tipo = data.get("tipo", "video")
    qualidade = data.get("qualidade", "alta")
    if not url:
        raise UserError("URL não fornecida.")
    if not re.match(r"^https?://", url, re.IGNORECASE):
        raise UserError("A URL deve começar com http:// ou https://.")
    if tipo not in ("video", "audio"):
        raise UserError("Tipo inválido. Use 'video' ou 'audio'.")
    if qualidade not in QUALITY_FORMATS:
        qualidade = "alta"

    work_dir = tempfile.mkdtemp(prefix="dth_dl_")
    cmd = [
        sys.executable, "-m", "yt_dlp",
        "--no-playlist", "--no-progress", "--windows-filenames",
        "-o", os.path.join(work_dir, "%(title).80B.%(ext)s"),
    ]
    ffmpeg = find_ffmpeg()
    if ffmpeg:
        cmd += ["--ffmpeg-location", ffmpeg]
    if tipo == "audio":
        cmd += ["-f", "ba/b", "-x", "--audio-format", "mp3"]
    else:
        cmd += ["-f", QUALITY_FORMATS[qualidade], "--merge-output-format", "mp4"]
    cmd += ["--", url]

    try:
        result = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=15 * 60)
    except subprocess.TimeoutExpired:
        shutil.rmtree(work_dir, ignore_errors=True)
        raise UserError("O download demorou demais e foi cancelado.", status=504)

    files = [f for f in os.listdir(work_dir) if not f.endswith((".part", ".ytdl"))]
    if result.returncode != 0 or not files:
        shutil.rmtree(work_dir, ignore_errors=True)
        raise UserError(friendly_ytdlp_error(result.stderr or ""))

    # Se sobrar mais de um arquivo (ex.: faixas não mescladas), envia o maior
    path = max((os.path.join(work_dir, f) for f in files), key=os.path.getsize)
    response = send_file(path, as_attachment=True, download_name=os.path.basename(path))
    response.call_on_close(lambda: shutil.rmtree(work_dir, ignore_errors=True))
    return response


# ---------------------------------------------------------------------------
# Rotas
# ---------------------------------------------------------------------------

def get_upload(extensions, label):
    file = request.files.get("file")
    if not file or not file.filename:
        raise UserError("Nenhum arquivo enviado.")
    if not file.filename.lower().endswith(extensions):
        raise UserError(f"O arquivo precisa ser {label}.")
    return file


def output_name(filename, new_ext):
    return os.path.splitext(filename)[0] + new_ext


DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def register_routes(app):
    @app.errorhandler(UserError)
    def handle_user_error(e):
        return jsonify({"error": e.message}), e.status

    @app.post("/convert/docx-to-pdf")
    def convert_docx_to_pdf():
        file = get_upload((".docx",), "um DOCX")
        return send_file(docx_to_pdf(file), as_attachment=True,
                         download_name=output_name(file.filename, ".pdf"), mimetype="application/pdf")

    @app.post("/convert/pdf-to-docx")
    def convert_pdf_to_docx():
        file = get_upload((".pdf",), "um PDF")
        return send_file(pdf_to_docx(file), as_attachment=True,
                         download_name=output_name(file.filename, ".docx"), mimetype=DOCX_MIME)

    @app.post("/convert/txt-to-pdf")
    def convert_txt_to_pdf():
        file = get_upload((".txt",), "um TXT")
        return send_file(txt_to_pdf(file), as_attachment=True,
                         download_name=output_name(file.filename, ".pdf"), mimetype="application/pdf")

    @app.post("/convert/images-to-pdf")
    def convert_images_to_pdf():
        files = [f for f in request.files.getlist("files") if f and f.filename]
        if not files:
            raise UserError("Nenhuma imagem enviada.")
        return send_file(images_to_pdf(files), as_attachment=True,
                         download_name="imagens_convertidas.pdf", mimetype="application/pdf")

    @app.post("/convert/video-to-audio")
    def convert_video_to_audio():
        file = get_upload((".mp4", ".avi", ".mov", ".mkv", ".webm", ".m4v", ".3gp"), "um vídeo (MP4, AVI, MOV, MKV, WEBM)")
        return send_file(video_to_audio(file), as_attachment=True,
                         download_name=output_name(file.filename, ".mp3"), mimetype="audio/mpeg")

    @app.post("/convert/compress-pdf")
    def convert_compress_pdf():
        file = get_upload((".pdf",), "um PDF")
        data, original_size = compress_pdf(file, request.form.get("level", "recomendada"))
        response = send_file(BytesIO(data), as_attachment=True,
                             download_name=output_name(file.filename, "_comprimido.pdf"), mimetype="application/pdf")
        response.headers["X-Original-Size"] = str(original_size)
        response.headers["X-Compressed-Size"] = str(len(data))
        return response

    app.add_url_rule("/download/video", "download_video", download_video, methods=["POST"])
