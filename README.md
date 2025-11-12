# Celebration Notification System

This repository hosts a demonstration implementation of the celebration notification platform. It includes:

- **FastAPI backend** with JSON datastore, APScheduler jobs, Basic Auth–protected admin APIs, RSVP endpoints, Twilio/SMTP abstractions, and static file serving for the SPA.
- **React 18 + Vite + Tailwind frontend** providing the RSVP flow and an admin dashboard (filters, pagination, detail drawer, resend, CSV export).

## Prerequisites

- Python 3.11+
- Node.js 18+
- (Optional) Twilio credentials and SMTP server if you want to send real notifications. Without them, the system logs notifications to the console.

## Backend Setup

1. Create and activate a virtual environment.
2. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

3. Copy the sample JSON datastore and adjust as needed (`backend/data/store.json`).
4. Configure environment variables (see `.env` section below).
5. Start the API:

   ```bash
   uvicorn backend.app.main:app --reload
   ```

APScheduler jobs start automatically when the app boots. Monthly invites run on the 1st at 09:00, and weekly reminders run every Monday at 10:00. Both jobs read/write the JSON datastore and respect `do_not_contact` flags.

## Frontend Setup

1. Navigate to `frontend/` and install dependencies (already done if you followed the generation steps):

   ```bash
   npm install
   ```

2. Build the production bundle (FastAPI serves `frontend/dist` automatically when present):

   ```bash
   npm run build
   ```

3. For development, run the Vite dev server:

   ```bash
   npm run dev
   ```

4. Configure the API base URL via `frontend/.env` (see example below). During development, enable CORS in the backend (`settings.allowed_origins`).

## Environment Configuration

Create a `.env` file in the project root (FastAPI settings) and optionally in `frontend/` for Vite.

### Backend (`.env`)

```
CELEBRATION_ADMIN_USERNAME=admin
CELEBRATION_ADMIN_PASSWORD=admin123
CELEBRATION_RSVP_SECRET_KEY=change-me
CELEBRATION_ALLOWED_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]
CELEBRATION_FRONTEND_BASE_URL=http://localhost:5173
CELEBRATION_TWILIO_ACCOUNT_SID=
CELEBRATION_TWILIO_AUTH_TOKEN=
CELEBRATION_TWILIO_FROM_NUMBER=
CELEBRATION_SMTP_HOST=localhost
CELEBRATION_SMTP_PORT=1025
CELEBRATION_SMTP_USERNAME=
CELEBRATION_SMTP_PASSWORD=
CELEBRATION_SMTP_USE_TLS=false
CELEBRATION_DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/celebration
```

Leave Twilio/SMTP fields empty to use console fallbacks. PostgreSQL is required; create the database, set `CELEBRATION_DATABASE_URL`, then run `alembic upgrade head` before starting the backend.

### Frontend (`frontend/.env`)

```
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

## Admin Dashboard

- Basic Auth prompts on first load; credentials are stored in `localStorage` for convenience.
- Table features: search, filters, sorting, pagination, resend action, detail drawer with delivery logs, and CSV export.
- Channels show icons, and RSVP badges use color coding per spec.

## RSVP Flow

- Requests validate tokens via signed links.
- Form collects name, employee ID, and attend decision.
- Mutations use React Query and show inline status messaging.

## Notifications & Logging

- NotificationService selects SMS (Twilio) first, then email.
- Failures are logged and recorded in delivery logs with status `failed`.
- Send attempts record idempotent logs that power the admin dashboard detail view and CSV export.

## Legacy JSON Datastore (deprecated)

- Older demo builds stored data in `backend/data/store.json`, but the current app always uses PostgreSQL.
- You can still inspect the JSON file for sample data, yet it is no longer read at runtime; rely on SQL migrations/import scripts instead.

## Runbook

1. **Daily/Weekly checks:** monitor APScheduler logs for invite/reminder jobs.
2. **Failed notifications:** review admin detail view (delivery logs) to diagnose and resend.
3. **Credentials rotation:** update `.env` + restart app (scheduler picks up new settings).
4. **Data import:** replace or enrich `store.json` before month start for accurate eligibility.

---

For spec details and change proposals, see `openspec/`.

## Loading legacy JSON data into Postgres

- If you have an existing `backend/data/store.json`, run `python -m backend.scripts.load_json_to_postgres` to copy employees, invitations, RSVPs, delivery logs, and event overrides into Postgres.
- Run this before starting the backend so the SQL tables contain the sample data the UI expects.
