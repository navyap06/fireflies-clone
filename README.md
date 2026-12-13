# Fireflies.ai Clone — AI Meeting Notes, Transcripts & Live Assistant

A full-stack clone of **Fireflies.ai** built with **Next.js 15 (TypeScript)**, **FastAPI (Python)**, and **SQLite**.

> **Live Demo (Frontend):** [https://fireflies-clone-pi-liard.vercel.app](https://fireflies-clone-pi-liard.vercel.app)  
> **Live API (Backend):** [https://fireflies-clone-xukn.onrender.com/api/health](https://fireflies-clone-xukn.onrender.com/api/health)  
> **Demo Account:** `navya@fireflies.ai` / `Fireflies@2026` *(auto-seeded on startup)*

It replicates the Fireflies workspace experience: a public landing page with authentication (`/login`, `/register`), an **AskFred AI Teammate** home workspace, a **Meetings Notebook** library (`My Meetings` with `Hosted by me` / `Shared with me`, `#channels`, search/filter/sort), an interactive **Meeting & Transcript Detail** workspace with a bidirectionally synced waveform player, inline transcript editing, soundbites & comments, AI summaries, chapter outlines, speaker talk-time analytics, AskFred Q&A, cross-meeting action items, a **Live Meeting Room** with **Admit Meeting Agent** and browser tab/mic capture, email summary delivery (SMTP or in-app SQLite Outbox), and exports (`.md`, `.txt`, `.json`, Print/PDF).

---

## Screenshots

| Landing Page | Meetings Notebook |
|---|---|
| ![Landing Page](docs/landing.png) | ![Meetings Notebook](docs/meetings.png) |

| Meeting Detail, AI Summary & Synced Transcript | Live Meeting & Capture Studio |
|---|---|
| ![Meeting Detail](docs/meeting-detail.png) | ![Live Capture Studio](docs/live-capture.png) |

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Python 3.12+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn, HTTPX
- **Database:** SQLite (`PRAGMA foreign_keys=ON` enforced on every connection, auto-seeded on empty DB startup)
- **Speech & Summarization:** Deterministic extractive NLP pipeline (offline default), optional `OPENAI_API_KEY` LLM mode, local `faster-whisper` audio chunk transcription (optional in live tab capture)
- **Testing:** Pytest + FastAPI `TestClient`, TypeScript (`tsc --noEmit`), Next.js production build

---

## Architecture Overview

```text
Fireflies_clone/
├── backend/
│   ├── .env.example               # Optional OpenAI LLM, Auth Secret & SMTP email variables
│   ├── Dockerfile                 # Container image for Railway / Render Docker deploys
│   ├── requirements.txt           # Python dependencies
│   ├── app/
│   │   ├── main.py                # FastAPI app, dynamic CORS, lifespan schema init & auto-seeding
│   │   ├── database.py            # SQLAlchemy engine & SQLite FK pragma enforcement
│   │   ├── models.py              # Normalized 13-table ORM schema
│   │   ├── schemas.py             # Pydantic v2 request/response contracts
│   │   ├── routers/
│   │   │   ├── auth.py            # Register, login, PBKDF2/HMAC tokens & current user (/me)
│   │   │   ├── ai.py              # Workspace AskFred chat & persisted thread history
│   │   │   ├── meetings.py        # Meeting CRUD, upload, global search, export, AskFred & emails
│   │   │   ├── action_items.py    # Action items CRUD & cross-meeting task board
│   │   │   ├── segments.py        # Inline transcript text/speaker edits, soundbites & comments
│   │   │   └── live.py            # Waiting-room Admit Agent, audio upload, WebSocket stream & Meet sync
│   │   └── services/
│   │       ├── parser.py          # .txt / .vtt / .json / raw text transcript parser
│   │       ├── summarizer.py      # Extractive NLP summary + optional OpenAI LLM support
│   │       ├── qa.py              # AskFred transcript retrieval & Q&A with timestamp citations
│   │       ├── transcriber.py     # Optional local faster-whisper / OpenAI Whisper audio transcriber
│   │       ├── emailer.py         # HTML/text summary emailer (SMTP if configured, else SQLite Outbox)
│   │       └── seed.py            # Auto-seeds 6 multi-speaker meetings & demo user on empty DB
│   └── tests/
│       └── test_api.py            # Pytest integration suite (11 tests)
├── frontend/
│   ├── .env.example               # NEXT_PUBLIC_API_URL & INTERNAL_API_URL template
│   ├── next.config.ts             # /api/* rewrite proxy for local dev & SSR
│   └── src/
│       ├── app/                   # Next.js App Router pages (/, /meetings, /meetings/[id], /live, /tasks, /upload, /settings, etc.)
│       ├── components/            # Layout rails, modals, skill views, detail panels & waveform player
│       ├── lib/                   # Typed API client & formatting helpers
│       └── types/                 # Shared TypeScript interfaces
├── samples/
│   ├── sample_meeting.txt         # Sample speaker-timestamped TXT transcript for upload testing
│   ├── sample_meeting.vtt         # Sample WebVTT transcript for upload testing
│   ├── sample_meeting.json        # Sample JSON transcript for upload testing
│   └── chrome-extension/          # Optional Chrome/Edge extension for live Google Meet mute & speaker sync
├── docs/                          # UI screenshots embedded in README
├── render.yaml                    # Render Web Service deployment blueprint for backend
├── .gitignore
└── README.md
```

### How Frontend, API, and Database Interact
1. **Frontend (`frontend/`)** communicates via the typed client in `frontend/src/lib/api.ts`. Locally, Next.js rewrites `/api/*` requests to `http://127.0.0.1:8001`; in production (Vercel), `NEXT_PUBLIC_API_URL` directs API and WebSocket calls straight to the hosted FastAPI service.
2. **Backend (`backend/`)** exposes REST and WebSocket endpoints via FastAPI, parses uploaded transcripts (`.txt`, `.vtt`, `.json`), generates summaries/chapters/action items via `summarizer.py`, and answers Q&A prompts with timestamp citations via `qa.py`.
3. **Database (`SQLite`)** persists all meetings, participants, segments, comments, chapters, action items, tags, users, AI chat threads, and outbox/sent emails with cascading foreign keys.

---

## Database Schema (SQLite — 13 Tables)

```mermaid
erDiagram
    meetings ||--o{ meeting_participants : has
    participants ||--o{ meeting_participants : attends
    meetings ||--o{ transcript_segments : contains
    participants ||--o{ transcript_segments : speaks
    transcript_segments ||--o{ segment_comments : has
    meetings ||--o{ meeting_chapters : outlines
    meetings ||--o{ action_items : tracks
    meetings ||--o{ meeting_tags : tagged_with
    tags ||--o{ meeting_tags : categorizes
    meetings ||--o{ sent_emails : logs
    users ||--o{ ai_chat_threads : owns
    ai_chat_threads ||--o{ ai_chat_messages : stores
```

| Table | Purpose | Key Columns & Relationships |
|---|---|---|
| `meetings` | Core meeting metadata & AI summary | `id` (PK), `title`, `meeting_date`, `duration_seconds`, `platform`, `audio_url`, `summary_overview`, `summary_bullets` (JSON), `keywords` (JSON) |
| `participants` | Unique speaker/attendee profiles | `id` (PK), `name` (UNIQUE), `email`, `avatar_color` |
| `meeting_participants` | M2M join with attendee role | `id` (PK), `meeting_id` (FK -> `meetings`), `participant_id` (FK -> `participants`), `role` (`host` \| `attendee`) |
| `transcript_segments` | Ordered timestamped utterances | `id` (PK), `meeting_id` (FK), `participant_id` (FK), `speaker_name`, `start_time`, `end_time`, `text`, `is_soundbite`, `sequence_order` |
| `segment_comments` | User comments on transcript lines | `id` (PK), `segment_id` (FK -> `transcript_segments`), `author_name`, `content`, `created_at` |
| `meeting_chapters` | AI outline chapters | `id` (PK), `meeting_id` (FK), `title`, `summary`, `start_time`, `chapter_order` |
| `action_items` | Extracted or manual follow-up tasks | `id` (PK), `meeting_id` (FK), `title`, `assignee`, `due_date`, `priority`, `completed`, `source_timestamp` |
| `tags` | Topic tags (`#product`, `#engineering`, etc.) | `id` (PK), `name` (UNIQUE), `color` |
| `meeting_tags` | M2M join between meetings and tags | `meeting_id` (PK, FK), `tag_id` (PK, FK) |
| `users` | Registered workspace user accounts | `id` (PK), `name`, `email` (UNIQUE), `password_hash`, `avatar_color`, `plan` |
| `ai_chat_threads` | Workspace AskFred chat threads | `id` (PK), `user_id` (FK -> `users`), `title`, `tool_key`, `updated_at` |
| `ai_chat_messages` | Chat messages & transcript citations | `id` (PK), `thread_id` (FK -> `ai_chat_threads`), `role`, `content`, `citations` (JSON) |
| `sent_emails` | Email summary delivery log (SMTP / Outbox) | `id` (PK), `meeting_id` (FK -> `meetings`), `recipient_email`, `subject`, `body_text`, `body_html`, `delivery_mode`, `status` |

---

## API Overview

| Method & Path | Description |
|---|---|
| `GET /api/health` | Health check probe for local & cloud monitoring |
| `POST /api/auth/register` | Register a new workspace user and issue bearer token |
| `POST /api/auth/login` | Sign in and receive bearer token |
| `GET /api/auth/me` | Fetch currently authenticated user profile |
| `GET /api/meetings` | List meetings (`q`, `participant`, `tag`, `platform`, `date_range`, `sort`, `scope=hosted\|shared\|all`) |
| `GET /api/meetings/tags` | List all workspace topic tags |
| `GET /api/meetings/participants` | List all unique participants |
| `GET /api/meetings/search/global` | Global search across titles, summaries, participants, and transcript lines |
| `POST /api/meetings` | Create meeting from raw transcript text or structured segments |
| `POST /api/meetings/upload` | Upload `.txt`, `.vtt`, or `.json` transcript file |
| `GET /api/meetings/{meeting_id}` | Full meeting detail (transcript, summary, chapters, action items, comments) |
| `PATCH /api/meetings/{meeting_id}` | Edit title, date/time, platform, participants, tags, or summary |
| `DELETE /api/meetings/{meeting_id}` | Delete meeting and cascade-delete related records |
| `POST /api/meetings/{meeting_id}/regenerate-summary` | Re-run AI summary, keywords, and chapter extraction |
| `POST /api/meetings/{meeting_id}/ask` | AskFred Q&A returning grounded answer + timestamp citations |
| `POST /api/meetings/{meeting_id}/email-summary` | Render & send HTML/text summary email (SMTP if configured, else SQLite Outbox) |
| `GET /api/meetings/{meeting_id}/emails` | List sent/outbox summary emails for a meeting |
| `GET /api/meetings/{meeting_id}/export` | Export meeting as `.md`, `.txt`, or `.json` |
| `GET /api/action-items` | List all action items across meetings |
| `POST /api/meetings/{meeting_id}/action-items` | Create action item on a meeting |
| `PATCH /api/action-items/{item_id}` | Toggle completion or edit task fields |
| `DELETE /api/action-items/{item_id}` | Delete action item |
| `PATCH /api/segments/{segment_id}` | Update soundbite highlight, speaker name, or transcript line text |
| `POST /api/segments/{segment_id}/comments` | Add comment to a transcript utterance |
| `DELETE /api/comments/{comment_id}` | Delete transcript comment |
| `GET /api/ai/threads` | List saved AskFred AI Teammate chat threads |
| `GET /api/ai/threads/{thread_id}` | Get AskFred chat thread and message history |
| `DELETE /api/ai/threads/{thread_id}` | Delete AskFred chat thread |
| `POST /api/ai/chat` | Send prompt to AskFred across workspace or single meeting |
| `POST /api/live/sessions` | Create a live capture / Fred Agent session (starts in `waiting_room`) |
| `GET /api/live/active-session` | Fetch active live session (used by Chrome/Edge extension sync) |
| `GET /api/live/sessions/{session_id}` | Get live session admission status, participants, and captured segments |
| `POST /api/live/sessions/{session_id}/admit` | Admit Fred Meeting Agent from waiting room |
| `POST /api/live/sessions/{session_id}/deny` | Deny or dismiss Fred Meeting Agent |
| `POST /api/live/sessions/{session_id}/utterance` | Append live transcript utterance via REST |
| `POST /api/live/sessions/{session_id}/transcribe-chunk` | Transcribe browser audio chunk with optional multi-speaker voice clustering |
| `POST /api/live/sessions/{session_id}/rename-speaker` | Rename a speaker label across live session segments |
| `POST /api/live/sessions/{session_id}/meet-sync` | Receive mute state, participant names, and captions from Chrome/Edge Meet extension |
| `POST /api/live/sessions/{session_id}/audio` | Upload recorded browser `.webm`/`.ogg`/`.wav` audio |
| `GET /api/live/media/{filename}` | Stream recorded meeting audio |
| `POST /api/live/sessions/{session_id}/finish` | Save live meeting to SQLite, generate AI notes, and optionally email summary |
| `WS /api/live/ws/{session_id}` | Real-time WebSocket stream for live captions & bot demo stream |

---

## Local Setup Instructions

The project runs **completely out of the box with zero external API keys**; SQLite tables and 6 realistic sample meetings + the demo account are created and seeded automatically on first startup.

### 1. Backend (FastAPI + SQLite on port `8001`)

```bash
cd backend
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # optional — backend works with defaults without .env
uvicorn app.main:app --reload --port 8001
```

Backend environment variables (`backend/.env`):
- `DATABASE_URL` (default: `sqlite:///./fireflies.db`)
- `CORS_ORIGINS` (default: `http://localhost:3000,http://127.0.0.1:3000`)
- `AUTH_SECRET` (signing secret for bearer tokens)
- `OPENAI_API_KEY`, `OPENAI_MODEL` *(optional — falls back to offline extractive NLP & local Whisper if unset)*
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` *(optional — falls back to in-app SQLite Outbox if unset)*

Run backend tests:
```bash
pytest -v
```

### 2. Frontend (Next.js on port `3000`)

```bash
cd frontend
cp .env.example .env.local   # optional for local dev
npm install
npm run dev
```

Frontend environment variables (`frontend/.env.local`):
- `NEXT_PUBLIC_API_URL=http://127.0.0.1:8001`
- `INTERNAL_API_URL=http://127.0.0.1:8001`

Open **http://localhost:3000** in your browser and sign in with `navya@fireflies.ai` / `Fireflies@2026`, or upload one of the sample files in `samples/` (`sample_meeting.txt`, `sample_meeting.vtt`, `sample_meeting.json`).

---

## Assumptions, Mocked Sections & AI Notes

- **Transcription & AI Summaries:** Summaries, bullet takeaways, keywords, chapter outlines, and extracted action items are **generated deterministically from uploaded/pasted transcript text** (using offline extractive NLP) or seeded sample data when `OPENAI_API_KEY` is not provided.
- **Live Meeting Bot & Speech-to-Text:** External meeting platforms (Google Meet, Zoom, MS Teams) do not allow headless cloud bots to auto-join without third-party infrastructure (e.g., Recall.ai). Instead, the `/live` workspace provides an interactive waiting-room **Admit Meeting Agent** workflow supporting simulated bot streams (`Fred Demo`), browser `SpeechRecognition`, and optional browser tab-audio capture + Chrome/Edge extension sync (`samples/chrome-extension`).
- **Integrations & Team Settings:** Third-party integration cards (Zoom, Slack, HubSpot, Salesforce, Google Calendar) and Team settings controls are interactive UI placeholders stored locally; OAuth syncing is mocked.
- **Email Delivery:** Real SMTP delivery is optional and **disabled unless `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASSWORD` are set** in the environment. When unset, emails render cleanly and persist in the SQLite `sent_emails` outbox for preview.
- **Authentication:** Includes full registration/login backed by SQLite `users` (`PBKDF2-HMAC-SHA256`), plus a pre-seeded demo account (`navya@fireflies.ai` / `Fireflies@2026`) for immediate evaluation.

---

## Deployment Guide (Render + Vercel)

> **Important Note on Ephemeral Disks:** Free-tier cloud hosts (Render/Railway) reset container disks on restarts or deploys. On every startup, FastAPI automatically initializes the SQLite schema and calls `seed_database_if_empty(db)` so the 6 sample meetings and demo account re-seed immediately even on a fresh ephemeral disk.

### Step 1: Deploy Backend on Render (or Railway)
1. Push this repository to GitHub.
2. On **Render**, click **New -> Blueprint** (uses root `render.yaml`) or **New -> Web Service**:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
   - *(Alternative)* Use `backend/Dockerfile` on Railway or Render Docker runtime.
3. Set Backend Environment Variables:
   - `DATABASE_URL=sqlite:///./fireflies.db`
   - `AUTH_SECRET=<long-random-secret>`
   - `CORS_ORIGINS=https://fireflies-clone-pi-liard.vercel.app,http://localhost:3000` *(add your Vercel URL right after Step 2)*
   - *(Optional)* `OPENAI_API_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`

### Step 2: Deploy Frontend on Vercel
1. Import the GitHub repository into **Vercel**.
2. Set **Root Directory** to `frontend` (Framework Preset: **Next.js**).
3. Set Frontend Environment Variable:
   - `NEXT_PUBLIC_API_URL=https://fireflies-clone-xukn.onrender.com` *(no trailing slash)*
4. Deploy, then copy the generated Vercel domain back into Render's `CORS_ORIGINS` env var and update the **Live Demo** link at the top of this README.
