
import json
import time

from flask import Blueprint, request, jsonify, current_app

from backend.database.db import get_db_connection
from backend.services.gemini_service import generate_response
from backend.routes.generate import validate_parameters


sweep_bp = Blueprint("sweep", __name__)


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


def save_sweep_history(
    system_prompt,
    user_prompt,
    parameters,
    output,
    metrics
):
    """Save each experiment in SQLite execution history."""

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
                metrics["latency_ms"],
                metrics["prompt_tokens"],
                metrics["completion_tokens"],
                metrics["total_tokens"]
            )
        )

        connection.commit()
        return cursor.lastrowid

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


@sweep_bp.route("/api/sweep", methods=["POST"])
def run_parameter_sweep():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Request body must be valid JSON."
        }), 400

    system_prompt = data.get("system_prompt", "")

    user_prompt = data.get(
        "user_prompt",
        data.get("prompt", "")
    )

    if not isinstance(system_prompt, str):
        return jsonify({
            "success": False,
            "error": "system_prompt must be a string."
        }), 400

    if not isinstance(user_prompt, str) or not user_prompt.strip():
        return jsonify({
            "success": False,
            "error": "A non-empty user_prompt is required."
        }), 400

    parameter = data.get("parameter")
    values = data.get("values")

    if parameter not in ["temperature", "top_p"]:
        return jsonify({
            "success": False,
            "error": "Parameter must be temperature or top_p."
        }), 400

    if not isinstance(values, list) or not values:
        return jsonify({
            "success": False,
            "error": "At least one parameter value is required."
        }), 400

    if len(values) > 10:
        return jsonify({
            "success": False,
            "error": "A maximum of 10 experiments is allowed per sweep."
        }), 400

    try:
        base_parameters = validate_parameters({
            "max_tokens": data.get("max_tokens", 300)
        })

        numeric_values = []

        for value in values:
            if isinstance(value, bool):
                raise ValueError("Parameter values must be numeric.")

            try:
                numeric_values.append(float(value))
            except (ValueError, TypeError):
                raise ValueError("All parameter values must be numeric.")

        results = []

        if not current_app.config.get("GEMINI_API_KEY"):
            return jsonify({
                "success": False,
                "error": "Gemini API key is not configured."
            }), 503

        # Run one experiment for each parameter value.
        for value in numeric_values:

            parameters = base_parameters.copy()
            parameters[parameter] = value

            # Validate the selected parameter.
            parameters = validate_parameters(parameters)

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
                raise RuntimeError(
                    "The model returned an empty response."
                )

            metrics = get_token_metrics(response)
            metrics["latency_ms"] = latency_ms

            execution_id = save_sweep_history(
                system_prompt,
                user_prompt,
                parameters,
                output,
                metrics
            )

            results.append({
                "execution_id": execution_id,
                "parameter_value": value,
                "output": output,
                "parameters": parameters,
                "metrics": metrics
            })

        return jsonify({
            "success": True,
            "parameter": parameter,
            "total_experiments": len(results),
            "model": current_app.config["GEMINI_MODEL"],
            "results": results
        }), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        current_app.logger.exception(
            "Parameter Sweep failed."
        )

        return jsonify({
            "success": False,
            "error": "Parameter Sweep failed. Please check the API configuration and try again."
        }), 502
