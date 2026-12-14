
import json
import time

from flask import Blueprint, request, jsonify, current_app

from backend.database.db import get_db_connection
from backend.services.gemini_service import generate_response


generate_bp = Blueprint("generate", __name__)


def validate_parameters(parameters):
    """Validate and normalize generation parameters."""

    if not isinstance(parameters, dict):
        raise ValueError("Parameters must be a JSON object.")

    result = {
        "temperature": parameters.get("temperature", 0.7),
        "top_p": parameters.get("top_p", 0.95),
        "max_tokens": parameters.get("max_tokens", 1024),
        "frequency_penalty": parameters.get("frequency_penalty", 0.0),
        "presence_penalty": parameters.get("presence_penalty", 0.0),
        "stop_sequences": parameters.get("stop_sequences", [])
    }

    for field in ["temperature", "top_p",
                  "frequency_penalty", "presence_penalty"]:
        try:
            result[field] = float(result[field])
        except (ValueError, TypeError):
            raise ValueError(f"{field} must be a number.")

    try:
        result["max_tokens"] = int(result["max_tokens"])
    except (ValueError, TypeError):
        raise ValueError("max_tokens must be an integer.")

    if not 0 <= result["temperature"] <= 2:
        raise ValueError("Temperature must be between 0 and 2.")

    if not 0 <= result["top_p"] <= 1:
        raise ValueError("Top-p must be between 0 and 1.")

    if result["max_tokens"] < 1:
        raise ValueError("Max tokens must be at least 1.")

    for field in ["frequency_penalty", "presence_penalty"]:
        if not -2 <= result[field] <= 2:
            raise ValueError(f"{field} must be between -2 and 2.")

    if not isinstance(result["stop_sequences"], list):
        raise ValueError("stop_sequences must be a list.")

    if not all(isinstance(item, str) for item in result["stop_sequences"]):
        raise ValueError("Every stop sequence must be a string.")

    return result


@generate_bp.route("/api/generate", methods=["POST"])
def generate():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Request body must be valid JSON."
        }), 400

    system_prompt = data.get("system_prompt", "")
    user_prompt = data.get("user_prompt", data.get("prompt", ""))

    if not isinstance(system_prompt, str):
        return jsonify({"error": "system_prompt must be a string."}), 400

    if not isinstance(user_prompt, str) or not user_prompt.strip():
        return jsonify({
            "error": "A non-empty user_prompt is required."
        }), 400

    try:
        parameters = validate_parameters(data.get("params", {}))
    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    if not current_app.config.get("GEMINI_API_KEY"):
        return jsonify({
            "error": "Gemini API key is not configured."
        }), 503

    start_time = time.perf_counter()

    try:
        response = generate_response(
            system_prompt,
            user_prompt,
            parameters
        )

        output = response.text or ""

        if not output:
            return jsonify({
                "error": "The model returned an empty response."
            }), 502

        latency_ms = round(
            (time.perf_counter() - start_time) * 1000,
            2
        )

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

        connection = get_db_connection()

        try:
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
                    system_prompt,
                    user_prompt,
                    json.dumps(parameters),
                    output,
                    latency_ms,
                    prompt_tokens,
                    completion_tokens,
                    total_tokens
                )
            )

            execution_id = cursor.lastrowid
            connection.commit()

        finally:
            connection.close()

        return jsonify({
            "success": True,
            "execution_id": execution_id,
            "model": current_app.config["GEMINI_MODEL"],
            "output": output,
            "metrics": {
                "latency_ms": latency_ms,
                "prompt_tokens": prompt_tokens,
                "completion_tokens": completion_tokens,
                "total_tokens": total_tokens
            },
            "parameters": parameters
        }), 200

    except Exception:
        current_app.logger.exception("Prompt generation failed.")

        return jsonify({
            "error": "Prompt generation failed. Please check the API configuration and try again."
        }), 502
