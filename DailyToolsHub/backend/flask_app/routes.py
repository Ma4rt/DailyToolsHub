"""Rotas do Flask. As conversões de PDF, Word, TXT e imagens rodam no navegador (client/app/lib);
aqui fica só o download de vídeos por link, que precisa do yt-dlp no servidor."""
import os
import re
import shutil
import subprocess
import sys
import tempfile

from flask import jsonify, request, send_file


class UserError(Exception):
    """Erro causado pela entrada do usuário: vira uma resposta 400 com mensagem amigável."""

    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status


# ---------------------------------------------------------------------------
# Download de vídeos (yt-dlp)
# ---------------------------------------------------------------------------

QUALITY_FORMATS = {
    "alta": "bv*[height<=1080]+ba/b[height<=1080]/b",
    "media": "bv*[height<=720]+ba/b[height<=720]/b",
    "baixa": "bv*[height<=480]+ba/b[height<=480]/b",
}


def find_ffmpeg():
    """Usa o ffmpeg do sistema; se não houver, o do pacote imageio-ffmpeg."""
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

def register_routes(app):
    @app.errorhandler(UserError)
    def handle_user_error(e):
        return jsonify({"error": e.message}), e.status

    app.add_url_rule("/download/video", "download_video", download_video, methods=["POST"])
