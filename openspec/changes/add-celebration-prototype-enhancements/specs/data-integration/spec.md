## ADDED Requirements

### Requirement: HR Data Sync Handler
The system SHALL support syncing employee records from the external HR database at least once per day, merging phone, email, branch, department, and hire-date data.

#### Scenario: Nightly HR sync
- **WHEN** the scheduled sync job runs
- **THEN** it SHALL pull the latest employee roster, upsert records in the local datastore, and mark employees removed from HR as inactive (excluded from eligibility)

### Requirement: Service Award Milestone Tracking
Eligibility logic SHALL consider work-anniversary milestones at 3, 5, 10, 15, and 20 years.

#### Scenario: Milestone detection
- **WHEN** generating the monthly eligibility list
- **THEN** any employee whose hire date month matches the current month AND whose tenure hits 3/5/10/15/20 years SHALL be marked with the appropriate award reason

### Requirement: Celebration Settings Management
System configurations SHALL store celebration day-of-month, reminder weekday/hour, venue, and agenda text so both scheduler and UI stay in sync.

#### Scenario: Updated celebration schedule propagates
- **WHEN** an admin updates the celebration day or reminder weekday
- **THEN** subsequent scheduler runs SHALL use the new cadence
- **AND** the RSVP/event detail banner SHALL reflect the updated date/time/venue
