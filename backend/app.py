
from flask import Flask, send_from_directory
from pathlib import Path

from backend.config import Config
from backend.routes.health import health_bp

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

def create_app():
    app = Flask(
        __name__,
        static_folder=str(FRONTEND_DIR),
        static_url_path=""
    )

    app.config.from_object(Config)

    # Register API blueprints
    app.register_blueprint(health_bp)

    @app.route("/")
    def home():
        return send_from_directory(
            FRONTEND_DIR,
            "index.html"
        )

    return app


app = create_app()

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
