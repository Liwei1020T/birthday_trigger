# Employee Celebration Notification System – Prototype Documentation

## 1. System Overview

### 1.1 Purpose
The prototype automates company-wide celebration workflows by identifying eligible employees, delivering invitations across SMS and email, collecting RSVPs, and giving HR an always-current view of participation. It is intentionally lightweight—JSON persistence, FastAPI services, and a Vite/Tailwind SPA—so teams can iterate quickly before committing to enterprise integrations.

### 1.2 Objectives
- Automate reminders for birthdays and key service anniversaries (3/5/10/15/20 years).
- Provide a frictionless RSVP experience reachable from mobile-friendly links.
- Surface real-time participation, delivery health, and manual controls to HR admins.
- Minimize manual tracking by keeping eligibility, notifications, and logging in sync.

## 2. System Architecture

### 2.1 Layered View
```
┌────────────────────────────────────────────────────────────┐
│                    Presentation Layer                      │
├─────────────────┬─────────────────────┬────────────────────┤
│   Login Page    │  Registration Page  │  Admin Dashboard   │
│   - Admin       │  - RSVP Form        │  - Statistics View │
│   - Employee    │  - Confirmation Msg │  - Notify Control  │
└─────────────────┴─────────────────────┴────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────────┐
│                    Application Layer                       │
├────────────────────────────────────────────────────────────┤
│  - Auto Notification Scheduler                             │
│  - RSVP & Tracking Manager                                 │
│  - Employee Eligibility Engine (Birthday & Service Years)  │
│  - Data Sync Handler (External HR Database)                │
│  - Message Template Manager                                │
└────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────────┐
│                    Database Layer                          │
├────────────────────────────────────────────────────────────┤
│  - Employee Table                                           │
│  - RSVP Records                                             │
│  - Notification Logs                                        │
│  - Service Year Awards                                      │
│  - System Configurations                                    │
└────────────────────────────────────────────────────────────┘
```

### 2.2 Layer Responsibilities
| Layer | Key Modules | Responsibilities |
| --- | --- | --- |
| Presentation | `frontend/src/pages/AdminPage.tsx`, `frontend/src/App.tsx`, `frontend/src/pages/RsvpPage.tsx` | React SPA with Tailwind UI for admin controls, RSVP flow, login gating, CSV export, and responsive layouts. |
| Application | `backend/app/services/scheduler.py`, `backend/app/services/invitations.py`, `backend/app/services/admin.py`, `backend/app/services/eligibility.py`, `backend/app/services/notifications.py` | Schedules cron jobs, determines eligibility, issues/resends invitations, logs deliveries, resolves channels, and exposes admin/RSVP APIs. |
| Data/Integration | `backend/app/repositories/json_store.py`, `backend/data/store.json`, `backend/app/integrations/` | JSON-backed repository that acts as the system of record; provider interfaces for SMS/email (Swap with HR DB or external providers later). |

## 3. System Features

### 3.1 Admin Dashboard
| Feature | Description |
| --- | --- |
| 🎂 Monthly Birthday Summary | Card showing counts of birthday celebrants for the selected month; derived from eligibility data returned by `/admin/invitees`. |
| 🏆 Work Anniversary Awards | Eligibility reason highlights (e.g., “5-year Anniversary”) displayed per invitee and in the detail drawer. |
| 📨 Notification Overview | Aggregates invitations sent, per-channel delivery results, and next reminder schedule; powered by delivery logs and scheduler metadata. |
| 🧍 RSVP Tracking | Status chips (Attending / Not Attending / No Response) with color coding for quick scanning. |
| 🔎 Search & Filter | Filters by name, employee code, channel, RSVP status, plus sort toggles and pagination. |
| 📊 Branch/Department Stats | Totals per branch/department computed client-side from invitee metadata (extendable for segmented dashboards). |
| ⚙️ Manual Trigger Option | “Resend” action invokes `POST /admin/invitations/{id}/resend` to immediately reissue invitations. |
| ⏰ Scheduled Auto Reminder | Scheduler jobs (1st of month, weekly Mondays) populate upcoming sends so admins see pending cadence. |
| 🧾 Export CSV | `GET /admin/invitees/export` streams the full invitee dataset for HR reporting. |
| 🪪 Detail View Popup | Drawer reveals RSVP history, delivery attempts, last contact timestamp, and eligibility reason per employee. |

### 3.2 Employee Registration Page
| Feature | Description |
| --- | --- |
| 🧑‍💼 Auto-Filled Info | RSVP link encodes a signed token; backend resolves employee name, code, and eligibility on load. |
| 🎉 Event Details Section | Banner section summarizing celebration date/time/venue derived from configurable settings. |
| 📝 RSVP Form | Simple accept/decline controls mapped to `POST /rsvp/submit`; input validation guards duplicates. |
| 🍽️ Additional Fields | Optional meal preference toggle (Halal, Vegetarian, Regular) stored alongside RSVP. |
| 📨 Confirmation Message | On success, UI shows confirmation panel while backend sends follow-up message via NotificationService. |
| 🔗 Mobile-Friendly Link | Tokenized URL works from SMS/email; layout scales down via Tailwind responsive classes. |

### 3.3 Backend System Features
| Component | Function |
| --- | --- |
| 🧮 Eligibility Engine | `employees_for_month` checks birthday month and 3/5/10/15/20-year anniversaries, respecting `do_not_contact`. |
| 🔗 Data Sync Service | Default JSON repository can be swapped with an HRIS connector; sync job normalizes employee profile fields. |
| 📨 Notification Scheduler | APScheduler cron jobs (`monthly_invites`, `weekly_reminders`) call `InvitationService` asynchronously. |
| 🧠 Smart Channel Routing | Prefers SMS when a phone exists, falls back to email, otherwise skips and logs Channel `none`. |
| 🧾 Notification Log | Every attempt writes a `DeliveryLog` with timestamp, detail, and status for observability. |
| 📆 Configurable Event Date | `Settings` model stores celebration day, reminder weekday/hour, and can be surfaced in admin UI. |
| 📊 Real-time Dashboard API | React Query polls `/admin/invitees` and `/admin/invitations/{id}` so RSVP changes appear instantly. |

## 4. Data Flow Diagram
```
Employee Database → System Sync (daily)
         ↓
Eligibility Engine → Identify birthday/award employees
         ↓
Notification Scheduler → Send Invitations (SMS/Email)
         ↓
Employee Registration Page → Submit RSVP
         ↓
Database Update → Admin Dashboard (real-time)
         ↓
Weekly Reminder → For unregistered employees
```

## 5. Database Design (Simplified Logical Tables)
| Table | Key Fields | Description |
| --- | --- | --- |
| `employee` | `emp_id`, `name`, `phone`, `email`, `join_date`, `branch`, `ic_no` | Master dataset synced from HR; includes contact channels and segmentation metadata. |
| `rsvp_record` | `rsvp_id`, `emp_id`, `event_date`, `status`, `timestamp`, `meal_pref` | Stores each RSVP submission plus audit timestamps and optional preferences. |
| `notification_log` | `notif_id`, `emp_id`, `message_type`, `send_time`, `status`, `channel`, `detail` | Trace of invitation/reminder/confirmation attempts for reliability analysis. |
| `award_table` | `award_id`, `emp_id`, `year_level`, `achieved_date` | Tracks milestone anniversaries that qualify employees for recognition during the month. |
| `config_settings` | `config_id`, `reminder_day`, `event_date`, `msg_template`, `timezone` | Tunable system parameters controlling schedule and messaging. |

## 6. Notification Logic
| Trigger | Action | Description |
| --- | --- | --- |
| 📅 1st of every month | Send first invitation | Scheduler pulls fresh eligibility list, issues unique RSVP tokens, logs send attempt. |
| ⏰ Every 7 days | Send reminder | Weekly cron targets only `no_response` invitees and enforces ≥6-day spacing between retries. |
| 📩 On RSVP submit | Send confirmation | Confirmation template dispatched through the same channel resolution logic as invites. |
| ⚠️ Delivery failure | Log retry | `_send_with_retry` makes up to 3 exponential backoff attempts before marking delivery `failed`. |

## 7. Example Notification Templates

**Email / SMS Template 1 – Monthly Invitation**
```
🎉 Hello {{name}}!
You are invited to our Monthly Celebration for birthdays and work anniversaries on {{date}} at {{venue}}.
Please register here 👉 {{registration_link}}
```

**Email / SMS Template 2 – Reminder**
```
⏰ Friendly Reminder:
The Monthly Celebration is coming soon! Please confirm your attendance here: {{registration_link}}
```

**Email / SMS Template 3 – Confirmation**
```
✅ Thank you for registering, {{name}}!
See you on {{date}} at {{venue}} 🎂
```

Templates live under `backend/app/templates/` and are rendered via Jinja2 for both HTML and plain-text bodies.

## 8. Future Enhancements
| Feature | Benefit |
| --- | --- |
| 🎫 QR Code Check-in | Speeds on-site attendance tracking by scanning RSVP tokens at entry. |
| 🧾 Monthly Report Generation | Auto-export participation, cost, and delivery metrics to HR each month. |
| 💬 WhatsApp Notification Integration | Adds another channel with higher open rates in regions where WhatsApp dominates. |
| 📈 AI Analytics (Next Phase) | Predicts participation trends, helping HR tailor incentives or outreach. |
| 🏢 Branch-Level Dashboard | Managers view branch-specific stats without exposing global data. |

## 9. Technology Stack
| Layer | Technology | Notes |
| --- | --- | --- |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS | SPA served by FastAPI in production; React Query handles data fetching and cache. |
| Backend | FastAPI, Pydantic, APScheduler | Async services with lifespan-managed scheduler and JSON datastore. |
| Notifications | Twilio (SMS), SMTP/SendGrid (Email) | Plug-in providers implementing `SMSProvider` / `EmailProvider` interfaces with retry logic. |
| Persistence | JSON Store (prototype), MySQL/PostgreSQL (target) | `DataStore` schema mirrors logical tables; easy to swap repository implementation. |
| Auth & Security | Basic Auth (Admin), JWT-signed RSVP tokens | Credentials provided via `.env`; RSVPs validated per invitation/month scope. |
| Tooling | OpenSpec, uvicorn, npm | Specs capture requirements; uvicorn + Vite power local dev loops. |

## 10. Summary
The prototype delivers an end-to-end celebration workflow: eligibility detection, automated multi-channel notifications, mobile-friendly RSVPs, and an admin cockpit with manual overrides and exports. Its modular FastAPI/React foundation plus JSON-backed repository keeps the system simple today while leaving clear seams for integrating enterprise HR databases, richer analytics, or additional notification channels when the concept graduates from prototype to production.
