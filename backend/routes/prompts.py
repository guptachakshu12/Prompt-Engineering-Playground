
from flask import Blueprint, request, jsonify
from backend.database.db import get_db_connection

prompts_bp = Blueprint("prompts", __name__)


# Save prompt
@prompts_bp.route("/api/prompts", methods=["POST"])
def create_prompt():
    data = request.get_json()

    if not data or not data.get("user_prompt"):
        return jsonify({"error": "User prompt is required"}), 400

    conn = get_db_connection()

    cursor = conn.execute("""
        INSERT INTO saved_prompts
        (name, description, category, tags, system_prompt, user_prompt)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        data.get("name"),
        data.get("description"),
        data.get("category"),
        data.get("tags"),
        data.get("system_prompt"),
        data.get("user_prompt")
    ))

    conn.commit()
    prompt_id = cursor.lastrowid
    conn.close()

    return jsonify({
        "success": True,
        "message": "Prompt saved successfully",
        "prompt_id": prompt_id
    }), 201


# READ: Get saved prompts
@prompts_bp.route("/api/prompts", methods=["GET"])
def get_prompts():
    conn = get_db_connection()

    prompts = conn.execute(
        "SELECT * FROM saved_prompts ORDER BY created_at DESC"
    ).fetchall()

    conn.close()

    return jsonify({
        "success": True,
        "total": len(prompts),
        "prompts": [dict(prompt) for prompt in prompts]
    }), 200


# READ: Get particular prompt
@prompts_bp.route("/api/prompts/<int:prompt_id>", methods=["GET"])
def get_prompt(prompt_id):
    conn = get_db_connection()

    prompt = conn.execute(
        "SELECT * FROM saved_prompts WHERE id = ?",
        (prompt_id,)
    ).fetchone()

    conn.close()

    if prompt is None:
        return jsonify({"error": "Prompt not found"}), 404

    return jsonify({
        "success": True,
        "prompt": dict(prompt)
    }), 200


# UPDATE: Update saved prompt
@prompts_bp.route("/api/prompts/<int:prompt_id>", methods=["PUT"])
def update_prompt(prompt_id):
    data = request.get_json()

    if not data:
        return jsonify({"error": "Request body is required"}), 400

    conn = get_db_connection()

    existing = conn.execute(
        "SELECT id FROM saved_prompts WHERE id = ?",
        (prompt_id,)
    ).fetchone()

    if existing is None:
        conn.close()
        return jsonify({"error": "Prompt not found"}), 404

    fields = ["name", "description", "category", "tags",
              "system_prompt", "user_prompt"]

    updates = {key: data[key] for key in fields if key in data}

    if not updates:
        conn.close()
        return jsonify({"error": "No fields provided for update"}), 400

    assignments = ", ".join(f"{key} = ?" for key in updates)
    values = list(updates.values())

    conn.execute(
        f"UPDATE saved_prompts SET {assignments}, "
        "updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        values + [prompt_id]
    )

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": "Prompt updated successfully"
    }), 200


# DELETE: Delete saved prompt
@prompts_bp.route("/api/prompts/<int:prompt_id>", methods=["DELETE"])
def delete_prompt(prompt_id):
    conn = get_db_connection()

    cursor = conn.execute(
        "DELETE FROM saved_prompts WHERE id = ?",
        (prompt_id,)
    )

    conn.commit()
    deleted = cursor.rowcount
    conn.close()

    if deleted == 0:
        return jsonify({"error": "Prompt not found"}), 404

    return jsonify({
        "success": True,
        "message": "Prompt deleted successfully"
    }), 200
