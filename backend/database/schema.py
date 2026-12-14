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
