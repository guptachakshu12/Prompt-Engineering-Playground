
document.addEventListener("DOMContentLoaded", () => {



    const systemPromptInput = document.getElementById("system-prompt");
    const userPromptInput = document.getElementById("user-prompt");

    const modelSelect = document.getElementById("model-select");

    const temperatureInput = document.getElementById("temperature");
    const topPInput = document.getElementById("top-p");
    const maxTokensInput = document.getElementById("max-tokens");

    const temperatureValue = document.getElementById("temperature-value");
    const topPValue = document.getElementById("top-p-value");

    const generateButton = document.getElementById("generate-btn");

    const outputContent = document.getElementById("output-content");

    const latencyElement = document.getElementById("latency");
    const tokensElement = document.getElementById("tokens");
    const executionIdElement = document.getElementById("execution-id");


    const requiredElements = [
        systemPromptInput,
        userPromptInput,
        temperatureInput,
        topPInput,
        maxTokensInput,
        generateButton,
        outputContent
    ];

    if (requiredElements.some(element => !element)) {
        console.error("Playground: Required HTML elements are missing.");
        return;
    }

    if (!window.API || typeof API.generateResponse !== "function") {
        console.error("Playground: API service is not initialized.");
        return;
    }



    temperatureInput.addEventListener("input", () => {

        temperatureValue.textContent = Number(
            temperatureInput.value
        ).toFixed(1);

    });


    topPInput.addEventListener("input", () => {

        topPValue.textContent = Number(
            topPInput.value
        ).toFixed(2);

    });


    function displayMessage(message, type = "info") {

        outputContent.replaceChildren();

        const messageElement = document.createElement("div");

        messageElement.className = `output-message ${type}`;
        messageElement.textContent = message;

        outputContent.appendChild(messageElement);

    }


    function resetMetrics() {

        if (latencyElement) {
            latencyElement.textContent = "--";
        }

        if (tokensElement) {
            tokensElement.textContent = "--";
        }

        if (executionIdElement) {
            executionIdElement.textContent = "--";
        }

    }

    function validateInputs() {

        const userPrompt = userPromptInput.value.trim();

        if (!userPrompt) {
            throw new Error("Please enter a user prompt.");
        }

        const temperature = Number(temperatureInput.value);
        const topP = Number(topPInput.value);
        const maxTokens = Number(maxTokensInput.value);

        if (!Number.isFinite(temperature) ||
            temperature < 0 || temperature > 2) {
            throw new Error("Temperature must be between 0 and 2.");
        }

        if (!Number.isFinite(topP) ||
            topP < 0 || topP > 1) {
            throw new Error("Top-P must be between 0 and 1.");
        }

        if (!Number.isInteger(maxTokens) || maxTokens < 1) {
            throw new Error("Maximum tokens must be a positive integer.");
        }

        return {
            systemPrompt: systemPromptInput.value.trim(),
            userPrompt,
            temperature,
            topP,
            maxTokens
        };

    }


    function buildPayload(input) {

        return {

            system_prompt: input.systemPrompt,

            user_prompt: input.userPrompt,

            params: {

                temperature: input.temperature,

                top_p: input.topP,

                max_tokens: input.maxTokens,

                frequency_penalty: 0,

                presence_penalty: 0,

                stop_sequences: []

            }

        };

    }

    function displayResponse(data) {

        outputContent.replaceChildren();

        const responseContainer = document.createElement("div");

        responseContainer.className = "generated-response";

        const responseText = document.createElement("p");

        responseText.className = "response-text";

        responseText.textContent = data.output;

        responseContainer.appendChild(responseText);


        // Copy response button

        const copyButton = document.createElement("button");

        copyButton.type = "button";
        copyButton.className = "secondary-btn";
        copyButton.textContent = "Copy Response";

        copyButton.addEventListener("click", async () => {

            try {

                await navigator.clipboard.writeText(data.output);

                copyButton.textContent = "Copied!";

            } catch (error) {

                console.error("Copy failed:", error);

                copyButton.textContent = "Copy failed";

            }

        });

        responseContainer.appendChild(copyButton);

        outputContent.appendChild(responseContainer);

    }



    function displayMetrics(data) {

        const metrics = data.metrics || {};

        if (latencyElement) {

            latencyElement.textContent =
                `${metrics.latency_ms ?? "--"} ms`;

        }

        if (tokensElement) {

            tokensElement.textContent =
                metrics.total_tokens ?? "--";

        }

        if (executionIdElement) {

            executionIdElement.textContent =
                data.execution_id ?? "--";

        }

    }

    async function handleGenerate() {

        if (generateButton.disabled) {
            return;
        }

        try {

            // Validate user input

            const input = validateInputs();

            // Prepare request

            const payload = buildPayload(input);

            // Show loading state

            generateButton.disabled = true;

            generateButton.textContent = "Generating...";

            displayMessage(
                "Gemini is generating your response. Please wait...",
                "loading"
            );

            resetMetrics();

            // Call Flask API

            const data = await API.generateResponse(payload);

            if (!data.success || typeof data.output !== "string") {
                throw new Error("Invalid response received from the backend.");
            }

            // Display response

            displayResponse(data);

            // Display metrics

            displayMetrics(data);

            console.log("Generation successful:", data);

        } catch (error) {

            console.error("Generation error:", error);

            displayMessage(
                error.message || "Something went wrong. Please try again.",
                "error"
            );

            resetMetrics();

        } finally {

            // Restore button

            generateButton.disabled = false;

            generateButton.textContent = "✦ Generate Response";

        }

    }


    generateButton.addEventListener("click", handleGenerate);


    console.log("PromptLab Playground initialized.");

});
