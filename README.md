# Rubico Smart Task Manager (Full Stack + AI)

A minimal full-stack task manager built for the Rubico Tech technical assignment.

## What I Built

- Backend API with Express + TypeScript + MongoDB (Mongoose)
- Task endpoints:
  - `POST /tasks`
  - `GET /tasks`
  - `DELETE /tasks/:id`
  - `GET /tasks/summary` (real LLM call)
  - `GET /tasks/summary/stream` (bonus streaming UX)
- Frontend with React + TypeScript + Vite:
  - Add, view, delete tasks
  - Generate AI daily briefing
  - Loading and error states
  - Responsive UI styling

## Tech Stack

- Backend: Node.js, Express, TypeScript, Mongoose
- Frontend: React, TypeScript, Vite
- Database: MongoDB (local or Atlas)
- LLM: Gemini or OpenAI (configurable via env)

## Project Structure

- `backend/` - API server
- `frontend/` - React app

## Quick Start (Under 5 Minutes)

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd rubico-task-manager
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment

Copy env files:

```bash
# from repo root (Windows PowerShell)
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Then update `backend/.env` values:

- `MONGO_URI` -> your MongoDB URI (Atlas or local)
- `MONGO_DB_NAME` -> database name
- One LLM key:
  - `GEMINI_API_KEY` (recommended)
  - OR `OPENAI_API_KEY`

### 3. Run Backend

```bash
cd backend
npm run dev
```

Backend runs on `http://localhost:3000`.

### 4. Run Frontend

```bash
cd frontend
npm run dev
```

Frontend runs on `http://localhost:5173`.

## API Reference

### `POST /tasks`
Create task.

Request body:

```json
{
  "title": "Finish assignment",
  "description": "Complete backend summary endpoint",
  "dueDate": "2026-03-28T09:00:00.000Z",
  "priority": "high"
}
```

### `GET /tasks`
Returns all tasks.

### `DELETE /tasks/:id`
Deletes task by Mongo ObjectId.

### `GET /tasks/summary`
Generates plain-English daily briefing for pending tasks by calling a real LLM API.

### `GET /tasks/summary/stream`
Streams briefing text chunks for a real-time UI effect.

## Validation and Error Handling

- Input validation via `zod`
- Structured JSON error responses with status codes
- AI provider failures handled gracefully (`429`, timeout, unavailable provider)

## Build Commands

```bash
cd backend && npm run build
cd ../frontend && npm run build
```

## Trade-offs Made

- Used simple single-user task model (no authentication) to keep focus on assignment scope.
- Chose Mongoose + MongoDB for fast setup and clear schema-level validation.
- Streaming endpoint currently streams chunked text response for smooth UX while keeping implementation simple.

## What I Would Improve With More Time

- Add auth (JWT) and per-user task ownership.
- Add edit/mark-complete endpoints and filters.
- Add tests (unit + integration + API contract).
- Add Docker setup for one-command local run.
- Add CI + linting + pre-commit hooks.

## Submission Checklist

- [x] Backend + frontend source code
- [x] Real LLM integration
- [x] `.env.example` with no real keys
- [x] Clear setup instructions
- [x] Notes on trade-offs and future improvements

## Git Hygiene Tip

Create incremental commits while finalizing:

1. `feat(backend): task CRUD + mongo schema`
2. `feat(ai): add daily briefing endpoint`
3. `feat(frontend): task UI + briefing integration`
4. `docs: add setup and trade-offs`
