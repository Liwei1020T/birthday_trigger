## ADDED Requirements
### Requirement: PostgreSQL-backed storage
All operational data (employees, invitations, RSVPs, delivery logs, event overrides, and settings) MUST be persisted in PostgreSQL so it survives restarts, supports relational queries, and can be migrated by Alembic.

#### Scenario: Birthday and anniversary filters rely on SQL
- **WHEN** the backend composes the monthly invite list
- **THEN** the query reading the employee table filters by birthdays/service milestones inside PostgreSQL (e.g., comparing month numbers and anniversary years) so services simply materialize already filtered rows.

#### Scenario: Admin dashboard keeps data after restart
- **WHEN** the backend writes the current month summary, celebration overrides, and invitation records to PostgreSQL
- **THEN** restarting the application and reloading the dashboard reflects the same summary and celebration data without falling back to JSON

