
from flask import Flask, send_from_directory
from pathlib import Path

from backend.config import Config
from backend.routes.health import health_bp
from backend.routes.generate import generate_bp
from backend.routes.prompts import prompts_bp
from backend.routes.templates import templates_bp
from backend.routes.compare import compare_bp
from backend.routes.history import history_bp
from backend.routes.sweep import sweep_bp
from backend.database.db import init_db


BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"


def create_app():
    app = Flask(
        __name__,
        static_folder=str(FRONTEND_DIR),
        static_url_path=""
    )

    app.config.from_object(Config)
    app.register_blueprint(health_bp)
    app.register_blueprint(generate_bp)  
    app.register_blueprint(prompts_bp)
    app.register_blueprint(templates_bp)  
    app.register_blueprint(compare_bp)
    app.register_blueprint(history_bp)
    app.register_blueprint(sweep_bp)


    # Initialize SQLite database
    with app.app_context():
        init_db()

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
