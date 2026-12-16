
document.addEventListener("DOMContentLoaded", () => {



    const techniqueSelect = document.getElementById("sweep-technique");
    const templateSelect = document.getElementById("sweep-template");
    const templateDescription = document.getElementById("sweep-template-description");
    const variablesContainer = document.getElementById("sweep-template-variables");

    const systemPromptInput = document.getElementById("sweep-system-prompt");
    const userPromptInput = document.getElementById("sweep-prompt");

    const modelSelect = document.getElementById("sweep-model");
    const parameterSelect = document.getElementById("sweep-parameter");
    const valuesInput = document.getElementById("sweep-values");
    const maxTokensInput = document.getElementById("sweep-max-tokens");

    const sweepButton = document.getElementById("sweep-btn");
    const resultsContainer = document.getElementById("sweep-results");



    if (
        !sweepButton ||
        !userPromptInput ||
        !parameterSelect ||
        !valuesInput ||
        !resultsContainer
    ) {
        console.error("Parameter Sweep: Required HTML elements are missing.");
        return;
    }



    let templates = [];
    let selectedTemplate = null;
    let templateVariables = {};



    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }


    function getTemplateId(template) {
        return template.id ?? template.template_id ?? template._id;
    }


    function getTemplateName(template) {
        return template.name ??
            template.title ??
            template.template_name ??
            "Untitled Template";
    }


    function getTemplateSystemPrompt(template) {
        return template.system_prompt ??
            template.systemPrompt ??
            "";
    }


    function getTemplateUserPrompt(template) {
        return template.user_prompt ??
            template.userPrompt ??
            template.prompt_template ??
            template.prompt ??
            template.content ??
            "";
    }


    function getTemplateDescription(template) {
        return template.description ??
            "Predefined prompt template.";
    }


    function extractTemplates(response) {

        if (Array.isArray(response)) return response;

        if (Array.isArray(response?.templates)) {
            return response.templates;
        }

        if (Array.isArray(response?.data)) {
            return response.data;
        }

        if (Array.isArray(response?.data?.templates)) {
            return response.data.templates;
        }

        return [];
    }


    function getVariableNames(systemPrompt, userPrompt) {

        const combined = `${systemPrompt} ${userPrompt}`;

        const matches = combined.match(/\{\{\s*[\w.-]+\s*\}\}/g) || [];

        return [...new Set(
            matches.map(item =>
                item.replace(/[{}]/g, "").trim()
            )
        )];
    }


    function replaceVariables(text) {

        return String(text ?? "").replace(
            /\{\{\s*([\w.-]+)\s*\}\}/g,
            (match, variable) => templateVariables[variable] ?? match
        );
    }


    function getRenderedMarkdown(content) {

        if (typeof window.renderMarkdown === "function") {
            return window.renderMarkdown(content);
        }

        if (window.marked && window.DOMPurify) {
            return window.DOMPurify.sanitize(
                window.marked.parse(String(content ?? ""))
            );
        }

        return escapeHTML(content).replace(/\n/g, "<br>");
    }


    function showMessage(message, type = "error") {

        resultsContainer.innerHTML = `
            <div class="panel">
                <p class="${type === "error" ? "error-message" : "config-description"}">
                    ${escapeHTML(message)}
                </p>
            </div>
        `;
    }


    async function loadTemplates() {

        if (
            !templateSelect ||
            typeof window.API?.getTemplates !== "function"
        ) {
            console.warn("Template API is not available.");
            return;
        }

        try {

            const response = await window.API.getTemplates();

            templates = extractTemplates(response);

            templateSelect.innerHTML = `
                <option value="">Select a template</option>
            `;

            templates.forEach(template => {

                const id = getTemplateId(template);

                if (id === undefined || id === null) return;

                const option = document.createElement("option");

                option.value = id;
                option.textContent = getTemplateName(template);

                templateSelect.appendChild(option);
            });

            templateSelect.disabled = templates.length === 0;

            if (!templates.length) {

                templateSelect.innerHTML = `
                    <option value="">No templates available</option>
                `;
            }

            console.log("Parameter Sweep templates loaded:", templates.length);

            // Apply the currently selected technique.
            filterTemplatesByTechnique();

        } catch (error) {

            console.error("Failed to load templates:", error);

            templateSelect.innerHTML = `
                <option value="">Unable to load templates</option>
            `;

            templateSelect.disabled = true;
        }
    }


    function filterTemplatesByTechnique() {

        if (!techniqueSelect || !templateSelect) return;

        const technique = techniqueSelect.value;

        const matchingTemplates = templates.filter(template => {

            const templateTechnique =
                template.technique ??
                template.prompt_technique ??
                template.technique_name;

            return !technique ||
                !templateTechnique ||
                String(templateTechnique).toLowerCase() === technique.toLowerCase();
        });

        templateSelect.innerHTML = `
            <option value="">Select a template</option>
        `;

        matchingTemplates.forEach(template => {

            const id = getTemplateId(template);

            if (id === undefined || id === null) return;

            const option = document.createElement("option");

            option.value = id;
            option.textContent = getTemplateName(template);

            templateSelect.appendChild(option);
        });

        templateSelect.disabled = matchingTemplates.length === 0;

        if (!matchingTemplates.length) {

            templateSelect.innerHTML = `
                <option value="">No matching templates</option>
            `;
        }

        selectedTemplate = null;
        templateVariables = {};

        if (templateDescription) {
            templateDescription.textContent = technique
                ? "Select a predefined template for this experiment."
                : "Select a technique to explore its templates.";
        }

        if (variablesContainer) {
            variablesContainer.innerHTML = "";
        }
    }


    // ==========================================
    // RENDER TEMPLATE VARIABLES
    // ==========================================

    function renderTemplateVariables() {

        if (!variablesContainer || !selectedTemplate) return;

        const systemPrompt = getTemplateSystemPrompt(selectedTemplate);
        const userPrompt = getTemplateUserPrompt(selectedTemplate);

        const variableNames = getVariableNames(
            systemPrompt,
            userPrompt
        );

        templateVariables = {};

        if (!variableNames.length) {
            variablesContainer.innerHTML = "";
            return;
        }

        variablesContainer.innerHTML = `
            <h4>Template Variables</h4>

            <p class="config-description">
                Enter values to replace the placeholders in your prompt.
            </p>

            ${variableNames.map(variable => `
                <div class="config-group">

                    <label for="sweep-variable-${escapeHTML(variable)}">
                        ${escapeHTML(variable)}
                    </label>

                    <input
                        type="text"
                        id="sweep-variable-${escapeHTML(variable)}"
                        data-variable="${escapeHTML(variable)}"
                        placeholder="Enter ${escapeHTML(variable)}..."
                    >

                </div>
            `).join("")}
        `;

        variablesContainer.querySelectorAll("[data-variable]").forEach(input => {

            input.addEventListener("input", () => {

                const variable = input.dataset.variable;

                templateVariables[variable] = input.value;

                updatePromptFields();
            });

        });
    }



    function updatePromptFields() {

        if (!selectedTemplate) return;

        const systemPrompt = getTemplateSystemPrompt(selectedTemplate);
        const userPrompt = getTemplateUserPrompt(selectedTemplate);

        if (systemPromptInput) {
            systemPromptInput.value = replaceVariables(systemPrompt);
        }

        userPromptInput.value = replaceVariables(userPrompt);
    }



    async function selectTemplate() {

        if (!templateSelect) return;

        const selectedId = templateSelect.value;

        if (!selectedId) {

            selectedTemplate = null;
            templateVariables = {};

            if (variablesContainer) {
                variablesContainer.innerHTML = "";
            }

            if (templateDescription) {
                templateDescription.textContent =
                    "Select a template to get started.";
            }

            return;
        }

        try {

            let template = templates.find(item =>
                String(getTemplateId(item)) === String(selectedId)
            );

            if (typeof window.API?.getTemplateById === "function") {

                const response = await window.API.getTemplateById(selectedId);

                template =
                    response?.template ??
                    response?.data?.template ??
                    response?.data ??
                    response ??
                    template;
            }

            if (!template) {
                throw new Error("Selected template could not be found.");
            }

            selectedTemplate = template;
            templateVariables = {};

            if (templateDescription) {
                templateDescription.textContent =
                    getTemplateDescription(template);
            }

            renderTemplateVariables();
            updatePromptFields();

        } catch (error) {

            console.error("Template selection failed:", error);

            showMessage("Unable to load the selected template.");
        }
    }


    // ==========================================
    // VALIDATE PARAMETER VALUES
    // ==========================================

    function getParameterValues() {

        const parameter = parameterSelect.value;

        const rawValues = valuesInput.value.trim();

        if (!rawValues) {
            throw new Error("Please enter parameter values.");
        }

        const parts = rawValues.split(",");

        const values = parts.map(value => {

            if (!value.trim()) {
                throw new Error("Please enter valid numbers separated by commas.");
            }

            const number = Number(value.trim());

            if (!Number.isFinite(number)) {
                throw new Error("Please enter only valid numeric values.");
            }

            return number;
        });

        if (parameter === "temperature" &&
            values.some(value => value < 0 || value > 2)) {

            throw new Error("Temperature values must be between 0 and 2.");
        }

        if (parameter === "top_p" &&
            values.some(value => value < 0 || value > 1)) {

            throw new Error("Top P values must be between 0 and 1.");
        }

        if (values.length > 10) {
            throw new Error("A maximum of 10 experiments is allowed.");
        }

        return [...new Set(values)];
    }


    // ==========================================
    // RENDER EXPERIMENT RESULTS
    // ==========================================

    function renderResults(response) {

        const results =
            response?.results ??
            response?.sweep_results ??
            response?.data?.results ??
            response?.data?.sweep_results ??
            [];

        if (!Array.isArray(results) || results.length === 0) {

            showMessage(
                "No experiment results were returned. Check the API response."
            );

            console.warn("Unexpected sweep response:", response);

            return;
        }

        resultsContainer.innerHTML = results.map((result, index) => {

            const metrics = result.metrics ?? {};

            const parameterValue =
                result.parameter_value ??
                result.value ??
                result.parameterValue ??
                "--";

            const output =
                result.output ??
                result.response ??
                result.generated_text ??
                result.answer ??
                "";

            const latency =
                metrics.latency_ms ??
                result.latency_ms ??
                "--";

            const tokens =
                metrics.total_tokens ??
                metrics.total_token_count ??
                result.total_tokens ??
                "--";

            const executionId =
                result.execution_id ??
                result.executionId ??
                "--";

            return `
                <div class="panel comparison-result-card">

                    <div class="panel-header">

                        <h3>Experiment ${index + 1}</h3>

                        <span class="panel-tag">
                            ${escapeHTML(response.parameter ?? parameterSelect.value)}:
                            ${escapeHTML(parameterValue)}
                        </span>

                    </div>

                    <div class="comparison-output">

                        <strong>AI Response</strong>

                        <div class="response-text markdown-content">
                            ${getRenderedMarkdown(output)}
                        </div>

                        <button
                            class="secondary-btn sweep-copy-btn"
                            data-copy-index="${index}">
                            Copy Response
                        </button>

                    </div>

                    <div class="metrics-container">

                        <div class="metric">
                            <span>Latency</span>
                            <strong>
                                ${escapeHTML(latency)}${latency === "--" ? "" : " ms"}
                            </strong>
                        </div>

                        <div class="metric">
                            <span>Total Tokens</span>
                            <strong>${escapeHTML(tokens)}</strong>
                        </div>

                        <div class="metric">
                            <span>Execution ID</span>
                            <strong>${escapeHTML(executionId)}</strong>
                        </div>

                    </div>

                </div>
            `;
        }).join("");


        // ======================================
        // COPY INDIVIDUAL RESPONSES
        // ======================================

        resultsContainer.querySelectorAll(".sweep-copy-btn").forEach(button => {

            button.addEventListener("click", async () => {

                const index = Number(button.dataset.copyIndex);

                const result = results[index];

                const output =
                    result.output ??
                    result.response ??
                    result.generated_text ??
                    result.answer ??
                    "";

                try {

                    await navigator.clipboard.writeText(String(output));

                    button.textContent = "Copied!";

                    setTimeout(() => {
                        button.textContent = "Copy Response";
                    }, 2000);

                } catch (error) {

                    console.error("Copy failed:", error);

                    button.textContent = "Copy failed";
                }
            });

        });

        console.log("Parameter Sweep results:", results);
    }


    // ==========================================
    // RUN PARAMETER SWEEP
    // ==========================================

    async function runSweep() {

        const systemPrompt = systemPromptInput?.value.trim() ?? "";
        const userPrompt = userPromptInput.value.trim();

        if (!userPrompt) {

            alert("Please enter a user prompt before running experiments.");

            userPromptInput.focus();

            return;
        }

        let values;

        try {

            values = getParameterValues();

        } catch (error) {

            alert(error.message);

            return;
        }

        const maxTokens = Number(maxTokensInput?.value ?? 300);

        if (!Number.isInteger(maxTokens) || maxTokens < 1) {

            alert("Max Tokens must be a positive whole number.");

            return;
        }

        const parameter = parameterSelect.value;

        const payload = {

            prompt: userPrompt,
            system_prompt: systemPrompt,
            user_prompt: userPrompt,

            parameter: parameter,
            values: values,

            model: modelSelect?.value ?? "gemini",

            max_tokens: maxTokens
        };


        // ======================================
        // LOADING STATE
        // ======================================

        sweepButton.disabled = true;
        sweepButton.textContent = "Running Experiments...";

        resultsContainer.innerHTML = `
            <div class="panel empty-state">

                <h3>Running experiments...</h3>

                <p>
                    Generating responses for ${values.length}
                    parameter values. Please wait.
                </p>

            </div>
        `;


        // ======================================
        // API REQUEST
        // ======================================

        try {

            if (typeof window.API?.runParameterSweep !== "function") {

                throw new Error(
                    "Parameter Sweep API is not available. Check api.js."
                );
            }

            const response = await window.API.runParameterSweep(payload);

            if (response?.success === false) {

                throw new Error(
                    response.error ??
                    response.message ??
                    "Parameter Sweep failed."
                );
            }

            renderResults(response);

        } catch (error) {

            console.error("Parameter Sweep error:", error);

            showMessage(
                error.message ||
                "Unable to run Parameter Sweep. Please try again."
            );

        } finally {

            sweepButton.disabled = false;

            sweepButton.textContent = "⚙ Run Experiments";
        }
    }


    // ==========================================
    // EVENT LISTENERS
    // ==========================================

    if (techniqueSelect) {

        techniqueSelect.addEventListener(
            "change",
            filterTemplatesByTechnique
        );
    }

    if (templateSelect) {

        templateSelect.addEventListener(
            "change",
            selectTemplate
        );
    }

    sweepButton.addEventListener("click", runSweep);


    // ==========================================
    // INITIALIZE
    // ==========================================

    loadTemplates();

    console.log("PromptLab Parameter Sweep initialized.");

});
