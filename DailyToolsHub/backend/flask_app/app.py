import os
import sys

# Permite importar o pacote "shared" (pasta irmã)
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException, RequestEntityTooLarge

from shared.config import env_bool, env_list
from routes import register_routes

MAX_UPLOAD_MB = int(os.environ.get("MAX_UPLOAD_MB", "200"))

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_MB * 1024 * 1024
CORS(
    app,
    origins=env_list("CORS_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"),
    expose_headers=["Content-Disposition", "Content-Length", "X-Original-Size", "X-Compressed-Size"],
)
register_routes(app)


@app.errorhandler(RequestEntityTooLarge)
def too_large(_e):
    return jsonify({"error": f"Arquivo muito grande. O limite é {MAX_UPLOAD_MB} MB."}), 413


@app.errorhandler(Exception)
def handle_error(e):
    """Sempre responde JSON, nunca a página de debug/HTML do Werkzeug."""
    if isinstance(e, HTTPException):
        return jsonify({"error": e.description}), e.code
    app.logger.exception("Erro não tratado")
    return jsonify({"error": "Erro interno ao processar a solicitação."}), 500


@app.get("/health")
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(
        host=os.environ.get("FLASK_HOST", "127.0.0.1"),
        port=int(os.environ.get("PORT", os.environ.get("FLASK_PORT", "5000"))),
        debug=env_bool("FLASK_DEBUG", False),
    )
