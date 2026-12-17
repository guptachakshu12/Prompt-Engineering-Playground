
import json
import math

from flask import Blueprint, request, jsonify

from backend.database.db import get_db_connection


history_bp = Blueprint("history", __name__)


@history_bp.route("/api/history", methods=["GET"])
def get_execution_history():

    # Get pagination parameters
    try:
        page = int(request.args.get("page", 1))
        limit = int(request.args.get("limit", 10))

    except (ValueError, TypeError):
        return jsonify({
            "success": False,
            "error": "Page and limit must be integers."
        }), 400

    if page < 1:
        return jsonify({
            "success": False,
            "error": "Page must be at least 1."
        }), 400

    if limit < 1 or limit > 100:
        return jsonify({
            "success": False,
            "error": "Limit must be between 1 and 100."
        }), 400

    offset = (page - 1) * limit

    connection = get_db_connection()

    try:
        # Get total execution count
        total = connection.execute(
            "SELECT COUNT(*) FROM execution_history"
        ).fetchone()[0]

        # Retrieve execution records
        rows = connection.execute(
            """
            SELECT
                id,
                system_prompt,
                user_prompt,
                parameters,
                output,
                latency_ms,
                prompt_tokens,
                completion_tokens,
                total_tokens,
                created_at
            FROM execution_history
            ORDER BY created_at DESC, id DESC
            LIMIT ? OFFSET ?
            """,
            (limit, offset)
        ).fetchall()

        history = []

        for row in rows:

            record = dict(row)

            # Convert stored JSON parameters back to an object
            try:
                record["parameters"] = (
                    json.loads(record["parameters"])
                    if record["parameters"]
                    else {}
                )
            except (json.JSONDecodeError, TypeError):
                record["parameters"] = {}

            history.append(record)

        total_pages = math.ceil(total / limit) if total else 0

        return jsonify({
            "success": True,
            "total": total,
            "page": page,
            "limit": limit,
            "total_pages": total_pages,
            "history": history
        }), 200

    except Exception:
        return jsonify({
            "success": False,
            "error": "Failed to retrieve execution history."
        }), 500

    finally:
        connection.close()


# Delete one execution
@history_bp.route("/api/history/<int:execution_id>", methods=["DELETE"])
def delete_execution(execution_id):

    connection = get_db_connection()

    try:
        cursor = connection.execute(
            "DELETE FROM execution_history WHERE id = ?",
            (execution_id,)
        )

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "success": False,
                "error": "Execution not found."
            }), 404

        return jsonify({
            "success": True,
            "message": "Execution deleted successfully."
        }), 200

    except Exception:
        connection.rollback()
        return jsonify({
            "success": False,
            "error": "Failed to delete execution."
        }), 500

    finally:
        connection.close()


# Delete all executions
@history_bp.route("/api/history", methods=["DELETE"])
def clear_execution_history():

    connection = get_db_connection()

    try:
        connection.execute("DELETE FROM execution_history")
        connection.commit()

        return jsonify({
            "success": True,
            "message": "Execution history cleared successfully."
        }), 200

    except Exception:
        connection.rollback()
        return jsonify({
            "success": False,
            "error": "Failed to clear execution history."
        }), 500

    finally:
        connection.close()

