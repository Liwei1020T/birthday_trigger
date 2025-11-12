# Project Context

## Purpose
An internal system to notify employees and operators about monthly birthday and work-anniversary celebrations, collect RSVPs, and provide admins a dashboard to track participation. The system imports employee data from an external HR database, contacts people via phone (SMS/WhatsApp) and email (when available), and schedules an initial monthly invite plus weekly reminders until the celebration cutoff.

## Tech Stack
- Backend: Python 3.11, FastAPI, Uvicorn
- Frontend: React 18 + TypeScript, Vite, React Router, React Query
- UI: Tailwind CSS for rapid styling
- Data: JSON file (demo); later PostgreSQL/SQLite with SQLAlchemy + Alembic
- Scheduling/Workers: APScheduler (starter) or Celery + Redis (if/when background throughput grows)
- Notifications: Twilio SMS and SMTP email (provider-agnostic interface)
- Templates: Jinja2 for email content only (no server-rendered pages)
- API: REST (JSON) with typed Pydantic models
- AuthN/AuthZ: Basic auth for admin (initial) and signed RSVP token links (no login for employees)
- Containerization: Optional Docker for deployment (to be added when needed)
- Tooling: Node 18+ for frontend build (Vite), npm/yarn/pnpm

## Project Conventions

### Code Style
- Python: PEP 8, type hints required; format with `black`, organize imports with `isort`, lint with `ruff` or `flake8`
- Naming: `snake_case` for functions/variables, `PascalCase` for classes, `UPPER_SNAKE_CASE` for constants
- API shape: predictable REST nouns, plural resources, idempotent PUT, partial updates via PATCH
- Config via environment variables; never commit secrets

### Architecture Patterns
- Layered structure: `api` (routers/schemas) → `services` (business logic) → `repositories` (storage) → `integrations` (providers)
- Separate `notifications` module with provider-agnostic interfaces and concrete adapters (SMS via Twilio, email via SMTP)
- Scheduler/worker isolated from web process; all jobs idempotent and retry-safe
- SPA frontend (React) consumes REST API; backend enables CORS; production can serve static build via FastAPI or a CDN
- Templated email content; RSVP links route to React app path with signed token
- For demo: JSON file storage with an abstraction that can be swapped for SQL later

### Testing Strategy
- Backend unit tests for services (RSVP logic, scheduling rules, token validation)
- Integration tests for repositories and provider adapters (with mocks/fake providers)
- Frontend unit tests with Jest + React Testing Library; optional e2e with Playwright/Cypress
- Minimal end-to-end happy-path covering invite → RSVP → dashboard visibility

### Git Workflow
- Trunk-based with short-lived feature branches named `feat/<change-id>` or `chore/<topic>`
- Conventional Commits (e.g., `feat: add RSVP endpoint`)
- Pull requests required; CI runs tests and lint

## Domain Context
- Celebrations occur monthly; the system notifies employees with birthdays or tenure milestones (e.g., 3/5 years) in the current month.
- Schedule: send invitations on the 1st of each month; send weekly reminders until the end-of-month celebration cutoff or RSVP received.
- Primary identifier for delivery is phone number (Twilio SMS); email via SMTP is used when available as fallback. If neither is available, mark as unreachable for admin follow-up.
- Each invite includes an RSVP link where the employee submits name, employee ID, and a simple join decision (Yes/No). Fields may be prefilled when known.
- Admin dashboard shows this month’s candidates, their contactability, RSVP status, and delivery attempts.

## Important Constraints
- Consent and compliance: respect opt-outs (SMS/email), data privacy, and retention policies.
- Cost control: avoid duplicate messages; deduplicate and throttle sends.
- Reliability: idempotent notifications; retries with backoff; avoid spamming users.
- Time zones and locale: schedule sends in local business hours; content localizable (default English).
- Demo uses a JSON file as the source of truth; future versions can integrate with an external HR database.

## External Dependencies
- HR database (external) providing employee roster, phone numbers, emails, birthdays, and hire dates.
- Messaging providers:
  - SMS/WhatsApp: Twilio (initial assumption; provider-agnostic adapter)
  - Email: company SMTP or transactional provider (e.g., SES) via SMTP
- Optional calendar integration (ICS attachments) for the celebration event date
