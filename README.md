# ✦ PromptLab AI | Prompt Engineering Playground

**Experiment. Compare. Optimize. Master Prompt Engineering.**

PromptLab AI is an interactive AI-powered Prompt Engineering Playground built with Flask, JavaScript and Google's Gemini API. It allows users to create, experiment with, compare and optimize prompts while analyzing AI-generated responses and performance metrics.

The platform provides a centralized workspace for exploring different prompting techniques, managing reusable prompts and understanding how prompt configurations affect AI output.

---

## 🚀 Features

### 1. AI Prompt Playground
- Generate AI responses using Google's Gemini API.
- Experiment with different prompting techniques.
- Configure temperature, Top-P and maximum output tokens.
- View generated responses with formatted Markdown.
- Track response latency and token usage.
- Copy generated responses easily.

### 2. Prompt Comparison
- Compare two different prompts side by side.
- Experiment with different prompting techniques.
- Analyze generated responses.
- Compare execution time and token usage.

### 3. Parameter Sweep
- Experiment with multiple parameter configurations.
- Analyze how different settings affect AI responses.
- Evaluate response performance across configurations.

### 4. Prompt Library
- Create and save custom prompts.
- Edit and delete saved prompts.
- Search and manage reusable prompts.
- Explore built-in prompt templates.
- Maintain prompt versions to track changes.

### 5. Execution History
- View previously generated AI responses.
- Track execution details and performance metrics.
- Review latency, token usage and execution information.
- Navigate through paginated execution records.

### 6. Built-in Prompt Templates
Explore reusable templates across five categories:

- Content Writing
- Code / Technical
- Analysis / Reasoning
- Summarization / Extraction
- Translation / Language

### 7. Prompt Engineering Techniques
Experiment with different prompting strategies:

- Zero-shot Prompting
- Few-shot Prompting
- Chain-of-thought Prompting
- Role-based Prompting
- Output-format Control

---

📸 Application Screenshots


📸 Playground

Prompt Input
<img width="1917" height="963" alt="Screenshot 2026-12-17 113722" src="https://github.com/user-attachments/assets/bc41ef37-97ac-4699-b5cf-11a958e34ec5" />
AI-Generated Response
<img width="1917" height="743" alt="Screenshot 2026-12-17 113748" src="https://github.com/user-attachments/assets/24d294bb-9179-453e-b6a3-63069997beeb" />

📸 Comparison

Prompt Experiments (A/B)
<img width="1917" height="922" alt="Screenshot 2026-12-17 113945" src="https://github.com/user-attachments/assets/d4abeef9-4312-4bcd-93b9-a46bd5fb81cc" />
Comparative AI Results
<img width="1917" height="910" alt="Screenshot 2026-12-17 114002" src="https://github.com/user-attachments/assets/a8d8e118-8b5d-4a08-8f1a-b465f06417ff" />

📸 Parameter Sweep

Experiment Configuration
<img width="1916" height="916" alt="Screenshot 2026-12-17 114651" src="https://github.com/user-attachments/assets/57680df5-ce11-40de-8016-3b569785e0f1" />
Parameter Sweep Results
<img width="1916" height="927" alt="Screenshot 2026-12-17 114233" src="https://github.com/user-attachments/assets/01d19de2-3b18-4eda-aa04-2a9cdd695c14" />

📸 Execution History
<img width="1916" height="920" alt="Screenshot 2026-12-17 114328" src="https://github.com/user-attachments/assets/d6a286c5-f928-43f5-9098-4c83d0e9ff54" />








## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, Flask |
| Frontend | HTML5, CSS3, JavaScript |
| AI Integration | Google Gemini API |
| Database | SQLite |
| AI SDK | Google Gen AI SDK |
| Environment Management | Python dotenv |
| Production Server | Gunicorn |
| Deployment | Render |

---

## 📂 Project Structure

```text
Prompt-Engineering-Playground/
│
├── backend/
│   ├── app.py
│   ├── config.py
│   │
│   ├── database/
│   │   ├── db.py
│   │   └── schema.py
│   │
│   ├── routes/
│   │   ├── health.py
│   │   ├── generate.py
│   │   ├── prompts.py
│   │   ├── templates.py
│   │   ├── compare.py
│   │   ├── history.py
│   │   └── sweep.py
│   │
│   └── services/
│       └── gemini_service.py
│
├── frontend/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── api.js
│       ├── playground.js
│       ├── comparison.js
│       ├── sweep.js
│       ├── library.js
│       └── history.js
│
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

---

## ⚙️ Getting Started

Follow these steps to run PromptLab AI locally.

### 1. Clone the Repository

```bash
git clone https://github.com/guptachakshu12/Prompt-Engineering-Playground.git

cd Prompt-Engineering-Playground
```

### 2. Create a Virtual Environment

```bash
python -m venv venv
```

Activate it:

**Windows:**
```bash
venv\Scripts\activate
```

** macOS / Linux:**
```bash
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

Add the following:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
SECRET_KEY=your_random_secret_key
```

Get your Gemini API key from:

https://aistudio.google.com/apikey

**Important:** Never commit your actual `.env` file or API keys to GitHub.

### 5. Run the Application

```bash
python -m backend.app
```

The application will be available at:

http://127.0.0.1:5000

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend health |
| POST | `/api/generate` | Generate AI responses |
| GET | `/api/prompts` | Retrieve saved prompts |
| POST | `/api/prompts` | Create a prompt |
| PUT | `/api/prompts/<id>` | Update a prompt |
| DELETE | `/api/prompts/<id>` | Delete a prompt |
| GET | `/api/templates` | Retrieve prompt templates |
| GET | `/api/templates/<id>` | Retrieve a specific template |
| POST | `/api/compare` | Compare two prompts |
| GET | `/api/history` | Retrieve execution history |
| POST | `/api/sweep` | Run parameter experiments |

---

## 🗄️ Database

PromptLab AI uses SQLite for storing application data.

The database manages:

- Saved prompts
- Prompt versions
- Built-in prompt templates
- AI execution history

Database tables are initialized automatically when the Flask application starts.

---

## ☁️ Deployment

The application can be deployed on Render as a single Flask Web Service.

**Build Command:**
```bash
pip install -r requirements.txt
```

**Start Command:**
```bash
gunicorn backend.app:app
```

Configure the following environment variables in Render:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
SECRET_KEY=your_secure_random_secret
```

For persistent SQLite storage, configure a supported Render persistent disk and set:

```env
DATABASE_PATH=/var/data/promptlab.db
```

---

## 🔐 Security

- API keys are managed through environment variables.
- Sensitive configuration is excluded from version control.
- Flask debug mode is disabled in production.
- User-provided secrets should never be exposed in frontend code.

---

## 🎯 Project Objective

The objective of PromptLab AI is to make prompt engineering more practical, measurable and accessible by providing an interactive environment to experiment with prompting strategies, compare AI outputs and analyze model performance.

---

## 👨‍💻 Author

**Chakshu Gupta**

GitHub: [@guptachakshu12](https://github.com/guptachakshu12)

---

⭐ If you find this project interesting, consider giving the repository a star!
