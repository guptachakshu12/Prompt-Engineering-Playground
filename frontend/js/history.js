
document.addEventListener("DOMContentLoaded", () => {

    // ======================================
    // EXECUTION HISTORY
    // ======================================

    const historyList = document.getElementById("history-list");
    const refreshButton = document.getElementById("refresh-history");

    if (!historyList || !refreshButton) {
        console.error("Execution History HTML elements not found.");
        return;
    }

    let currentPage = 1;
    const pageLimit = 10;
    let totalPages = 0;
    let loading = false;

    // ======================================
    // CLEAR ALL HISTORY BUTTON
    // ======================================

    // ======================================
    // HISTORY HEADER ACTIONS
    // ======================================

    let clearButton = document.getElementById("clear-history");

    if (!clearButton) {
        clearButton = document.createElement("button");
        clearButton.id = "clear-history";
        clearButton.className = "secondary-btn clear-history-btn";
        clearButton.textContent = "Clear All History";
    }

    // Create a wrapper for both header buttons
    const historyToolbarActions = document.createElement("div");
    historyToolbarActions.className = "history-toolbar-actions";

    // Place both buttons together
    refreshButton.parentNode.insertBefore(
        historyToolbarActions,
        refreshButton
    );

    historyToolbarActions.appendChild(refreshButton);
    historyToolbarActions.appendChild(clearButton);

    clearButton.addEventListener("click", clearAllHistory);

    // ======================================
    // LOAD EXECUTION HISTORY
    // ======================================

    async function loadHistory(page = 1) {

        if (loading) return;

        loading = true;
        currentPage = page;

        historyList.innerHTML = `
            <div class="empty-state">
                <span>◷</span>
                <h3>Loading execution history...</h3>
                <p>Please wait while we retrieve your executions.</p>
            </div>
        `;

        try {

            let response = await API.getExecutionHistory(
                currentPage,
                pageLimit
            );

            if (!response.success) {
                throw new Error(
                    response.error || "Unable to retrieve history."
                );
            }

            totalPages = response.total_pages || 0;

            // If the current page no longer exists,
            // move to the last available page.
            if (totalPages > 0 && currentPage > totalPages) {

                currentPage = totalPages;

                response = await API.getExecutionHistory(
                    currentPage,
                    pageLimit
                );

                if (!response.success) {
                    throw new Error("Unable to retrieve history.");
                }

                totalPages = response.total_pages || 0;
            }

            if (totalPages === 0) {
                currentPage = 1;
            }

            renderHistory(response.history || []);

        } catch (error) {

            console.error("History loading failed:", error);

            historyList.innerHTML = `
                <div class="empty-state">
                    <span>⚠</span>
                    <h3>Unable to load history</h3>
                    <p>${escapeHTML(error.message)}</p>
                    <button class="secondary-btn" id="retry-history">
                        Try Again
                    </button>
                </div>
            `;

            document.getElementById("retry-history")
                ?.addEventListener("click", () => loadHistory(currentPage));

        } finally {
            loading = false;
        }
    }

    // ======================================
    // RENDER HISTORY
    // ======================================

    function renderHistory(records) {

        historyList.innerHTML = "";

        if (records.length === 0) {

            historyList.innerHTML = `
                <div class="empty-state">
                    <span>◷</span>
                    <h3>No executions yet</h3>
                    <p>
                        Your execution history is empty.
                        Generate a response in the Playground to get started.
                    </p>
                </div>
            `;

            return;
        }

        records.forEach(record => {

            const card = document.createElement("div");
            card.className = "panel history-card";

            const parameters = record.parameters || {};

            const temperature = parameters.temperature ?? "--";
            const topP = parameters.top_p ?? parameters.topP ?? "--";
            const maxTokens = parameters.max_tokens ?? "--";

            const date = formatDate(record.created_at);

            card.innerHTML = `
                <div class="panel-header history-card-header">

                    <div>
                        <h3>Execution #${escapeHTML(record.id)}</h3>
                        <small>${escapeHTML(date)}</small>
                    </div>

                    <span class="panel-tag">COMPLETED</span>

                </div>

                <div class="history-content">

                    <div class="history-prompt">
                        <h4>User Prompt</h4>
                        <p class="history-user-prompt">
                            ${escapeHTML(record.user_prompt || "No prompt available")}
                        </p>
                    </div>

                    <details class="history-response">
                        <summary>View AI Response</summary>
                        <div class="history-response-content">
                            ${escapeHTML(record.output || "No response available")}
                        </div>
                    </details>

                    <div class="history-metrics">

                        <div class="metric">
                            <span>Latency</span>
                            <strong>${escapeHTML(record.latency_ms ?? "--")} ms</strong>
                        </div>

                        <div class="metric">
                            <span>Prompt Tokens</span>
                            <strong>${escapeHTML(record.prompt_tokens ?? "--")}</strong>
                        </div>

                        <div class="metric">
                            <span>Completion Tokens</span>
                            <strong>${escapeHTML(record.completion_tokens ?? "--")}</strong>
                        </div>

                        <div class="metric">
                            <span>Total Tokens</span>
                            <strong>${escapeHTML(record.total_tokens ?? "--")}</strong>
                        </div>

                    </div>

                    <div class="history-configuration">

                        <span>Temperature: ${escapeHTML(temperature)}</span>
                        <span>Top P: ${escapeHTML(topP)}</span>
                        <span>Max Tokens: ${escapeHTML(maxTokens)}</span>

                    </div>

                    <div class="history-actions">

                        <button class="secondary-btn load-history-btn">
                            Load in Playground
                        </button>

                        <button class="primary-btn rerun-history-btn">
                            ↻ Rerun
                        </button>

                        <button class="secondary-btn delete-history-btn">
                            Delete
                        </button>

                    </div>

                </div>
            `;

            // Load prompt into Playground
            card.querySelector(".load-history-btn")
                .addEventListener("click", () => {
                    loadIntoPlayground(record, false);
                });

            // Rerun execution
            card.querySelector(".rerun-history-btn")
                .addEventListener("click", () => {
                    loadIntoPlayground(record, true);
                });

            // Delete individual execution
            card.querySelector(".delete-history-btn")
                .addEventListener("click", (event) => {
                    deleteHistoryRecord(record.id, event.currentTarget);
                });

            historyList.appendChild(card);

        });

        renderPagination();
    }

    // ======================================
    // DELETE ONE EXECUTION
    // ======================================

    async function deleteHistoryRecord(id, button) {

        const confirmed = confirm(
            `Are you sure you want to delete Execution #${id}?`
        );

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = "Deleting...";

        try {

            const response = await API.deleteExecution(id);

            if (!response.success) {
                throw new Error(
                    response.error || "Unable to delete execution."
                );
            }

            alert("Execution deleted successfully.");

            // Reload current page.
            // loadHistory automatically adjusts if the page becomes invalid.
            await loadHistory(currentPage);

        } catch (error) {

            console.error("Execution deletion failed:", error);

            alert(error.message || "Failed to delete execution.");

            button.disabled = false;
            button.textContent = "Delete";
        }
    }

    // ======================================
    // CLEAR ALL EXECUTION HISTORY
    // ======================================

    async function clearAllHistory() {

        const confirmed = confirm(
            "Are you sure you want to delete ALL execution history? This action cannot be undone."
        );

        if (!confirmed) return;

        clearButton.disabled = true;
        clearButton.textContent = "Clearing...";

        try {

            const response = await API.clearExecutionHistory();

            if (!response.success) {
                throw new Error(
                    response.error || "Unable to clear execution history."
                );
            }

            currentPage = 1;

            alert("All execution history has been cleared successfully.");

            await loadHistory(1);

        } catch (error) {

            console.error("Clear history failed:", error);

            alert(error.message || "Failed to clear execution history.");

        } finally {

            clearButton.disabled = false;
            clearButton.textContent = "Clear All History";
        }
    }

    // ======================================
    // PAGINATION
    // ======================================

    function renderPagination() {

        const pagination = document.createElement("div");

        pagination.className = "history-pagination";

        pagination.innerHTML = `
            <button class="secondary-btn" id="history-prev"
                ${currentPage <= 1 ? "disabled" : ""}>
                ← Previous
            </button>

            <span>
                Page ${currentPage} of ${totalPages}
            </span>

            <button class="secondary-btn" id="history-next"
                ${currentPage >= totalPages ? "disabled" : ""}>
                Next →
            </button>
        `;

        historyList.appendChild(pagination);

        document.getElementById("history-prev")
            .addEventListener("click", () => {
                if (currentPage > 1) {
                    loadHistory(currentPage - 1);
                }
            });

        document.getElementById("history-next")
            .addEventListener("click", () => {
                if (currentPage < totalPages) {
                    loadHistory(currentPage + 1);
                }
            });
    }

    // ======================================
    // LOAD / RERUN IN PLAYGROUND
    // ======================================

    function loadIntoPlayground(record, execute = false) {

        const systemPrompt = document.getElementById("system-prompt");
        const userPrompt = document.getElementById("user-prompt");

        const parameters = record.parameters || {};

        if (!systemPrompt || !userPrompt) {
            alert("Playground elements were not found.");
            return;
        }

        systemPrompt.value = record.system_prompt || "";
        userPrompt.value = record.user_prompt || "";

        const temperature = document.getElementById("temperature");
        const topP = document.getElementById("top-p");
        const maxTokens = document.getElementById("max-tokens");
        const model = document.getElementById("model-select");

        if (temperature && parameters.temperature !== undefined) {
            temperature.value = parameters.temperature;

            const temperatureValue =
                document.getElementById("temperature-value");

            if (temperatureValue) {
                temperatureValue.textContent = parameters.temperature;
            }
        }

        const savedTopP = parameters.top_p ?? parameters.topP;

        if (topP && savedTopP !== undefined) {
            topP.value = savedTopP;

            const topPValue = document.getElementById("top-p-value");

            if (topPValue) {
                topPValue.textContent = savedTopP;
            }
        }

        if (maxTokens && parameters.max_tokens !== undefined) {
            maxTokens.value = parameters.max_tokens;
        }

        if (model && parameters.model) {
            model.value = parameters.model;
        }

        // Switch to Playground
        const playgroundLink = document.querySelector(
            '.nav-link[data-section="playground"]'
        );

        playgroundLink?.click();

        if (execute) {

            const generateButton = document.getElementById("generate-btn");

            if (generateButton) {
                generateButton.click();
            }

        } else {
            userPrompt.focus();
        }
    }

    // ======================================
    // DATE FORMATTING
    // ======================================

    function formatDate(value) {

        if (!value) return "Date unavailable";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleString();
    }

    // ======================================
    // HTML ESCAPING
    // ======================================

    function escapeHTML(value) {

        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // ======================================
    // REFRESH HISTORY
    // ======================================

    refreshButton.addEventListener("click", () => {
        loadHistory(1);
    });

    // ======================================
    // NAVIGATION
    // ======================================

    document.querySelectorAll(".nav-link").forEach(link => {

        link.addEventListener("click", () => {

            if (link.dataset.section === "history") {
                loadHistory(1);
            }

        });

    });

    // ======================================
    // INITIAL LOAD
    // ======================================

    const historySection = document.getElementById("history");

    if (historySection?.classList.contains("active")) {
        loadHistory(1);
    }

    console.log("Execution History initialized.");

});
