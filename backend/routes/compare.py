
import json
import time

from flask import Blueprint, request, jsonify, current_app

from backend.database.db import get_db_connection
from backend.services.gemini_service import generate_response
from backend.routes.generate import validate_parameters

compare_bp = Blueprint("compare", __name__)


def get_token_metrics(response):
    """Extract token usage from Gemini response."""

    usage = response.usage_metadata

    prompt_tokens = (
        getattr(usage, "prompt_token_count", 0) or 0
    ) if usage else 0

    completion_tokens = (
        getattr(usage, "candidates_token_count", 0) or 0
    ) if usage else 0

    total_tokens = (
        getattr(usage, "total_token_count", 0) or 0
    ) if usage else 0

    return {
        "prompt_tokens": prompt_tokens,
        "completion_tokens": completion_tokens,
        "total_tokens": total_tokens
    }

def generate_comparison(prompt_data):
    """Generate one response and measure its performance."""

    if not isinstance(prompt_data, dict):
        raise ValueError("Each prompt must be a JSON object.")

    system_prompt = prompt_data.get("system_prompt", "")
    user_prompt = prompt_data.get("user_prompt", "")

    if not isinstance(system_prompt, str):
        raise ValueError("system_prompt must be a string.")

    if not isinstance(user_prompt, str) or not user_prompt.strip():
        raise ValueError("A non-empty user_prompt is required.")

    parameters = validate_parameters(
        prompt_data.get("params", {})
    )

    start_time = time.perf_counter()

    response = generate_response(
        system_prompt,
        user_prompt,
        parameters
    )

    latency_ms = round(
        (time.perf_counter() - start_time) * 1000,
        2
    )

    output = response.text or ""

    if not output:
        raise RuntimeError("The model returned an empty response.")

    metrics = get_token_metrics(response)
    metrics["latency_ms"] = latency_ms

    return {
        "system_prompt": system_prompt,
        "user_prompt": user_prompt,
        "parameters": parameters,
        "output": output,
        "metrics": metrics
    }


def save_comparison_history(results):
    """Save both comparison executions in SQLite."""

    connection = get_db_connection()

    try:
        execution_ids = []

        for result in results:
            metrics = result["metrics"]

            cursor = connection.execute(
                """
                INSERT INTO execution_history (
                    system_prompt,
                    user_prompt,
                    parameters,
                    output,
                    latency_ms,
                    prompt_tokens,
                    completion_tokens,
                    total_tokens
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    result["system_prompt"],
                    result["user_prompt"],
                    json.dumps(result["parameters"]),
                    result["output"],
                    metrics["latency_ms"],
                    metrics["prompt_tokens"],
                    metrics["completion_tokens"],
                    metrics["total_tokens"]
                )
            )

            execution_ids.append(cursor.lastrowid)

        connection.commit()
        return execution_ids

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


@compare_bp.route("/api/compare", methods=["POST"])
def compare_prompts():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Request body must be valid JSON."
        }), 400

    if "prompt_a" not in data or "prompt_b" not in data:
        return jsonify({
            "success": False,
            "error": "Both prompt_a and prompt_b are required."
        }), 400

    if not current_app.config.get("GEMINI_API_KEY"):
        return jsonify({
            "success": False,
            "error": "Gemini API key is not configured."
        }), 503

    try:
        # Generate response for the first prompt
        result_a = generate_comparison(data["prompt_a"])

        # Generate response for the second prompt
        result_b = generate_comparison(data["prompt_b"])

        results = [result_a, result_b]

        # Save both executions in history
        execution_ids = save_comparison_history(results)

        return jsonify({
            "success": True,
            "comparison": {
                "prompt_a": {
                    "execution_id": execution_ids[0],
                    "user_prompt": result_a["user_prompt"],
                    "system_prompt": result_a["system_prompt"],
                    "output": result_a["output"],
                    "parameters": result_a["parameters"],
                    "metrics": result_a["metrics"]
                },
                "prompt_b": {
                    "execution_id": execution_ids[1],
                    "user_prompt": result_b["user_prompt"],
                    "system_prompt": result_b["system_prompt"],
                    "output": result_b["output"],
                    "parameters": result_b["parameters"],
                    "metrics": result_b["metrics"]
                }
            },
            "model": current_app.config["GEMINI_MODEL"]
        }), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        current_app.logger.exception(
            "Prompt comparison failed."
        )

        return jsonify({
            "success": False,
            "error": "Prompt comparison failed. Please check the API configuration and try again."
        }), 502
