## 1. Data & Eligibility
- [x] 1.1 Extend datastore/schema with branch, department, venue, celebration config, and meal preference fields.
- [x] 1.2 Implement HR sync adapter (placeholder) plus job that refreshes employee data daily.
- [x] 1.3 Update eligibility engine to flag 3/5/10/15/20-year anniversaries and expose reason codes.

## 2. Backend & Notifications
- [x] 2.1 Add admin APIs for celebration summaries (birthdays, awards, delivery stats, branch participation).
- [x] 2.2 Add manual trigger endpoints for invites/reminders (with throttling safeguards).
- [x] 2.3 Implement RSVP confirmation notifications (SMS/email) with new templates.
- [x] 2.4 Persist meal preferences + confirmation metadata on RSVP submission.

## 3. Frontend
- [x] 3.1 Update Admin dashboard with summary cards, branch/department charts, manual send controls, and celebration editor.
- [x] 3.2 Extend admin filters/search to include branch, department, and status badges that mirror backend data.
- [x] 3.3 Enhance RSVP page with auto-filled employee info, event detail banner, meal preference field, and success confirmation view.

## 4. Validation & Docs
- [ ] 4.1 Add/extend automated tests covering new endpoints, stats calculations, confirmation sends, and UI behavior.
- [ ] 4.2 Document new configuration knobs, templates, and ops runbook updates.
