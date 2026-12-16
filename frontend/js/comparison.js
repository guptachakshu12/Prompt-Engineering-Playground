
document.addEventListener("DOMContentLoaded", () => {

    // Prompt inputs
    const promptAInput = document.getElementById("compare-prompt-a");
    const promptBInput = document.getElementById("compare-prompt-b");

    const systemAInput = document.getElementById("compare-system-a");
    const systemBInput = document.getElementById("compare-system-b");

    // Technique selectors
    const techniqueA = document.getElementById("compare-technique-a");
    const techniqueB = document.getElementById("compare-technique-b");

    // Template selectors
    const templateA = document.getElementById("compare-template-a");
    const templateB = document.getElementById("compare-template-b");

    // Dynamic variable containers
    const variablesA = document.getElementById("compare-variables-a");
    const variablesB = document.getElementById("compare-variables-b");

    // Model configuration
    const modelSelect = document.getElementById("compare-model");
    const temperatureInput = document.getElementById("compare-temperature");
    const topPInput = document.getElementById("compare-top-p");
    const maxTokensInput = document.getElementById("compare-max-tokens");

    // Parameter labels
    const temperatureValue = document.getElementById("compare-temperature-value");
    const topPValue = document.getElementById("compare-top-p-value");

    // Button and results
    const compareButton = document.getElementById("compare-btn");
    const resultsContainer = document.getElementById("comparison-results");

    // Validate required HTML elements
    if (
        !promptAInput || !promptBInput ||
        !systemAInput || !systemBInput ||
        !techniqueA || !techniqueB ||
        !templateA || !templateB ||
        !variablesA || !variablesB ||
        !temperatureInput || !topPInput ||
        !maxTokensInput || !compareButton ||
        !resultsContainer
    ) {
        console.error("Comparison elements not found.");
        return;
    }

    // Store templates and independent prompt states
    let allTemplates = [];

    const promptStates = {
        a: {
            activeTemplate: null,
            variableValues: {}
        },
        b: {
            activeTemplate: null,
            variableValues: {}
        }
    };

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
            return escapeHTML(text).replace(/\n/g, "<br>");
        }

        const html = marked.parse(String(text));
        return DOMPurify.sanitize(html);
    }

    // Update parameter labels
    temperatureInput.addEventListener("input", () => {
        if (temperatureValue) {
            temperatureValue.textContent = temperatureInput.value;
        }
    });

    topPInput.addEventListener("input", () => {
        if (topPValue) {
            topPValue.textContent = topPInput.value;
        }
    });

    // Fetch all templates from backend
    async function loadTemplates() {
        try {
            const response = await fetch("/api/templates");

            if (!response.ok) {
                throw new Error("Unable to fetch templates.");
            }

            const data = await response.json();

            if (!data.success || !Array.isArray(data.templates)) {
                throw new Error(data.error || "Invalid templates response.");
            }

            allTemplates = data.templates;

            filterTemplates("a");
            filterTemplates("b");

            console.log("Comparison templates loaded:", allTemplates);

        } catch (error) {
            console.error("Template loading error:", error);

            templateA.innerHTML = '<option value="">Templates unavailable</option>';
            templateB.innerHTML = '<option value="">Templates unavailable</option>';
        }
    }

    // Filter templates according to selected technique
    function filterTemplates(side) {
        const techniqueSelect = side === "a" ? techniqueA : techniqueB;
        const templateSelect = side === "a" ? templateA : templateB;
        const variableContainer = side === "a" ? variablesA : variablesB;

        const state = promptStates[side];

        const selectedTechnique = techniqueSelect.value;

        const filteredTemplates = allTemplates.filter(template =>
            template.technique === selectedTechnique
        );

        templateSelect.innerHTML = '<option value="">Select a template</option>';

        filteredTemplates.forEach(template => {
            const option = document.createElement("option");
            option.value = template.id;
            option.textContent = template.name;
            templateSelect.appendChild(option);
        });

        templateSelect.disabled = filteredTemplates.length === 0;

        // Reset the selected template for this side
        state.activeTemplate = null;
        state.variableValues = {};

        variableContainer.innerHTML = "";

        if (side === "a") {
            systemAInput.value = "";
            promptAInput.value = "";
        } else {
            systemBInput.value = "";
            promptBInput.value = "";
        }
    }

    // Find template variables such as {{topic}}
    function findVariables(systemPrompt, userPrompt) {
        const combinedText = `${systemPrompt || ""} ${userPrompt || ""}`;

        const matches = combinedText.match(/\{\{\s*[\w]+\s*\}\}/g) || [];

        return [...new Set(matches.map(variable =>
            variable.replace(/[{}]/g, "").trim()
        ))];
    }

    // Render dynamic variable inputs
    function renderVariableInputs(side, variables) {
        const container = side === "a" ? variablesA : variablesB;
        const state = promptStates[side];

        state.variableValues = {};

        if (variables.length === 0) {
            container.innerHTML = "";
            return;
        }

        container.innerHTML = `
            <div class="template-variable-section">
                <h4>Template Variables</h4>
                <p>Enter values for the selected template.</p>

                ${variables.map(variable => `
                    <div class="form-group">
                        <label for="compare-${side}-var-${escapeHTML(variable)}">
                            ${escapeHTML(variable)}
                        </label>

                        <input
                            type="text"
                            class="form-control"
                            id="compare-${side}-var-${escapeHTML(variable)}"
                            data-variable="${escapeHTML(variable)}"
                            placeholder="Enter ${escapeHTML(variable)}"
                        >
                    </div>
                `).join("")}
            </div>
        `;

        variables.forEach(variable => {
            const input = container.querySelector(
                `[data-variable="${CSS.escape(variable)}"]`
            );

            if (input) {
                input.addEventListener("input", () => {
                    state.variableValues[variable] = input.value.trim();
                });
            }
        });
    }

    // Load selected template details
    async function loadSelectedTemplate(side) {
        const templateSelect = side === "a" ? templateA : templateB;
        const systemInput = side === "a" ? systemAInput : systemBInput;
        const promptInput = side === "a" ? promptAInput : promptBInput;

        const state = promptStates[side];
        const templateId = templateSelect.value;

        const variableContainer = side === "a" ? variablesA : variablesB;

        if (!templateId) {
            state.activeTemplate = null;
            state.variableValues = {};
            systemInput.value = "";
            promptInput.value = "";
            variableContainer.innerHTML = "";
            return;
        }

        try {
            templateSelect.disabled = true;

            const response = await fetch(
                `/api/templates/${encodeURIComponent(templateId)}`
            );

            if (!response.ok) {
                throw new Error("Unable to load selected template.");
            }

            const data = await response.json();

            if (!data.success || !data.template) {
                throw new Error(data.error || "Template details not found.");
            }

            const template = data.template;

            state.activeTemplate = template;

            systemInput.value = template.system_prompt || "";
            promptInput.value = template.user_prompt || "";

            const variables = findVariables(
                template.system_prompt,
                template.user_prompt
            );

            renderVariableInputs(side, variables);

            console.log(`Template loaded for Prompt ${side.toUpperCase()}:`, template);

        } catch (error) {
            console.error("Template selection error:", error);
            alert(error.message);

        } finally {
            templateSelect.disabled = false;
        }
    }

    // Replace template variables with entered values
    function replaceVariables(text, side) {
        const state = promptStates[side];

        return String(text || "").replace(
            /\{\{\s*([\w]+)\s*\}\}/g,
            (match, variable) => {
                const value = state.variableValues[variable];

                if (!value) {
                    throw new Error(
                        `Please enter a value for "${variable}" in Prompt ${side.toUpperCase()}.`
                    );
                }

                return value;
            }
        );
    }

    // Prepare final prompt
    function preparePrompt(side) {
        const systemInput = side === "a" ? systemAInput : systemBInput;
        const promptInput = side === "a" ? promptAInput : promptBInput;

        const systemPrompt = replaceVariables(systemInput.value, side);
        const userPrompt = replaceVariables(promptInput.value, side);

        if (!userPrompt.trim()) {
            throw new Error(`Please enter a user prompt for Prompt ${side.toUpperCase()}.`);
        }

        return {
            system_prompt: systemPrompt,
            user_prompt: userPrompt
        };
    }

    // Create comparison result card
    
    function createResultCard(title, result, technique, side) {

        const metrics = result.metrics || {};

        return `
            <div class="panel comparison-result-card">

                <div class="panel-header">
                    <h3>${escapeHTML(title)}</h3>
                    <span class="panel-tag">RESULT</span>
                </div>

                <div class="comparison-prompt">

                    <strong>Prompt Technique</strong>
                    <p>${escapeHTML(technique)}</p>

                    <strong>System Prompt</strong>
                    <p>${escapeHTML(result.system_prompt || "Not provided")}</p>

                    <strong>User Prompt</strong>
                    <p>${escapeHTML(result.user_prompt || "")}</p>

                </div>

                <div class="comparison-output">

                    <strong>AI Response</strong>

                    <div class="response-text ai-response markdown-content">
                        ${renderMarkdown(result.output)}
                    </div>

                    <button
                        class="secondary-btn copy-comparison-response"
                        data-copy-side="${side}">
                        Copy Response
                    </button>

                </div>

                <div class="metrics-container">

                    <div class="metric">
                        <span>Latency</span>
                        <strong>${escapeHTML(metrics.latency_ms ?? "--")} ms</strong>
                    </div>

                    <div class="metric">
                        <span>Total Tokens</span>
                        <strong>${escapeHTML(metrics.total_tokens ?? "--")}</strong>
                    </div>

                    <div class="metric">
                        <span>Execution ID</span>
                        <strong>${escapeHTML(result.execution_id ?? "--")}</strong>
                    </div>

                </div>

            </div>
        `;
    }


    // Compare prompts
    compareButton.addEventListener("click", async () => {

        let preparedA;
        let preparedB;

        try {
            preparedA = preparePrompt("a");
            preparedB = preparePrompt("b");

        } catch (error) {
            alert(error.message);
            return;
        }

        const selectedTechniqueA = techniqueA.value || "Not selected";
        const selectedTechniqueB = techniqueB.value || "Not selected";

        const temperature = Number(temperatureInput.value);
        const topP = Number(topPInput.value);
        const maxTokens = Number(maxTokensInput.value);

        // Validate model parameters
        if (
            !Number.isFinite(temperature) ||
            temperature < 0 ||
            temperature > 2 ||
            !Number.isFinite(topP) ||
            topP < 0 ||
            topP > 1 ||
            !Number.isInteger(maxTokens) ||
            maxTokens < 1
        ) {
            alert("Please enter valid model parameters.");
            return;
        }

        if (typeof window.API?.comparePrompts !== "function") {
            alert("Comparison API is not available. Check api.js.");
            return;
        }

        compareButton.disabled = true;
        compareButton.textContent = "Comparing...";

        resultsContainer.innerHTML = `
            <div class="panel">
                <p>Generating responses for both prompts. Please wait...</p>
            </div>
        `;

        try {
            const params = {
                temperature,
                top_p: topP,
                max_tokens: maxTokens
            };

            const payload = {
                prompt_a: {
                    system_prompt: preparedA.system_prompt,
                    user_prompt: preparedA.user_prompt,
                    params: { ...params }
                },
                prompt_b: {
                    system_prompt: preparedB.system_prompt,
                    user_prompt: preparedB.user_prompt,
                    params: { ...params }
                }
            };

            console.log("Comparison payload:", payload);

            const data = await window.API.comparePrompts(payload);

            if (!data.success || !data.comparison) {
                throw new Error(data.error || "Comparison failed.");
            }

            const resultA = data.comparison.prompt_a;
            const resultB = data.comparison.prompt_b;

            resultsContainer.innerHTML = `
    ${createResultCard("Prompt A", resultA, selectedTechniqueA, "a")}
    ${createResultCard("Prompt B", resultB, selectedTechniqueB, "b")}
`;

// Copy response functionality
const copyButtons = resultsContainer.querySelectorAll(
    ".copy-comparison-response"
);

copyButtons.forEach(button => {

    button.addEventListener("click", async () => {

        const output = button.dataset.copySide === "a"
            ? resultA.output
            : resultB.output;

        try {
            await navigator.clipboard.writeText(output || "");

            button.textContent = "Copied!";

            setTimeout(() => {
                button.textContent = "Copy Response";
            }, 2000);

        } catch (error) {
            console.error("Copy failed:", error);
            alert("Unable to copy response.");
        }

    });

});

            console.log("Prompt comparison completed:", data);

        } catch (error) {
            console.error("Comparison Error:", error);

            resultsContainer.innerHTML = `
                <div class="panel">
                    <h3>Comparison Failed</h3>
                    <p>${escapeHTML(error.message)}</p>
                </div>
            `;

        } finally {
            compareButton.disabled = false;
            compareButton.textContent = "⇄ Compare Responses";
        }
    });

    // Listen for technique changes
    techniqueA.addEventListener("change", () => filterTemplates("a"));
    techniqueB.addEventListener("change", () => filterTemplates("b"));

    // Listen for template selection
    templateA.addEventListener("change", () => loadSelectedTemplate("a"));
    templateB.addEventListener("change", () => loadSelectedTemplate("b"));

    // Initialize
    loadTemplates();

    console.log("PromptLab Comparison module initialized.");

});
