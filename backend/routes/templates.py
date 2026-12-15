
from flask import Blueprint, jsonify
from backend.database.db import get_db_connection

templates_bp = Blueprint("templates", __name__)


# GET: Retrieve all prompt templates
@templates_bp.route("/api/templates", methods=["GET"])
def get_templates():
    conn = get_db_connection()

    templates = conn.execute(
        "SELECT * FROM prompt_templates ORDER BY created_at DESC"
    ).fetchall()

    conn.close()

    return jsonify({
        "success": True,
        "total": len(templates),
        "templates": [dict(template) for template in templates]
    }), 200


# GET: Retrieve a particular prompt template
@templates_bp.route("/api/templates/<int:template_id>", methods=["GET"])
def get_template(template_id):
    conn = get_db_connection()

    template = conn.execute(
        "SELECT * FROM prompt_templates WHERE id = ?",
        (template_id,)
    ).fetchone()

    conn.close()

    if template is None:
        return jsonify({"error": "Template not found"}), 404

    return jsonify({
        "success": True,
        "template": dict(template)
    }), 200
