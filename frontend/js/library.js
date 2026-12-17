
document.addEventListener("DOMContentLoaded", () => {

    const API_BASE = "";

    const addPromptBtn = document.getElementById("add-prompt-btn");
    const searchInput = document.getElementById("prompt-search");
    const promptList = document.getElementById("prompt-list");
    const templateList = document.getElementById("template-list");

    let savedPrompts = [];
    let builtInTemplates = [];
    let editingPromptId = null;

    if (!addPromptBtn || !searchInput || !promptList || !templateList) {
        console.error("Prompt Library HTML elements are missing.");
        return;
    }

    // ==========================================
    // API REQUEST HANDLER
    // ==========================================

    async function apiRequest(endpoint, options = {}) {
        try {
            const response = await fetch(`${API_BASE}${endpoint}`, {
                ...options,
                headers: {
                    "Content-Type": "application/json",
                    ...options.headers
                }
            });

            const contentType = response.headers.get("content-type") || "";
            const responseText = await response.text();

            let data = {};

            if (contentType.includes("application/json")) {
                try {
                    data = responseText ? JSON.parse(responseText) : {};
                } catch (parseError) {
                    console.error("Invalid JSON response:", responseText);
                    throw new Error("Backend returned invalid JSON.");
                }
            } else {
                console.error("Non-JSON backend response:", {
                    endpoint,
                    status: response.status,
                    response: responseText
                });

                throw new Error(
                    `Unexpected backend response. HTTP ${response.status}. Check the API route.`
                );
            }

            if (!response.ok) {
                throw new Error(
                    data.error ||
                    data.message ||
                    `API Error: ${response.status}`
                );
            }

            return data;

        } catch (error) {
            console.error("Prompt Library API Error:", error);
            throw error;
        }
    }

    // ==========================================
    // HTML ESCAPING
    // ==========================================

    function escapeHTML(value = "") {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    // ==========================================
    // NOTIFICATIONS
    // ==========================================

    function showNotification(message, type = "success") {

        let notification = document.getElementById("library-notification");

        if (!notification) {
            notification = document.createElement("div");
            notification.id = "library-notification";
            notification.className = "library-notification";
            document.body.appendChild(notification);
        }

        notification.textContent = message;
        notification.className = `library-notification ${type} show`;

        clearTimeout(notification.timer);

        notification.timer = setTimeout(() => {
            notification.classList.remove("show");
        }, 3000);
    }

    // ==========================================
    // CLOSE MODAL
    // ==========================================

    function closeModal() {

        const modal = document.getElementById("library-modal");

        if (modal) {
            modal.remove();
        }

        editingPromptId = null;
    }

    // ==========================================
    // CREATE / EDIT PROMPT MODAL
    // ==========================================

    function openPromptModal(prompt = null) {

        closeModal();

        editingPromptId = prompt
            ? (prompt.id ?? prompt.prompt_id ?? null)
            : null;

        const modal = document.createElement("div");

        modal.id = "library-modal";
        modal.className = "library-modal";

        modal.innerHTML = `
            <div class="library-modal-content">

                <div class="library-modal-header">
                    <div>
                        <h2>${prompt ? "Edit Prompt" : "Create New Prompt"}</h2>
                        <p>Save and organize your reusable AI prompts.</p>
                    </div>

                    <button type="button" class="modal-close" id="close-library-modal">
                        &times;
                    </button>
                </div>

                <form id="library-prompt-form">

                    <div class="library-form-group">
                        <label for="library-name">Prompt Name *</label>
                        <input
                            type="text"
                            id="library-name"
                            placeholder="e.g. Python Code Assistant"
                            value="${escapeHTML(prompt?.name || "")}"
                            required
                        >
                    </div>

                    <div class="library-form-group">
                        <label for="library-description">Description</label>
                        <input
                            type="text"
                            id="library-description"
                            placeholder="Describe what this prompt does"
                            value="${escapeHTML(prompt?.description || "")}"
                        >
                    </div>

                    <div class="library-form-row">

                        <div class="library-form-group">
                            <label for="library-category">Category</label>

                            <select id="library-category">
                                <option value="">Select category</option>

                                ${[
                                    "Content Writing",
                                    "Code / Technical",
                                    "Analysis / Reasoning",
                                    "Summarization / Extraction",
                                    "Translation / Language",
                                    "Education",
                                    "Business",
                                    "Other"
                                ].map(category => `
                                    <option value="${escapeHTML(category)}"
                                        ${prompt?.category === category ? "selected" : ""}>
                                        ${escapeHTML(category)}
                                    </option>
                                `).join("")}

                            </select>
                        </div>

                        <div class="library-form-group">
                            <label for="library-tags">Tags</label>

                            <input
                                type="text"
                                id="library-tags"
                                placeholder="Python, AI, Coding"
                                value="${escapeHTML(prompt?.tags || "")}"
                            >
                        </div>

                    </div>

                    <div class="library-form-group">
                        <label for="library-system-prompt">System Prompt</label>

                        <textarea
                            id="library-system-prompt"
                            rows="4"
                            placeholder="Define the AI's role and behavior..."
                        >${escapeHTML(prompt?.system_prompt || "")}</textarea>
                    </div>

                    <div class="library-form-group">
                        <label for="library-user-prompt">User Prompt *</label>

                        <textarea
                            id="library-user-prompt"
                            rows="5"
                            placeholder="Enter the prompt you want to save..."
                            required
                        >${escapeHTML(prompt?.user_prompt || "")}</textarea>
                    </div>

                    <div class="library-modal-actions">

                        <button type="button"
                            class="secondary-btn"
                            id="cancel-library-modal">
                            Cancel
                        </button>

                        <button type="submit"
                            class="primary-btn"
                            id="save-library-prompt">
                            ${prompt ? "Update Prompt" : "Save Prompt"}
                        </button>

                    </div>

                </form>

            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById("close-library-modal")
            .addEventListener("click", closeModal);

        document.getElementById("cancel-library-modal")
            .addEventListener("click", closeModal);

        modal.addEventListener("click", event => {
            if (event.target === modal) {
                closeModal();
            }
        });

        document.getElementById("library-prompt-form")
            .addEventListener("submit", savePrompt);
    }

    // ==========================================
    // SAVE / UPDATE PROMPT
    // ==========================================

    async function savePrompt(event) {

        event.preventDefault();

        const promptData = {
            name: document.getElementById("library-name").value.trim(),
            description: document.getElementById("library-description").value.trim(),
            category: document.getElementById("library-category").value,
            tags: document.getElementById("library-tags").value.trim(),
            system_prompt: document.getElementById("library-system-prompt").value.trim(),
            user_prompt: document.getElementById("library-user-prompt").value.trim()
        };

        if (!promptData.name || !promptData.user_prompt) {
            showNotification(
                "Name and user prompt are required.",
                "error"
            );
            return;
        }

        const saveButton = document.getElementById("save-library-prompt");

        const isEditing = editingPromptId !== null;
        const currentPromptId = editingPromptId;

        if (isEditing && !currentPromptId) {
            showNotification("Prompt ID is missing. Please reopen the prompt.", "error");
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = isEditing ? "Updating..." : "Saving...";

        try {

            const endpoint = isEditing
                ? `/api/prompts/${currentPromptId}`
                : "/api/prompts";

            console.log("Editing Prompt ID:", editingPromptId);
            console.log("Request URL:", endpoint);
            console.log("Request Method:", isEditing ? "PUT" : "POST");
            console.log("Prompt Data:", promptData);

            const result = await apiRequest(endpoint, {
                method: isEditing ? "PUT" : "POST",
                body: JSON.stringify(promptData)
            });

            closeModal();

            showNotification(
                result.message ||
                (isEditing
                    ? "Prompt updated successfully."
                    : "Prompt saved successfully.")
            );

            await loadSavedPrompts();

        } catch (error) {

            showNotification(error.message, "error");

            saveButton.disabled = false;
            saveButton.textContent = isEditing
                ? "Update Prompt"
                : "Save Prompt";
        }
    }

    // ==========================================
    // LOAD SAVED PROMPTS
    // ==========================================

    async function loadSavedPrompts() {

        promptList.innerHTML = `
            <div class="library-loading">
                Loading saved prompts...
            </div>
        `;

        try {

            const result = await apiRequest("/api/prompts");

            savedPrompts = result.prompts || [];

            renderSavedPrompts(savedPrompts);

        } catch (error) {

            promptList.innerHTML = `
                <div class="library-empty">
                    <h3>Unable to load prompts</h3>
                    <p>${escapeHTML(error.message)}</p>

                    <button class="secondary-btn" id="retry-prompts">
                        Retry
                    </button>
                </div>
            `;

            addPromptBtn.style.display = "none";

            document.getElementById("retry-prompts")
                .addEventListener("click", loadSavedPrompts);
        }
    }

    // ==========================================
    // DISPLAY SAVED PROMPTS
    // ==========================================

    function renderSavedPrompts(prompts) {

        // Show header button only when saved prompts exist
        addPromptBtn.style.display =
            savedPrompts.length > 0 ? "" : "none";

        // Empty library state
        if (savedPrompts.length === 0) {

            promptList.innerHTML = `
                <div class="library-empty library-empty-state">

                    <div class="empty-state-icon">
                        <span>✧</span>
                    </div>

                    <h3>Your prompt library is waiting</h3>

                    <p>
                        Save your best prompts, organize your ideas,
                        and reuse them whenever you need.
                    </p>

                    <button class="primary-btn" id="empty-add-prompt">
                        + Create Your First Prompt
                    </button>

                </div>
            `;

            document.getElementById("empty-add-prompt")
                .addEventListener("click", () => openPromptModal());

            return;
        }

        // No search results
        if (!prompts.length) {

            promptList.innerHTML = `
                <div class="library-empty">
                    <h3>No matching prompts found</h3>
                    <p>Try another search term.</p>
                </div>
            `;

            return;
        }

        // Display saved prompt cards
        promptList.innerHTML = prompts.map(prompt => `
            <div class="saved-prompt-card" data-id="${escapeHTML(prompt.id)}">

                <div class="saved-prompt-header">

                    <div>
                        <h3>${escapeHTML(prompt.name)}</h3>

                        <span class="prompt-category">
                            ${escapeHTML(prompt.category || "Uncategorized")}
                        </span>
                    </div>

                    <span class="prompt-version">
                        Prompt #${escapeHTML(prompt.id)}
                    </span>

                </div>

                <p class="saved-prompt-description">
                    ${escapeHTML(prompt.description || "No description provided.")}
                </p>

                <div class="saved-prompt-preview">
                    ${escapeHTML(prompt.user_prompt)}
                </div>

                <div class="saved-prompt-meta">
                    <span>Created: ${escapeHTML(prompt.created_at || "N/A")}</span>
                    <span>Updated: ${escapeHTML(prompt.updated_at || "N/A")}</span>
                </div>

                <div class="saved-prompt-actions">

                    <button class="primary-btn load-prompt-btn"
                        data-id="${escapeHTML(prompt.id)}">
                        ▶ Load
                    </button>

                    <button class="secondary-btn edit-prompt-btn"
                        data-id="${escapeHTML(prompt.id)}">
                        ✎ Edit
                    </button>

                    <button class="secondary-btn versions-prompt-btn"
                        data-id="${escapeHTML(prompt.id)}">
                        ◷ Versions
                    </button>

                    <button class="delete-btn delete-prompt-btn"
                        data-id="${escapeHTML(prompt.id)}">
                        Delete
                    </button>

                </div>

            </div>
        `).join("");
    }

    // ==========================================
    // SEARCH SAVED PROMPTS
    // ==========================================

    searchInput.addEventListener("input", () => {

        const query = searchInput.value.toLowerCase().trim();

        const filteredPrompts = savedPrompts.filter(prompt => {

            return [
                prompt.name,
                prompt.description,
                prompt.category,
                prompt.tags,
                prompt.system_prompt,
                prompt.user_prompt
            ].some(value =>
                String(value || "").toLowerCase().includes(query)
            );

        });

        renderSavedPrompts(filteredPrompts);
    });

    // ==========================================
    // EDIT PROMPT
    // ==========================================

    async function editPrompt(promptId) {

        try {

            const result = await apiRequest(`/api/prompts/${promptId}`);

            if (!result.prompt) {
                throw new Error("Prompt details were not returned by the backend.");
            }

            const promptData = {
                ...result.prompt,
                id: result.prompt.id ?? result.prompt.prompt_id ?? promptId
            };

            openPromptModal(promptData);

        } catch (error) {

            showNotification(error.message, "error");
        }
    }

    // ==========================================
    // DELETE PROMPT
    // ==========================================

    async function deletePrompt(promptId) {

        const confirmed = confirm(
            "Are you sure you want to delete this prompt? Its version history will also be deleted."
        );

        if (!confirmed) return;

        try {

            const result = await apiRequest(`/api/prompts/${promptId}`, {
                method: "DELETE"
            });

            showNotification(
                result.message || "Prompt deleted successfully."
            );

            await loadSavedPrompts();

        } catch (error) {

            showNotification(error.message, "error");
        }
    }

    // ==========================================
    // LOAD PROMPT INTO PLAYGROUND
    // ==========================================

    async function loadIntoPlayground(promptId) {

        try {

            const result = await apiRequest(`/api/prompts/${promptId}`);

            const prompt = result.prompt;

            if (!prompt) {
                throw new Error("Prompt details were not returned.");
            }

            const systemInput = document.getElementById("system-prompt");
            const userInput = document.getElementById("user-prompt");

            if (!systemInput || !userInput) {
                showNotification(
                    "Playground prompt fields were not found.",
                    "error"
                );
                return;
            }

            systemInput.value = prompt.system_prompt || "";
            userInput.value = prompt.user_prompt || "";

            const playgroundLink = document.querySelector(
                '.nav-link[data-section="playground"]'
            );

            if (playgroundLink) {

                playgroundLink.click();

            } else {

                document.querySelectorAll(".page-section").forEach(section => {
                    section.classList.toggle(
                        "active",
                        section.id === "playground"
                    );
                });
            }

            showNotification("Prompt loaded into Playground.");

        } catch (error) {

            showNotification(error.message, "error");
        }
    }

    // ==========================================
    // PROMPT VERSION HISTORY
    // ==========================================

    async function showVersions(promptId) {

        try {

            const result = await apiRequest(
                `/api/prompts/${promptId}/versions`
            );

            const versions = result.versions || [];

            const modal = document.createElement("div");

            modal.id = "library-modal";
            modal.className = "library-modal";

            modal.innerHTML = `
                <div class="library-modal-content">

                    <div class="library-modal-header">

                        <div>
                            <h2>Prompt Version History</h2>
                            <p>Previous saved versions of Prompt #${escapeHTML(promptId)}</p>
                        </div>

                        <button class="modal-close" id="close-version-modal">
                            &times;
                        </button>

                    </div>

                    <div class="version-list">

                        ${versions.length ? versions.map(version => `
                            <div class="version-card">

                                <h3>Version ${escapeHTML(version.version_number)}</h3>

                                <small>
                                    ${escapeHTML(version.created_at || "")}
                                </small>

                                <h4>System Prompt</h4>

                                <pre>${escapeHTML(version.system_prompt || "No system prompt")}</pre>

                                <h4>User Prompt</h4>

                                <pre>${escapeHTML(version.user_prompt || "")}</pre>

                            </div>
                        `).join("") : `

                            <div class="library-empty">
                                <h3>No previous versions</h3>
                                <p>Versions will appear here after you edit this prompt.</p>
                            </div>

                        `}

                    </div>

                </div>
            `;

            document.body.appendChild(modal);

            document.getElementById("close-version-modal")
                .addEventListener("click", closeModal);

            modal.addEventListener("click", event => {
                if (event.target === modal) {
                    closeModal();
                }
            });

        } catch (error) {

            showNotification(error.message, "error");
        }
    }

    // ==========================================
    // EVENT DELEGATION FOR PROMPT CARDS
    // ==========================================

    promptList.addEventListener("click", event => {

        const button = event.target.closest("button[data-id]");

        if (!button) return;

        const promptId = Number(button.dataset.id);

        if (!Number.isFinite(promptId)) return;

        if (button.classList.contains("load-prompt-btn")) {
            loadIntoPlayground(promptId);
        }

        else if (button.classList.contains("edit-prompt-btn")) {
            editPrompt(promptId);
        }

        else if (button.classList.contains("delete-prompt-btn")) {
            deletePrompt(promptId);
        }

        else if (button.classList.contains("versions-prompt-btn")) {
            showVersions(promptId);
        }
    });

    // ==========================================
    // NEW PROMPT BUTTON
    // ==========================================

    addPromptBtn.addEventListener("click", () => {
        openPromptModal();
    });

    // ==========================================
    // LOAD BUILT-IN TEMPLATES
    // ==========================================

    async function loadTemplates() {

        templateList.innerHTML = `
            <div class="library-loading">
                Loading built-in templates...
            </div>
        `;

        try {

            const result = await apiRequest("/api/templates");

            builtInTemplates = result.templates || [];

            renderTemplates(builtInTemplates);

        } catch (error) {

            templateList.innerHTML = `
                <div class="library-empty">

                    <p>Unable to load templates: ${escapeHTML(error.message)}</p>

                    <button class="secondary-btn" id="retry-templates">
                        Retry
                    </button>

                </div>
            `;

            document.getElementById("retry-templates")
                .addEventListener("click", loadTemplates);
        }
    }

    // ==========================================
    // DISPLAY BUILT-IN TEMPLATES
    // ==========================================

    function renderTemplates(templates) {

        if (!templates.length) {

            templateList.innerHTML = `
                <div class="library-empty">
                    <h3>No templates available</h3>
                </div>
            `;

            return;
        }

        const categories = [...new Set(
            templates.map(template => template.category)
        )];

        templateList.innerHTML = `
            <div class="template-filter">

                <label for="template-category-filter">
                    Filter by category
                </label>

                <select id="template-category-filter">

                    <option value="">All Categories</option>

                    ${categories.map(category => `
                        <option value="${escapeHTML(category)}">
                            ${escapeHTML(category)}
                        </option>
                    `).join("")}

                </select>

            </div>

            <div class="built-in-template-grid" id="built-in-template-grid">

                ${templates.map(template => `
                    <div class="built-in-template-card"
                        data-category="${escapeHTML(template.category)}">

                        <span class="template-technique">
                            ${escapeHTML(template.technique)}
                        </span>

                        <h3>${escapeHTML(template.name)}</h3>

                        <p>${escapeHTML(template.description || "")}</p>

                        <span class="template-category">
                            ${escapeHTML(template.category)}
                        </span>

                        <button class="secondary-btn use-template-btn"
                            data-id="${escapeHTML(template.id)}">
                            Use Template
                        </button>

                    </div>
                `).join("")}

            </div>
        `;

        document.getElementById("template-category-filter")
            .addEventListener("change", event => {

                const category = event.target.value;

                const filtered = category
                    ? templates.filter(template => template.category === category)
                    : templates;

                renderTemplateCards(filtered);
            });

        document.getElementById("built-in-template-grid")
            .addEventListener("click", event => {

                const button = event.target.closest(".use-template-btn");

                if (!button) return;

                const template = builtInTemplates.find(
                    item => String(item.id) === button.dataset.id
                );

                if (template) {

                    openPromptModal({
                        name: template.name,
                        description: template.description,
                        category: template.category,
                        tags: template.technique,
                        system_prompt: template.system_prompt,
                        user_prompt: template.user_prompt
                    });
                }
            });
    }

    // ==========================================
    // RENDER FILTERED TEMPLATE CARDS
    // ==========================================

    function renderTemplateCards(templates) {

        const grid = document.getElementById("built-in-template-grid");

        if (!grid) return;

        grid.innerHTML = templates.map(template => `
            <div class="built-in-template-card"
                data-category="${escapeHTML(template.category)}">

                <span class="template-technique">
                    ${escapeHTML(template.technique)}
                </span>

                <h3>${escapeHTML(template.name)}</h3>

                <p>${escapeHTML(template.description || "")}</p>

                <span class="template-category">
                    ${escapeHTML(template.category)}
                </span>

                <button class="secondary-btn use-template-btn"
                    data-id="${escapeHTML(template.id)}">
                    Use Template
                </button>

            </div>
        `).join("");
    }

    // ==========================================
    // INITIALIZE PROMPT LIBRARY
    // ==========================================

    loadSavedPrompts();
    loadTemplates();

});
