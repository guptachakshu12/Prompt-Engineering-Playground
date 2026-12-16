
document.addEventListener("DOMContentLoaded", () => {

    // Existing prompt editor elements
    const systemPromptInput = document.getElementById("system-prompt");
    const userPromptInput = document.getElementById("user-prompt");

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

    // New template elements
    const techniqueSelect = document.getElementById("technique-select");
    const templateSelect = document.getElementById("template-select");
    const templateDescription = document.getElementById("template-description");
    const templateVariables = document.getElementById("template-variables");

    let allTemplates = [];
    let activeTemplate = null;
    let variableValues = {};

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

    // Escape HTML
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // Render Markdown safely
    function renderMarkdown(text) {
        if (!text) return "";

        if (typeof marked === "undefined" ||
            typeof DOMPurify === "undefined") {
            return escapeHTML(text);
        }

        const cleanText = String(text).replace(
            /\\([\\`*_{}\[\]()#+.!>~-])/g,
            "$1"
        );

        return DOMPurify.sanitize(marked.parse(cleanText));
    }

    // Display messages
    function displayMessage(message, type = "info") {
        outputContent.replaceChildren();

        const messageElement = document.createElement("div");
        messageElement.className = `output-message ${type}`;
        messageElement.textContent = message;

        outputContent.appendChild(messageElement);
    }

    // Reset metrics
    function resetMetrics() {
        if (latencyElement) latencyElement.textContent = "--";
        if (tokensElement) tokensElement.textContent = "--";
        if (executionIdElement) executionIdElement.textContent = "--";
    }

    // Load all templates from Flask API
    async function loadTemplates() {

        if (!techniqueSelect || !templateSelect) return;

        try {
            const response = await fetch("/api/templates");

            if (!response.ok) {
                throw new Error("Unable to retrieve templates.");
            }

            const data = await response.json();

            if (!data.success || !Array.isArray(data.templates)) {
                throw new Error("Invalid template data received.");
            }

            allTemplates = data.templates;

            techniqueSelect.disabled = false;

            console.log("Templates loaded:", allTemplates.length);

        } catch (error) {
            console.error("Template loading error:", error);

            techniqueSelect.disabled = true;
            templateSelect.disabled = true;

            if (templateDescription) {
                templateDescription.textContent =
                    "Could not load templates. Please check the backend.";
            }
        }
    }

    // Filter templates according to selected technique
    function filterTemplates() {

        const selectedTechnique = techniqueSelect.value;

        templateSelect.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = selectedTechnique
            ? "Select a template"
            : "Select a technique";

        templateSelect.appendChild(defaultOption);

        const filteredTemplates = allTemplates.filter(
            template => template.technique === selectedTechnique
        );

        filteredTemplates.forEach(template => {

            const option = document.createElement("option");

            option.value = template.id;
            option.textContent = template.name;

            templateSelect.appendChild(option);
        });

        templateSelect.disabled = filteredTemplates.length === 0;

        if (templateDescription) {
            templateDescription.textContent = selectedTechnique
                ? `${filteredTemplates.length} templates available for ${selectedTechnique}.`
                : "Select a technique to explore its templates.";
        }

        activeTemplate = null;
        variableValues = {};

        if (templateVariables) {
            templateVariables.replaceChildren();
        }
    }

    // Detect {{variable}} placeholders
    function findVariables(systemPrompt, userPrompt) {

        const combinedText = `${systemPrompt}\n${userPrompt}`;

        const matches = combinedText.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g);

        return [...new Set(
            Array.from(matches, match => match[1])
        )];
    }

    // Create dynamic variable input fields
    function renderVariableInputs() {

        if (!templateVariables) return;

        templateVariables.replaceChildren();
        variableValues = {};

        if (!activeTemplate) return;

        const variables = findVariables(
            activeTemplate.system_prompt || "",
            activeTemplate.user_prompt || ""
        );

        if (variables.length === 0) return;

        const heading = document.createElement("h4");
        heading.textContent = "Customize Template Variables";
        templateVariables.appendChild(heading);

        const description = document.createElement("p");
        description.textContent = "Enter values to replace the placeholders in your prompts.";
        templateVariables.appendChild(description);

        variables.forEach(variable => {

            const group = document.createElement("div");
            group.className = "parameter-group";

            const label = document.createElement("label");
            label.textContent = variable.replace(/_/g, " ");

            const input = document.createElement("input");
            input.type = "text";
            input.placeholder = `Enter ${variable.replace(/_/g, " ")}`;
            input.dataset.variable = variable;

            input.addEventListener("input", () => {
                variableValues[variable] = input.value;
            });

            group.appendChild(label);
            group.appendChild(input);

            templateVariables.appendChild(group);
        });
    }

    // Fetch and load selected template
    async function loadSelectedTemplate() {

        const templateId = templateSelect.value;

        if (!templateId) return;

        templateSelect.disabled = true;

        if (templateDescription) {
            templateDescription.textContent = "Loading template...";
        }

        try {

            const response = await fetch(
                `/api/templates/${encodeURIComponent(templateId)}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to load template.");
            }

            activeTemplate = data.template;

            systemPromptInput.value = activeTemplate.system_prompt || "";
            userPromptInput.value = activeTemplate.user_prompt || "";

            if (templateDescription) {
                templateDescription.textContent =
                    activeTemplate.description || "No description available.";
            }

            renderVariableInputs();

            console.log("Template loaded:", activeTemplate.name);

        } catch (error) {

            console.error("Template selection error:", error);

            displayMessage(error.message, "error");

        } finally {
            templateSelect.disabled = false;
        }
    }

    // Replace placeholders with user-provided values
    function replaceVariables(text) {

        return text.replace(
            /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
            (match, variable) => {

                const value = variableValues[variable];

                if (value === undefined || !String(value).trim()) {
                    throw new Error(
                        `Please enter a value for "${variable}".`
                    );
                }

                return String(value).trim();
            }
        );
    }

    // Update temperature display
    temperatureInput.addEventListener("input", () => {
        if (temperatureValue) {
            temperatureValue.textContent =
                Number(temperatureInput.value).toFixed(1);
        }
    });

    // Update Top-P display
    topPInput.addEventListener("input", () => {
        if (topPValue) {
            topPValue.textContent =
                Number(topPInput.value).toFixed(2);
        }
    });

    // Validate inputs
    function validateInputs() {

        const temperature = Number(temperatureInput.value);
        const topP = Number(topPInput.value);
        const maxTokens = Number(maxTokensInput.value);

        if (!userPromptInput.value.trim()) {
            throw new Error("Please enter a user prompt.");
        }

        if (!Number.isFinite(temperature) ||
            temperature < 0 || temperature > 2) {
            throw new Error("Temperature must be between 0 and 2.");
        }

        if (!Number.isFinite(topP) || topP < 0 || topP > 1) {
            throw new Error("Top-P must be between 0 and 1.");
        }

        if (!Number.isInteger(maxTokens) || maxTokens < 1) {
            throw new Error("Maximum tokens must be a positive integer.");
        }

        // Resolve template placeholders without changing editor text
        const systemPrompt = replaceVariables(systemPromptInput.value);
        const userPrompt = replaceVariables(userPromptInput.value);

        return {
            systemPrompt,
            userPrompt,
            temperature,
            topP,
            maxTokens
        };
    }

    // Build API payload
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

    // Display generated response
    function displayResponse(data) {

        outputContent.replaceChildren();

        const responseContainer = document.createElement("div");
        responseContainer.className = "generated-response";

        const responseText = document.createElement("div");
        responseText.className = "response-text ai-response";
        responseText.innerHTML = renderMarkdown(data.output);

        responseContainer.appendChild(responseText);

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

    // Display generation metrics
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

    // Generate response
    async function handleGenerate() {

        if (generateButton.disabled) return;

        try {

            const input = validateInputs();
            const payload = buildPayload(input);

            generateButton.disabled = true;
            generateButton.textContent = "Generating...";

            displayMessage(
                "Gemini is generating your response. Please wait...",
                "loading"
            );

            resetMetrics();

            const data = await API.generateResponse(payload);

            if (!data.success || typeof data.output !== "string") {
                throw new Error(
                    data.error || "Invalid response received from backend."
                );
            }

            displayResponse(data);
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

            generateButton.disabled = false;
            generateButton.textContent = "✦ Generate Response";
        }
    }

    // Template selection events
    if (techniqueSelect && templateSelect) {

        techniqueSelect.addEventListener("change", filterTemplates);

        templateSelect.addEventListener(
            "change",
            loadSelectedTemplate
        );

        loadTemplates();
    }

    generateButton.addEventListener("click", handleGenerate);

    console.log("PromptLab Playground initialized.");
});
