from google import genai
from google.genai import types
from flask import current_app

def generate_response(
    system_prompt,
    user_prompt,
    parameters
):
    api_key = current_app.config.get("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("Gemini API key is not configured.")

    client = genai.Client(api_key=api_key)

    config = types.GenerateContentConfig(
        system_instruction=system_prompt or None,
        temperature=parameters["temperature"],
        top_p=parameters["top_p"],
        max_output_tokens=parameters["max_tokens"],
        frequency_penalty=parameters["frequency_penalty"],
        presence_penalty=parameters["presence_penalty"],
        stop_sequences=parameters["stop_sequences"] or None
    )

    response = client.models.generate_content(
        model=current_app.config["GEMINI_MODEL"],
        contents=user_prompt,
        config=config
    )

    return response