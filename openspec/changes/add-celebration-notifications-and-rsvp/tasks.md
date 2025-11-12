## 1. Implementation
- [x] 1.1 Implement JSON datastore (employees, invitations, rsvps, delivery_logs, settings)
- [x] 1.2 Seed demo employees JSON (name, employee_id, phone, email, birthday, hire_date)
- [x] 1.3 Implement provider adapters (SMS via Twilio, Email via SMTP) behind an interface
- [x] 1.4 Create message templates (invite + reminder) with RSVP deep links
- [x] 1.5 Implement invite service (1st-of-month run, idempotent)
- [x] 1.6 Implement reminder service (weekly cadence until cutoff or RSVP)
- [x] 1.7 Implement RSVP API (create/update response) + token validation
- [x] 1.8 Implement admin dashboard endpoints (this month’s invitees, filters, resend)
- [x] 1.10 Add Basic Auth for admin endpoints
- [x] 1.11 Add scheduling (APScheduler) + time window rules
- [x] 1.12 Add opt-out and DNC (do-not-contact) checks
- [x] 1.13 Add metrics/logging and failure handling with retries
- [ ] 1.14 Backend tests (unit and integration)
- [x] 1.15 Wire env config and secrets (Twilio, SMTP)
- [x] 1.16 Document runbook and configuration

## 2. Frontend (React + Vite)
- [x] 2.1 Initialize React app (Vite + TypeScript)
- [x] 2.2 Add routing (React Router) for `/rsvp` and `/admin`
- [x] 2.3 Implement RSVP page: read `token` query, show name/employee_id/join Yes/No, call RSVP API
- [x] 2.4 Implement Admin dashboard: table with pagination/sorting, status filters, resend action; call admin APIs with Basic Auth
- [x] 2.4.1 Add status indicators (color-coded RSVP) and channel badges/icons
- [x] 2.4.2 Add invitee detail view with delivery log (modal or route)
- [x] 2.4.3 Add CSV export of current filtered table
- [x] 2.5 Data fetching via React Query; central API client with base URL and auth header
- [x] 2.6 Styling: Tailwind CSS (configured with Vite)
- [x] 2.7 Configure CORS on backend and frontend `.env` for API URL
- [x] 2.8 Build and serve static assets from FastAPI in production
- [ ] 2.9 Frontend tests (Jest + React Testing Library); optional e2e (Playwright)
