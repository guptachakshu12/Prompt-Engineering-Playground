def create_tables(connection):
    connection.executescript("""
    CREATE TABLE IF NOT EXISTS saved_prompts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        category TEXT,
        tags TEXT,
        system_prompt TEXT,
        user_prompt TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS prompt_versions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        prompt_id INTEGER NOT NULL,
        version_number INTEGER NOT NULL,
        system_prompt TEXT,
        user_prompt TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (prompt_id)
            REFERENCES saved_prompts(id)
            ON DELETE CASCADE,
        UNIQUE(prompt_id, version_number)
    );

    CREATE TABLE IF NOT EXISTS prompt_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        technique TEXT NOT NULL,
        system_prompt TEXT,
        user_prompt TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS execution_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        system_prompt TEXT,
        user_prompt TEXT NOT NULL,
        parameters TEXT,
        output TEXT,
        latency_ms REAL,
        prompt_tokens INTEGER DEFAULT 0,
        completion_tokens INTEGER DEFAULT 0,
        total_tokens INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_history_created_at
    ON execution_history(created_at);

    CREATE INDEX IF NOT EXISTS idx_versions_prompt_id
    ON prompt_versions(prompt_id);
    """)

    # Insert built-in templates
    template_count = connection.execute(
        "SELECT COUNT(*) FROM prompt_templates"
    ).fetchone()[0]

    if template_count == 0:
        templates = [
            # CONTENT WRITING
            (
                "Blog Post Writer",
                "Generate an engaging blog post on a given topic.",
                "Content Writing",
                "Role-based",
                "You are an experienced content writer.",
                "Write a blog post about {{topic}} for {{audience}}. Include an introduction, headings, and conclusion."
            ),
            (
                "Social Media Caption",
                "Create engaging social media captions.",
                "Content Writing",
                "Zero-shot",
                "You are a social media content specialist.",
                "Write an engaging social media caption about {{topic}} for {{platform}}."
            ),
            (
                "Professional Email",
                "Draft clear and professional emails.",
                "Content Writing",
                "Role-based",
                "You are a professional business communication assistant.",
                "Write a professional email to {{recipient}} about {{subject}}."
            ),

            # CODE / TECHNICAL
            (
                "Python Code Generator",
                "Generate Python code for a given task.",
                "Code / Technical",
                "Zero-shot",
                "You are an expert Python developer.",
                "Write Python code to {{task}}. Include comments and explain how it works."
            ),
            (
                "Code Debugger",
                "Identify and fix errors in code.",
                "Code / Technical",
                "Role-based",
                "You are an experienced software debugging engineer.",
                "Analyze the following code, identify errors, and provide a corrected version:\n{{code}}"
            ),
            (
                "Code Documentation",
                "Generate technical documentation for source code.",
                "Code / Technical",
                "Output-format control",
                "You are a technical documentation specialist.",
                "Document the following code using Markdown headings, parameters, return values, and examples:\n{{code}}"
            ),

            # ANALYSIS / REASONING
            (
                "Problem Analyzer",
                "Analyze a problem and explain the key steps toward a solution.",
                "Analysis / Reasoning",
                "Chain-of-thought",
                "You are an analytical problem-solving assistant.",
                "Analyze this problem: {{problem}}. Explain the important steps, assumptions, and final conclusion concisely. Do not reveal private internal reasoning."
            ),
            (
                "SWOT Analysis",
                "Perform a structured SWOT analysis.",
                "Analysis / Reasoning",
                "Output-format control",
                "You are a business strategy analyst.",
                "Perform a SWOT analysis of {{subject}}. Present Strengths, Weaknesses, Opportunities, and Threats as separate sections."
            ),
            (
                "Few-Shot Classification",
                "Classify new input using provided examples.",
                "Analysis / Reasoning",
                "Few-shot",
                "You are a text classification assistant.",
                "Classify the input using these examples:\nExample 1: I love this product. -> Positive\nExample 2: This is disappointing. -> Negative\nNow classify: {{input}}"
            ),

            # SUMMARIZATION / EXTRACTION
            (
                "Article Summarizer",
                "Summarize long articles into key points.",
                "Summarization / Extraction",
                "Zero-shot",
                "You are an expert summarization assistant.",
                "Summarize the following article into its main points:\n{{text}}"
            ),
            (
                "Information Extractor",
                "Extract important information in JSON format.",
                "Summarization / Extraction",
                "Output-format control",
                "You are a structured data extraction assistant.",
                "Extract the names, dates, organizations, and key facts from this text. Return valid JSON only:\n{{text}}"
            ),
            (
                "Meeting Notes",
                "Convert meeting transcripts into organized notes.",
                "Summarization / Extraction",
                "Role-based",
                "You are an expert meeting assistant.",
                "Convert this meeting transcript into decisions, action items, and key discussion points:\n{{transcript}}"
            ),

            # TRANSLATION / LANGUAGE
            (
                "Language Translator",
                "Translate text while preserving its meaning.",
                "Translation / Language",
                "Zero-shot",
                "You are a professional multilingual translator.",
                "Translate the following text into {{target_language}}:\n{{text}}"
            ),
            (
                "Grammar Corrector",
                "Correct grammar and improve sentence clarity.",
                "Translation / Language",
                "Role-based",
                "You are an expert English language editor.",
                "Correct the grammar and improve the clarity of this text without changing its meaning:\n{{text}}"
            ),
            (
                "Language Learning Tutor",
                "Explain vocabulary and language concepts with examples.",
                "Translation / Language",
                "Few-shot",
                "You are a friendly language learning tutor.",
                "Explain the meaning of {{word}} in {{language}}. Give its translation, pronunciation, and two example sentences."
            )
        ]

        # Insert all 15 templates
        connection.executemany("""
            INSERT INTO prompt_templates
            (name, description, category, technique, system_prompt, user_prompt)
            VALUES (?, ?, ?, ?, ?, ?)
        """, templates)

    # Commit database changes
    connection.commit()
