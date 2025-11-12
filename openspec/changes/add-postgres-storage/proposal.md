## Why
- The current JSON-backed repository limits scalability, lacks relational integrity, and makes it hard to support real deployments.
- Switching to PostgreSQL lets us persist invitees, event overrides, and delivery logs in a proven database while reusing SQLAlchemy + Alembic tooling that already exists in the wider architecture.
- This change lays the groundwork for future adoption of migrations, analytics queries, and easier syncing with the external HR database.

## What Changes
- Introduce a SQLAlchemy/PostgreSQL repository behind the existing storage interface and wire the services (admin, invitations, RSVP, notifications, HR sync) to opt into it via dependency injection.
- Persist the full employee roster (including branch, department, birthday, hire date and contact details) in Postgres so business rules can be expressed purely through SQL filtering/migrations.
- Provide schema definitions/migrations for employees, invitations, RSVPs, delivery logs, settings, and event overrides along with seed data import logic that can rehydrate from the JSON dump.
- Add configuration, connection pooling, and startup hooks for PostgreSQL while preserving the JSON repository as a fallback for demos or local runs.
- Document how to run migrations, configure the database URL, and bootstrap sample data in the README (and update env/setup guidance).

## Impact
- Requires database credentials (e.g., DATABASE_URL) or a local Postgres instance in dev, plus Alembic migrations before deployment.
- Existing JSON data will need one-time migration or import; the change path should be documented so teams can backfill before switching.
- Testing flow changes: unit/integration tests should use a PostgreSQL test database (or sqlite fallback) and migrations must run as part of CI.
