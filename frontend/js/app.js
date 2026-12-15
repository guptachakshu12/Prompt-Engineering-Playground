
// ==========================================
// PROMPTLAB AI - MAIN APPLICATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    // Page configuration
    const pageConfig = {
        playground: {
            title: "AI Playground",
            description: "Experiment, optimize and manage your prompts."
        },

        comparison: {
            title: "Prompt Comparison",
            description: "Compare different prompts and analyze AI responses."
        },

        sweep: {
            title: "Parameter Sweep",
            description: "Experiment with different LLM parameter configurations."
        },

        library: {
            title: "Prompt Library",
            description: "Save, organize and manage your prompts."
        },

        history: {
            title: "Execution History",
            description: "Review and rerun your previous AI executions."
        }
    };


    // ==========================================
    // 1. SIDEBAR NAVIGATION
    // ==========================================

    const navLinks = document.querySelectorAll(".nav-link");
    const pageSections = document.querySelectorAll(".page-section");

    const pageTitle = document.getElementById("page-title");
    const topbarDescription = document.querySelector(".topbar p");


    function navigateToPage(sectionName) {

        if (!pageConfig[sectionName]) {
            return;
        }

        // Remove active class from all navigation links
        navLinks.forEach(link => {
            link.classList.remove("active");
        });

        // Activate selected navigation link
        const selectedLink = document.querySelector(
            `.nav-link[data-section="${sectionName}"]`
        );

        if (selectedLink) {
            selectedLink.classList.add("active");
        }

        // Hide all sections
        pageSections.forEach(section => {
            section.classList.remove("active");
        });

        // Display selected section
        const selectedSection = document.getElementById(sectionName);

        if (selectedSection) {
            selectedSection.classList.add("active");
        }

        // Update page heading
        pageTitle.textContent = pageConfig[sectionName].title;

        topbarDescription.textContent =
            pageConfig[sectionName].description;
    }


    // Attach navigation events
    navLinks.forEach(link => {

        link.addEventListener("click", event => {

            event.preventDefault();

            const sectionName = link.dataset.section;

            navigateToPage(sectionName);

        });

    });


    // ==========================================
    // 2. BACKEND HEALTH STATUS
    // ==========================================

    const apiStatus = document.querySelector(".api-status");
    const backendStatus = document.querySelector(".status-indicator");


    function updateBackendStatus(connected) {

        if (connected) {

            apiStatus.textContent = "● API Connected";

            apiStatus.style.color = "#35d6a1";

            apiStatus.style.background =
                "rgba(53, 214, 161, 0.1)";

            backendStatus.innerHTML = `
                <span class="status-dot"></span>
                Backend Connected
            `;

        } else {

            apiStatus.textContent = "● API Disconnected";

            apiStatus.style.color = "#ff7070";

            apiStatus.style.background =
                "rgba(255, 112, 112, 0.1)";

            backendStatus.innerHTML = `
                <span style="
                    width:8px;
                    height:8px;
                    border-radius:50%;
                    background:#ff7070;
                    display:inline-block;
                "></span>
                Backend Disconnected
            `;

        }

    }


    async function verifyBackend() {

        try {

            const response = await API.checkBackendHealth();

            const healthy =
                response &&
                (
                    response.status === "healthy" ||
                    response.status === "ok" ||
                    response.success === true
                );

            updateBackendStatus(healthy);

            return healthy;

        } catch (error) {

            console.error("Backend health check failed:", error);

            updateBackendStatus(false);

            return false;

        }

    }


    // ==========================================
    // 3. INITIALIZE APPLICATION
    // ==========================================

    navigateToPage("playground");

    verifyBackend();

    console.log("PromptLab AI application initialized.");

});
