## Why
Manual coordination of birthday and work-anniversary celebrations is error-prone, late, and inconsistent. We need an automated, compliant system to notify eligible employees, collect RSVPs, and give admins clear visibility.

## What Changes
- Use a local JSON datastore (demo) to hold employees, invitations, and RSVPs; plan future external HR DB integration
- Send initial invites on the 1st of each month to eligible employees; include secure RSVP link
- Send weekly reminders until celebration cutoff or RSVP is received
- Prefer SMS via Twilio with SMTP email fallback; mark unreachable when no channels
- Add RSVP endpoint and React page to capture responses
- Add React admin dashboard to review this month’s invitees, RSVP status, delivery attempts, and resend
- Track delivery, opens (if email), and failures; ensure idempotent sending
- Add opt-out and do-not-contact handling for compliance
- Use Basic Auth for admin endpoints (initial)
- Enable CORS for SPA → API calls; serve React build via FastAPI in production (or host separately during dev)
  - Frontend uses Tailwind CSS for styling

## Impact
- Affected specs: notifications, rsvp, admin, data-integration
- Affected code (planned):
  - `backend/api/*` (routers for RSVP and admin)
  - `backend/services/*` (invites, reminders, RSVP logic)
  - `backend/repositories/*` (JSON-backed repository abstraction for employees, invitations, rsvps)
  - `backend/integrations/*` (Twilio/SMTP adapters; future HR DB connector)
  - `backend/scheduler/*` (job orchestration)
  - `frontend/` (React + Vite app: RSVP and Admin pages)
