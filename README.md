---
title: Minutely
sdk: docker
app_port: 7860
pinned: false
license: mit
---

# Minutely - AI Meeting Summarizer

Minutely is a zero-friction, full-stack AI Meeting Summarizer that extracts structured reports from meeting transcripts. Users can paste text notes or upload transcripts in TXT, Word (DOCX), or PDF formats to extract key decisions, action items with owners and priorities, speaker breakdowns, and export clean PDF reports.

---

## System Architecture

The diagram below details the authentication and transcript processing flow:

```mermaid
graph TD
    User([User]) -->|1. Interacts| FE[React Frontend]
    FE -->|2. Triggers Login| GoogleOAuth[Google OAuth 2.0]
    GoogleOAuth -->|3. Returns JWT Token| FE
    FE -->|4. POST /api/auth/google| BE[FastAPI Backend]
    BE -->|5. Verifies JWT| GoogleAPI[Google API]
    GoogleAPI -->|6. Profile info| BE
    BE -->|7. Upsert user| DB[(Supabase PostgreSQL)]
    BE -->|8. Returns Profile| FE

    FE -->|9. Submits Transcript| FileParser[Text Ingestion and Cleaner]
    FileParser -->|10. Normalized Text| Orchestrator[AI Orchestration Layer]
    Orchestrator -->|11. Structured Schema Prompt| LLM[Groq Llama 3.3 / Gemini 1.5]
    LLM -->|12. Validated JSON Output| Orchestrator
    Orchestrator -->|13. Save Report| DB
    Orchestrator -->|14. Build Exporter| Exporter[ReportLab PDF / MD Exporter]
    Exporter -->|15. Return Report files| FE
```

---

## Key Features

- **File Parsing and Preprocessing:** Extracts and cleans text from TXT, Word, and PDF formats, removing overlapping dialog elements.
- **Dual AI Orchestration:** Uses Groq API (Llama 3.3 70B / Llama 3.1 8B) as the primary engine and Gemini API (Gemini 1.5 Flash) as a secondary fallback, with local mock summaries.
- **Monochrome Design System:** A clean, tactile off-white user interface built using a serif-typography and soft-shadow card aesthetic inspired by Notion.
- **Exporters:** Generates downloadable ReportLab-styled PDFs and builds clean markdown summaries copyable to the clipboard.
- **Database Routing:** Seamlessly switches between a local SQLite database file and a remote Supabase PostgreSQL database based on configuration.
- **Authentication:** Fully gated application access using official Google OAuth Client Identity Services, saving user profiles to the database.

---

## Tech Stack

- **Backend:** Python, FastAPI, Pydantic, ReportLab, Supabase Database Client
- **Frontend:** React, Vite, Tailwind CSS, Lucide Icons
- **Primary AI SDK:** Groq API (Llama-3.3-70b-versatile, Llama-3.1-8b-instant)
- **Fallback AI SDK:** Google Generative AI (Gemini-1.5-flash)

---

## Local Setup

### 1. Configure Environment Variables
Create a `.env` file in the root directory:

```env
# Groq API Configuration (Primary AI Engine)
GROQ_API_KEY=your_groq_api_key_here

# Google OAuth Credentials
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Supabase Configuration
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Optional Fallback AI Engine
GEMINI_API_KEY=your_gemini_api_key_here
PORT=8000
```

### 2. Run with Docker Compose
Run the full-stack application on http://localhost:8000 using Docker Compose:

```bash
docker-compose up --build
```

---

## Manual Setup

### Backend Setup (FastAPI)
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the development server:
   ```bash
   python -m uvicorn main:app --host 0.0.0.0 --port 8000
   ```
The backend API runs on http://localhost:8000.

### Frontend Setup (React Vite)
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build production assets:
   ```bash
   npm run build
   ```
The FastAPI backend serves the production built static files from `frontend/dist` automatically.

---

## Deployment to Hugging Face Spaces

Minutely is ready to deploy to Hugging Face Spaces using the Docker SDK:

1. Create a new Space on Hugging Face.
2. Choose **Docker** as the SDK (select the **Blank** template).
3. Under **Settings**, add the environment keys as Secrets:
   - `GROQ_API_KEY`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Initialize git and push your local files to the Hugging Face Space repository:
   ```bash
   git init
   git add .
   git commit -m "initial deploy commit"
   git remote add hf https://huggingface.co/spaces/YOUR_USERNAME/Minutely
   git push -u hf main --force
   ```
   Provide your Hugging Face username and your write access token when prompted.
