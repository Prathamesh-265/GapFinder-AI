# GapFinder AI

An AI-powered diagnostic study assistant. Upload a syllabus, notes and past papers, and GapFinder quizzes you from your own material, diagnoses weak topics, and builds a revision plan that updates as you improve.

**Core loop:** Upload → Test → Find weak spots → Plan → Re-test → Plan updates

**Demo login:** `student@demo.com` / `demo123`

## Features

- **Material upload:** PDF and text files for syllabus, study material and past papers
- **Topic map:** syllabus tree with exam weightage from past-paper frequency
- **Diagnostic quiz:** MCQ and short-answer questions, each citing its source file and page
- **Answer evaluation:** right/wrong with an explanation grounded in the source
- **Gap report:** topics sorted into Weak (<50%), Medium (50–79%), Strong (80%+) with a reason for each
- **Revision plan:** day-by-day schedule from your available time, rebuilt after every quiz
- **Tutor chat:** answers only from your uploaded material
- **Progress dashboard:** score history across attempts

## Tech stack

| Layer           | Tools                                            |
| --------------- | ------------------------------------------------ |
| Frontend        | React, Vite, Tailwind CSS, GSAP, Lenis, Recharts |
| Backend         | FastAPI, SQLAlchemy, SQLite                      |
| AI / RAG        | Google Gemini, ChromaDB, PyMuPDF                 |
| Auth & security | JWT, bcrypt, slowapi rate limiting               |

## Getting started

**Requirements:** Python 3.10+, Node.js 18+, a [Gemini API key](https://aistudio.google.com/apikey)

### Backend

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env              # macOS/Linux: cp .env.example .env
```

Edit `.env` (see below), then start the API:

```bash
cd backend
uvicorn main:app --reload --port 8000
```

The SQLite database and demo user are created automatically on first start. API docs: http://127.0.0.1:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The dev server proxies `/api` to port 8000.

### Try it

Upload the files in `sample_data/` (`syllabus.txt`, `biology_notes.txt`, `past_paper_2024.txt`) to their matching slots, then build the topic map and take the quiz.

## Configuration

| Variable                | Description                                                |
| ----------------------- | ---------------------------------------------------------- |
| `GEMINI_API_KEY`        | Required. Your Gemini API key                              |
| `SECRET_KEY`            | Required. Long random string for signing tokens            |
| `GEMINI_MODEL`          | Main model, e.g. `gemini-3.5-flash`                        |
| `GEMINI_FALLBACK_MODEL` | Used if the main model is overloaded                       |
| `EMBEDDING_PROVIDER`    | `local` (default, downloads ~80 MB model once) or `gemini` |
| `FRONTEND_ORIGINS`      | Allowed CORS origins, comma-separated                      |
| `APP_ENV`               | Set to `production` to hide `/docs`                        |

## How retrieval and generation are kept separate

Every AI feature runs in two stages. Stage A never calls the LLM; Stage B never searches.

| Feature     | Retrieval (ChromaDB)                                                          | Generation (Gemini)                     |
| ----------- | ----------------------------------------------------------------------------- | --------------------------------------- |
| Quiz        | Top 4 study-material chunks for the topic                                     | Writes questions from only those chunks |
| Grading     | Stored source chunk                                                           | Grades short answers against it         |
| Gap reasons | Wrong answers collected                                                       | One-line diagnosis                      |
| Topic map   | Syllabus and past-paper chunks                                                | Topic tree and question list as JSON    |
| Weightage   | Question ↔ topic embedding match                                              | None                                    |
| Plan        | Priority = `(1 − accuracy) × (1 + frequency × 0.2)`, scheduling in plain code | Summary and focus tips only             |
| Tutor chat  | Top 4 chunks for the question                                                 | Answers from those chunks only          |

Citations are never written by the model. It returns only a source number; filename and page come from metadata saved at upload.

## Security

- bcrypt password hashing, JWT sessions with expiry, constant-time login checks
- Every query scoped to the signed-in user (database and vector store)
- Rate limits on login, register, uploads and AI endpoints
- Upload validation: extension allow-list, size cap, PDF signature check, random stored filenames
- Quiz answers withheld until submission
- Pydantic validation on all inputs and on LLM output
- Prompt-injection hardening, CORS allow-list, security headers

## Project structure

```
backend/     main.py, config.py, database.py, models.py, security.py,
             ingestion.py, rag_engine.py, topic_map.py, diagnostic.py,
             plan_sync.py, seed_demo.py, routers/
frontend/    src/pages, src/components, src/context, src/hooks, src/lib
sample_data/ demo syllabus, notes and past paper
storage/     uploads, chroma_db, SQLite file (created at runtime)
```

## Deployment

- **Backend (Render):** build `pip install -r requirements.txt`, start `cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"`. Set `PYTHON_VERSION=3.12.8`, `EMBEDDING_PROVIDER=gemini`, `APP_ENV=production` and the variables above.
- **Frontend (Vercel):** root directory `frontend`, set `VITE_API_URL=https://<your-api>.onrender.com/api`. Add `frontend/vercel.json` with a rewrite of `/(.*)` to `/index.html`.
- Set `FRONTEND_ORIGINS` on Render to the exact Vercel URL.

> Render's free tier uses an ephemeral disk and sleeps after inactivity, so uploads and the database reset on restart. Use a paid plan with a persistent disk to keep data.

## Troubleshooting

| Problem                             | Fix                                                                                                             |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `GEMINI_API_KEY is missing`         | Set it in `.env` and restart the server                                                                         |
| 503 / 429 from Gemini               | Model is busy; the app retries and uses the fallback model. Try a lighter model such as `gemini-3.5-flash-lite` |
| 404 model not found                 | Pick a model your key can access via `GEMINI_MODEL`                                                             |
| `chromadb` asks for C++ Build Tools | Use `chromadb>=1.0` in `requirements.txt` and Python 3.10–3.12                                                  |
| "No readable text" on a PDF         | The PDF is scanned images; upload a text version                                                                |
| `Cannot reach the server`           | Backend isn't running, or `VITE_API_URL` is wrong                                                               |
