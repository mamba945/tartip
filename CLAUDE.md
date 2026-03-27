# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Tartip** is a school schedule management system for Kazakhstani schools. It consists of three services:

- **backend** — FastAPI REST API (Python), port 8000
- **frontend** — React + TypeScript + Vite + Tailwind CSS, port 3000
- **bot** — Telegram bot (aiogram) + aiohttp HTTP server, port 8001

All services are orchestrated via `docker-compose.yml` with a PostgreSQL 16 database.

## Commands

### Run everything
```bash
docker compose up --build
```

### Backend
```bash
# Apply database migrations
docker compose exec backend alembic upgrade head

# Seed test data (School #1 with teachers, classes, schedule)
docker compose exec backend python seed.py

# Run backend locally (requires .env with DATABASE_URL)
cd backend && uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev      # dev server on :3000
npm run build    # tsc + vite build
```

### Bot
The bot runs only inside Docker; it requires `BOT_TOKEN` set in the root `.env` file.

## Architecture

### Multi-tenancy
All domain entities (teachers, classes, subjects, rooms, schedule entries, substitutions) carry a `school_id` foreign key. Users are scoped to a single school; the JWT payload includes `school_id` alongside `sub` (user ID).

### Backend layers
```
app/models/    — SQLAlchemy ORM models (Base from app/models/base.py)
app/schemas/   — Pydantic v2 schemas (request/response shapes)
app/crud/      — Data access; all classes extend CRUDBase (app/crud/base.py)
app/routers/   — FastAPI routers, mounted at /api/v1/<resource>
app/config.py  — Settings via pydantic-settings (reads .env)
app/database.py — SQLAlchemy engine + get_db() dependency
app/security.py — bcrypt password hashing
```

`CRUDBase` provides generic `get`, `get_multi`, `create`, `update`, `remove`. Resource-specific CRUD classes override or extend as needed.

### Authentication
JWT (HS256, 8-hour expiry) issued at `POST /api/v1/auth/login`. Token contains `sub` (user id) and `school_id`. The frontend stores `token` and `user` in `localStorage` and sends `Authorization: Bearer <token>` on every API request via `frontend/src/api/client.ts`.

### Substitution notifications
When a substitution is created with a `substitute_teacher_id` and that teacher has a `telegram_chat_id`, the backend fires a FastAPI `BackgroundTask` that calls `POST {BOT_SERVICE_URL}/notify`. The bot service (aiohttp on port 8001) forwards the message via Telegram. Teachers link their Telegram by sending `/start` to the bot — the bot calls `PATCH /api/v1/teachers/register-telegram` with their username and chat ID.

### TimeSlots
`TimeSlot` is **global** (not school-scoped). Each slot has `day_of_week` (0=Mon … 4=Fri) and `lesson_number` (1–6) plus `start_time`/`end_time`.

### Frontend routing
React Router v6. `AuthContext` (`frontend/src/contexts/AuthContext.tsx`) provides `user`, `token`, `login`, `logout` globally. All API calls go through `frontend/src/api/client.ts` which injects the bearer token automatically.

The Vite dev server proxies `/api` → `http://backend:8000`, so no `CORS` issues in Docker development.

## Environment variables

Copy `backend/.env.example` to `backend/.env`. Root `.env` is read by `docker-compose.yml` for `BOT_TOKEN`.

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | JWT signing key |
| `BOT_TOKEN` | Telegram bot token (required by the bot service) |
| `BOT_SERVICE_URL` | URL the backend uses to reach the bot (default: `http://bot:8001`) |

## Seed credentials

After running `python seed.py`:
- `admin@gmail.com` / `admin1234`
- `zavuch@gmail.com` / `admin123`

## Database migrations

Migrations live in `backend/alembic/versions/`. To create a new migration:
```bash
docker compose exec backend alembic revision --autogenerate -m "description"
docker compose exec backend alembic upgrade head
```
