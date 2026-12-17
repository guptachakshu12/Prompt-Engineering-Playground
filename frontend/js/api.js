
const API_BASE = "/api";

// Reusable API request handler
async function apiRequest(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...options.headers
            }
        });

        const contentType = response.headers.get("content-type");

        const data = contentType?.includes("application/json")
            ? await response.json()
            : await response.text();

        if (!response.ok) {
            const message = typeof data === "object"
                ? data.message || data.error || "API request failed"
                : data || "API request failed";

            throw new Error(message);
        }

        return data;

    } catch (error) {
        console.error("API Error:", error);
        throw error;
    }
}

// GET request
function apiGet(endpoint) {
    return apiRequest(endpoint, {
        method: "GET"
    });
}

function apiPost(endpoint, payload) {
    return apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload)
    });
}

// PUT request
function apiPut(endpoint, payload) {
    return apiRequest(endpoint, {
        method: "PUT",
        body: JSON.stringify(payload)
    });
}

// DELETE request
function apiDelete(endpoint) {
    return apiRequest(endpoint, {
        method: "DELETE"
    });
}


// ======================================
// 1. HEALTH CHECK
// ======================================

async function checkBackendHealth() {
    return apiGet("/health");
}


// ======================================
// 2. PLAYGROUND / GENERATE
// ======================================

async function generateResponse(payload) {
    return apiPost("/generate", payload);
}


// ======================================
// 3. PROMPT COMPARISON
// ======================================

async function comparePrompts(payload) {
    return apiPost("/compare", payload);
}


// ======================================
// 4. PROMPT TEMPLATES
// ======================================

async function getTemplates() {
    return apiGet("/templates");
}

async function getTemplateById(id) {
    return apiGet(`/templates/${encodeURIComponent(id)}`);
}


// ======================================
// 5. PROMPT LIBRARY - CRUD
// ======================================

async function getPrompts() {
    return apiGet("/prompts");
}

async function getPromptById(id) {
    return apiGet(`/prompts/${encodeURIComponent(id)}`);
}

async function createPrompt(payload) {
    return apiPost("/prompts", payload);
}

async function updatePrompt(id, payload) {
    return apiPut(`/prompts/${encodeURIComponent(id)}`, payload);
}

async function deletePrompt(id) {
    return apiDelete(`/prompts/${encodeURIComponent(id)}`);
}


// ======================================
// 6. PROMPT VERSION HISTORY
// ======================================

async function getPromptVersions(id) {
    return apiGet(`/prompts/${encodeURIComponent(id)}/versions`);
}


// ======================================
// 7. EXECUTION HISTORY
// ======================================

async function getExecutionHistory(page = 1, limit = 10) {
    return apiGet(`/history?page=${page}&limit=${limit}`);
}


// ======================================
// 8. PARAMETER SWEEP
// ======================================

async function runParameterSweep(payload) {
    return apiPost("/sweep", payload);
}


// ======================================
// 9. EXPORT PROMPTS
// ======================================

async function exportPrompts(payload = {}) {
    return apiPost("/export", payload);
}


// ======================================
// 10. IMPORT PROMPTS
// ======================================

async function importPrompts(payload) {
    return apiPost("/import", payload);
}

// delete one id
async function deleteExecution(id) {
    return apiDelete(`/history/${encodeURIComponent(id)}`);
}


// delete all id
async function clearExecutionHistory() {
    return apiDelete("/history");
}


// ======================================
// MAKE FUNCTIONS AVAILABLE GLOBALLY
// ======================================

window.API = {
    checkBackendHealth,
    generateResponse,
    comparePrompts,
    getTemplates,
    getTemplateById,
    getPrompts,
    getPromptById,
    createPrompt,
    updatePrompt,
    deletePrompt,
    getPromptVersions,
    getExecutionHistory,
    deleteExecution,
    clearExecutionHistory,
    runParameterSweep,
    exportPrompts,
    importPrompts
};

console.log("PromptLab API service initialized.");
