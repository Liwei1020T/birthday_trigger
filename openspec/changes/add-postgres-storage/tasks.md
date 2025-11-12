## 1. Design & Schema
- [ ] Define SQLAlchemy models and Alembic migrations that cover the current JSON entities (employees, invitations, RSVPs, delivery logs, settings, event overrides).
- [ ] Document the schema and any data import considerations.
 - [ ] Design SQL queries (with indexes as needed) that select birthday and service anniversary invitees directly in the database so services can rely on SQL filtering rather than in-memory loops.

## 2. Storage Implementation
- [ ] Implement a PostgreSQL-backed Repository (with pooling) and wire it into the service constructors alongside the existing JSON repository.
- [ ] Provide helpers for seeding sample data or migrating JSON dump into Postgres for initial dev/test data.

## 3. Configuration & Startup
- [ ] Add DATABASE_URL/connection pooling settings to core.config, wiring into FastAPI startup to create/upgrade the database via Alembic.
- [ ] Keep the JSON repository available via a feature flag or env var for demos without Postgres.

## 4. Testing & CI
- [ ] Update unit/integration tests to run against Postgres (or SQLite in-memory fallback) and ensure Alembic migrations apply in CI.
- [ ] Update documentation, README, and any setup scripts to cover how to run Postgres locally.
